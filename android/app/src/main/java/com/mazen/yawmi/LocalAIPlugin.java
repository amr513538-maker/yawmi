package com.mazen.yawmi;

import android.content.Context;
import android.content.SharedPreferences;
import android.net.ConnectivityManager;
import android.os.Handler;
import android.os.Looper;
import android.os.StatFs;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import org.json.JSONObject;

import java.io.File;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/**
 * المساعد على التليفون: حالة الموديلات، التحميل (ModelDownload)، والشات (LocalLlm).
 * الموديل بيتحمّل في الذاكرة مرة واحدة ويتشارك بين التطبيق والشات الصغير، وبيتشال بعد 10 دقايق من غير استخدام.
 */
@CapacitorPlugin(name = "LocalAI")
public class LocalAIPlugin extends Plugin {

    private static final LocalLlm LLM = new LocalLlm();
    private static final ExecutorService RUN = Executors.newSingleThreadExecutor();
    private static final Handler MAIN = new Handler(Looper.getMainLooper());
    private static final long IDLE_MS = 10 * 60 * 1000L;
    private static final int MAX_TOKENS = 8192;
    private static String loadedId;
    private static final Runnable IDLE = () -> RUN.execute(() -> {
        LLM.unload();
        loadedId = null;
    });

    @Override
    public void load() {
        ModelDownload.listener = (id, state, done, total, err) -> {
            JSObject o = new JSObject();
            o.put("m", id);
            o.put("state", state);
            o.put("done", done);
            o.put("total", total);
            if (err != null) o.put("err", err);
            notifyListeners("localDl", o);
        };
    }

    private Context ctx() {
        return getContext().getApplicationContext();
    }

    private JSObject one(ModelDownload.Spec s) {
        Context c = ctx();
        SharedPreferences pr = ModelDownload.prefs(c);
        File f = ModelDownload.file(c, s.id), p = ModelDownload.part(c, s.id);
        JSObject o = new JSObject();
        o.put("name", s.name);
        o.put("total", s.size);
        boolean have = f.exists() && f.length() == s.size;
        String st = have ? "ok" : s.id.equals(ModelDownload.currentId()) ? ModelDownload.currentState() : pr.getString("st_" + s.id, "");
        if (!have && "ok".equals(st)) st = "";
        if (st == null || st.isEmpty()) st = p.exists() && p.length() > 0 ? "paused" : "none";
        o.put("have", have);
        o.put("state", st);
        o.put("done", have ? s.size : s.id.equals(ModelDownload.currentId()) ? Math.max(ModelDownload.currentDone(), p.length()) : p.exists() ? p.length() : 0);
        o.put("at", pr.getLong("at_" + s.id, 0));
        String err = pr.getString("err_" + s.id, null);
        if (err != null && "fail".equals(st)) o.put("err", err);
        double tps = pr.getFloat("tps_" + s.id, 0f);
        if (tps > 0) o.put("tps", tps);
        String be = pr.getString("be_" + s.id, null);
        if (be != null) o.put("backend", be);
        return o;
    }

    @PluginMethod
    public void status(PluginCall call) {
        Context c = ctx();
        JSObject r = new JSObject(), ms = new JSObject();
        for (ModelDownload.Spec s : ModelDownload.SPECS) ms.put(s.id, one(s));
        r.put("models", ms);
        long free = 0;
        try {
            StatFs fs = new StatFs(ModelDownload.dir(c).getAbsolutePath());
            free = fs.getAvailableBytes();
        } catch (Exception ignore) { }
        r.put("free", free);
        boolean metered = true;
        try {
            ConnectivityManager cm = (ConnectivityManager) c.getSystemService(Context.CONNECTIVITY_SERVICE);
            metered = cm == null || cm.getActiveNetwork() == null || cm.isActiveNetworkMetered();
            r.put("online", cm != null && cm.getActiveNetwork() != null);
        } catch (Exception ignore) { }
        r.put("metered", metered);
        r.put("loaded", loadedId);
        r.put("downloading", ModelDownload.currentId());
        call.resolve(r);
    }

    @PluginMethod
    public void download(PluginCall call) {
        String id = call.getString("m", "");
        ModelDownload.Spec s = ModelDownload.spec(id);
        if (s == null) {
            call.reject("موديل مش معروف", "BAD_MODEL");
            return;
        }
        if (ModelDownload.currentId() != null && !id.equals(ModelDownload.currentId())) {
            call.reject("فيه موديل تاني بيتحمّل دلوقتي", "BUSY");
            return;
        }
        Context c = ctx();
        File p = ModelDownload.part(c, id);
        long need = s.size - (p.exists() ? p.length() : 0) + 300_000_000L;
        try {
            long free = new StatFs(ModelDownload.dir(c).getAbsolutePath()).getAvailableBytes();
            if (free < need) {
                JSObject d = new JSObject();
                d.put("free", free);
                d.put("need", need);
                call.reject("المساحة مش كفاية", "NO_SPACE", d);
                return;
            }
        } catch (Exception ignore) { }
        ModelDownload.prefs(c).edit().putString("st_" + id, "dl").remove("err_" + id).apply();
        ModelDownload.start(c, id);
        call.resolve();
    }

    @PluginMethod
    public void pause(PluginCall call) {
        ModelDownload.pause(ctx());
        call.resolve();
    }

    @PluginMethod
    public void cancel(PluginCall call) {
        ModelDownload.cancel(ctx(), call.getString("m", ""));
        call.resolve();
    }

    /** يمسح الموديل من التليفون (الشاشة بتسأل الأول). */
    @PluginMethod
    public void remove(PluginCall call) {
        String id = call.getString("m", "");
        if (ModelDownload.spec(id) == null) {
            call.reject("موديل مش معروف", "BAD_MODEL");
            return;
        }
        RUN.execute(() -> {
            if (id.equals(loadedId)) {
                LLM.unload();
                loadedId = null;
            }
            Context c = ctx();
            //noinspection ResultOfMethodCallIgnored
            ModelDownload.file(c, id).delete();
            //noinspection ResultOfMethodCallIgnored
            ModelDownload.part(c, id).delete();
            ModelDownload.prefs(c).edit().remove("st_" + id).remove("err_" + id).remove("at_" + id).remove("tps_" + id).remove("be_" + id).apply();
            call.resolve();
        });
    }

    /** بيحمّل الموديل في الذاكرة لو مش محمّل. لازم يتنادى من خيط RUN. */
    private void ensure(String id) throws Exception {
        Context c = ctx();
        File f = ModelDownload.file(c, id);
        ModelDownload.Spec s = ModelDownload.spec(id);
        if (s == null || !f.exists() || f.length() != s.size) throw new IllegalStateException("NO_MODEL");
        if (id.equals(loadedId) && LLM.loaded(f.getAbsolutePath())) return;
        JSObject st = new JSObject();
        st.put("state", "loading");
        notifyListeners("localState", st);
        // لو التطبيق قفل وهو بيجرّب كارت الشاشة قبل كده، ما نجرّبهوش تاني (بنروح للمعالج على طول)
        SharedPreferences pr = ModelDownload.prefs(c);
        boolean gpuCrashed = pr.getBoolean("gpu_trying", false);
        boolean tryGpu = !gpuCrashed && !pr.getBoolean("gpu_bad", false);
        if (gpuCrashed) pr.edit().putBoolean("gpu_bad", true).putBoolean("gpu_trying", false).commit();
        if (tryGpu) pr.edit().putBoolean("gpu_trying", true).commit();
        try {
            LLM.load(f.getAbsolutePath(), c.getCacheDir().getAbsolutePath(), MAX_TOKENS, tryGpu);
        } finally {
            if (tryGpu) pr.edit().putBoolean("gpu_trying", false).commit();
        }
        loadedId = id;
        pr.edit().putString("be_" + id, LLM.backend()).apply();
        JSObject st2 = new JSObject();
        st2.put("state", "ready");
        st2.put("backend", LLM.backend());
        st2.put("init", LLM.initSec());
        notifyListeners("localState", st2);
    }

    private static String code(Throwable e) {
        String m = String.valueOf(e.getMessage());
        if ("NO_MODEL".equals(m)) return "NO_MODEL";
        if (e instanceof OutOfMemoryError || m.toLowerCase().contains("memory")) return "NO_MEMORY";
        return "FAILED";
    }

    /** رد على رسالة: hist = [{u:true/false, t:"..."}] اللي فات، وtext الرسالة الجديدة. الرد بيوصل حتة حتة في localChunk. */
    @PluginMethod
    public void chat(PluginCall call) {
        String id = call.getString("m", "e4b");
        String sys = call.getString("sys", "");
        String text = call.getString("text", "");
        JSArray h = call.getArray("hist", new JSArray());
        List<LocalLlm.Turn> hist = new ArrayList<>();
        try {
            for (int i = 0; i < h.length(); i++) {
                JSONObject t = h.getJSONObject(i);
                hist.add(new LocalLlm.Turn(t.optBoolean("u"), t.optString("t", "")));
            }
        } catch (Exception e) {
            call.reject("المحادثة مش مفهومة", "BAD_INPUT");
            return;
        }
        MAIN.removeCallbacks(IDLE);
        RUN.execute(() -> {
            try {
                ensure(id);
                final long[] last = {0};
                final long t0 = System.nanoTime();
                final long[] first = {0};
                final int[] n = {0};
                LocalLlm.Result r = LLM.reply(sys, hist, text, soFar -> {
                    if (n[0]++ == 0) first[0] = System.nanoTime();
                    long now = System.currentTimeMillis();
                    if (now - last[0] < 60) return;
                    last[0] = now;
                    JSObject o = new JSObject();
                    o.put("t", soFar);
                    notifyListeners("localChunk", o);
                });
                double sec = (System.nanoTime() - t0) / 1e9, ft = first[0] > 0 ? (first[0] - t0) / 1e9 : sec;
                JSObject o = new JSObject();
                o.put("text", r.text);
                o.put("stopped", r.stopped);
                o.put("backend", LLM.backend());
                o.put("first", ft);
                // كل حتة من الرد تقريبًا كلمة (توكن)
                o.put("tps", n[0] > 1 && sec > ft ? (n[0] - 1) / (sec - ft) : 0);
                call.resolve(o);
            } catch (Throwable e) {
                call.reject(String.valueOf(e.getMessage()), code(e));
            } finally {
                MAIN.removeCallbacks(IDLE);
                MAIN.postDelayed(IDLE, IDLE_MS);
            }
        });
    }

    /** أول ما الشات يتفتح: الموديل يتحمّل في الذاكرة ويجهّز المحادثة، عشان أول رد ما يستناش التحميل. */
    @PluginMethod
    public void warm(PluginCall call) {
        String id = call.getString("m", "e4b");
        String sys = call.getString("sys", "");
        JSArray h = call.getArray("hist", new JSArray());
        List<LocalLlm.Turn> hist = new ArrayList<>();
        try {
            for (int i = 0; i < h.length(); i++) {
                JSONObject t = h.getJSONObject(i);
                hist.add(new LocalLlm.Turn(t.optBoolean("u"), t.optString("t", "")));
            }
        } catch (Exception e) {
            call.reject("المحادثة مش مفهومة", "BAD_INPUT");
            return;
        }
        MAIN.removeCallbacks(IDLE);
        RUN.execute(() -> {
            try {
                ensure(id);
                LLM.warm(sys, hist);
                JSObject o = new JSObject();
                o.put("backend", LLM.backend());
                call.resolve(o);
            } catch (Throwable e) {
                call.reject(String.valueOf(e.getMessage()), code(e));
            } finally {
                MAIN.removeCallbacks(IDLE);
                MAIN.postDelayed(IDLE, IDLE_MS);
            }
        });
    }

    @PluginMethod
    public void stop(PluginCall call) {
        LLM.stop();
        call.resolve();
    }

    /** قياس السرعة على التليفون ده: رد قصير ثابت، وبيتحفظ. */
    @PluginMethod
    public void bench(PluginCall call) {
        String id = call.getString("m", "e4b");
        MAIN.removeCallbacks(IDLE);
        RUN.execute(() -> {
            try {
                ensure(id);
                final long t0 = System.nanoTime();
                final long[] first = {0};
                final int[] n = {0};
                LLM.reply("رد بالعامية المصرية.", new ArrayList<>(), "اكتب فقرة من 5 جمل عن القاهرة.", s -> {
                    if (n[0]++ == 0) first[0] = System.nanoTime();
                });
                double sec = (System.nanoTime() - t0) / 1e9, ft = first[0] > 0 ? (first[0] - t0) / 1e9 : sec;
                double tps = n[0] > 1 && sec > ft ? (n[0] - 1) / (sec - ft) : 0;
                ModelDownload.prefs(ctx()).edit().putFloat("tps_" + id, (float) tps).apply();
                JSObject o = new JSObject();
                o.put("tps", tps);
                o.put("first", ft);
                o.put("backend", LLM.backend());
                o.put("init", LLM.initSec());
                call.resolve(o);
            } catch (Throwable e) {
                call.reject(String.valueOf(e.getMessage()), code(e));
            } finally {
                MAIN.removeCallbacks(IDLE);
                MAIN.postDelayed(IDLE, IDLE_MS);
            }
        });
    }
}
