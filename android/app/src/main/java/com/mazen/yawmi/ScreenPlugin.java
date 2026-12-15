package com.mazen.yawmi;

import android.content.ComponentName;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.content.pm.ResolveInfo;
import android.provider.Settings;
import android.text.TextUtils;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import org.json.JSONArray;
import org.json.JSONObject;

/**
 * المرحلة 5: الصفحة ↔ خدمة «سهولة الاستخدام» (YawmiAccess).
 * الإعدادات (مفتوح ولا لأ، التطبيقات، الصلاحيات الحساسة) بتتحفظ هنا عشان الخدمة تقراها حتى والتطبيق مقفول.
 */
@CapacitorPlugin(name = "YawmiScreen")
public class ScreenPlugin extends Plugin {

    private boolean enabled() {
        try {
            String on = Settings.Secure.getString(getContext().getContentResolver(), Settings.Secure.ENABLED_ACCESSIBILITY_SERVICES);
            if (on == null) return false;
            ComponentName me = new ComponentName(getContext(), YawmiAccess.class);
            TextUtils.SimpleStringSplitter sp = new TextUtils.SimpleStringSplitter(':');
            sp.setString(on);
            while (sp.hasNext()) {
                ComponentName c = ComponentName.unflattenFromString(sp.next());
                if (me.equals(c)) return true;
            }
        } catch (Exception ignored) {}
        return false;
    }

    /** الخدمة متعرّفة في النسخة دي؟ (الكاملة بس، النسخة العادية من غيرها عشان Play Protect) */
    private boolean available() {
        try {
            getContext().getPackageManager().getServiceInfo(new ComponentName(getContext(), YawmiAccess.class), 0);
            return true;
        } catch (Exception e) {
            return false;
        }
    }

    @PluginMethod
    public void status(PluginCall call) {
        JSObject r = new JSObject();
        r.put("available", available());
        r.put("enabled", enabled());
        r.put("connected", YawmiAccess.I != null);
        r.put("busy", YawmiAccess.I != null && YawmiAccess.I.busy());
        call.resolve(r);
    }

    /** إعدادات التليفون › سهولة الاستخدام */
    @PluginMethod
    public void openSettings(PluginCall call) {
        try {
            Intent i = new Intent(Settings.ACTION_ACCESSIBILITY_SETTINGS).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getActivity().startActivity(i);
            call.resolve();
        } catch (Exception e) {
            call.reject("NO_SETTINGS");
        }
    }

    /** {on, apps:[pkg], sens:{bank,pass,otp,sms,sec}} */
    @PluginMethod
    public void config(PluginCall call) {
        JSObject c = call.getObject("cfg", new JSObject());
        YawmiAccess.prefs(getContext()).edit().putString("cfg", c.toString()).apply();
        if (!c.optBoolean("on", false) && YawmiAccess.I != null) YawmiAccess.I.stopRun("OFF");
        call.resolve();
    }

    /** التطبيقات المتسطّبة اللي ليها أيقونة (عشان قايمة «التطبيقات المسموحة») */
    @PluginMethod
    public void apps(PluginCall call) {
        PackageManager pm = getContext().getPackageManager();
        Intent i = new Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER);
        List<ResolveInfo> l = pm.queryIntentActivities(i, 0);
        List<String[]> out = new ArrayList<>();
        java.util.HashSet<String> seen = new java.util.HashSet<>();
        for (ResolveInfo ri : l) {
            String pkg = ri.activityInfo.packageName;
            if (pkg.equals(getContext().getPackageName()) || !seen.add(pkg)) continue;
            String kind = YawmiAccess.isBank(pkg) ? "bank" : YawmiAccess.isSms(getContext(), pkg) ? "sms" : YawmiAccess.isSec(pkg) ? "sec" : "";
            out.add(new String[] { pkg, String.valueOf(ri.loadLabel(pm)), kind });
        }
        Collections.sort(out, (a, b) -> a[1].compareToIgnoreCase(b[1]));
        JSArray a = new JSArray();
        for (String[] x : out) {
            JSObject o = new JSObject();
            o.put("pkg", x[0]);
            o.put("label", x[1]);
            if (!x[2].isEmpty()) o.put("kind", x[2]);
            a.put(o);
        }
        JSObject r = new JSObject();
        r.put("list", a);
        call.resolve(r);
    }

    private YawmiAccess svc(PluginCall call) {
        YawmiAccess s = YawmiAccess.I;
        if (s == null) call.reject(enabled() ? "NOT_CONNECTED" : "NO_PERMISSION");
        return s;
    }

    private static JSObject js(JSONObject o) {
        try {
            return new JSObject(o.toString());
        } catch (Exception e) {
            return new JSObject();
        }
    }

    /** نص الشاشة اللي تحت (لما المستخدم يدوس «اسأل عن الشاشة») */
    @PluginMethod
    public void read(PluginCall call) {
        YawmiAccess s = svc(call);
        if (s == null) return;
        call.resolve(js(s.read(null)));
    }

    /** المستخدم يحدد جزء من الشاشة: نافذة الشات بتنزل، يسحب، وبعدين ترجع بالنص */
    @PluginMethod
    public void region(final PluginCall call) {
        final YawmiAccess s = svc(call);
        if (s == null) return;
        final android.app.Activity act = getActivity();
        final java.util.concurrent.atomic.AtomicBoolean done = new java.util.concurrent.atomic.AtomicBoolean(false);
        try {
            act.moveTaskToBack(true);
        } catch (Exception ignored) {}
        final android.os.Handler h = new android.os.Handler(android.os.Looper.getMainLooper());
        // لو الخدمة وقفت والاختيار مفتوح: بعد دقيقتين بنعتبره اتلغى
        h.postDelayed(() -> {
            if (done.compareAndSet(false, true)) {
                JSObject o = new JSObject();
                o.put("cancelled", true);
                call.resolve(o);
            }
        }, 120000);
        h.postDelayed(
            () ->
                s.pickRegion(rect -> {
                    if (!done.compareAndSet(false, true)) return;
                    JSONObject o = rect == null ? new JSONObject() : s.read(rect);
                    try {
                        if (rect == null) o.put("cancelled", true);
                    } catch (Exception ignored) {}
                    try {
                        Intent back = new Intent(getContext(), act.getClass()).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_REORDER_TO_FRONT);
                        getContext().startActivity(back);
                    } catch (Exception ignored) {}
                    call.resolve(js(o));
                }),
            500
        );
    }

    /** الخطة كلها بدوسة واحدة: {app, steps:[{op,…}]} */
    @PluginMethod
    public void run(final PluginCall call) {
        YawmiAccess s = svc(call);
        if (s == null) return;
        JSArray steps = call.getArray("steps", new JSArray());
        if (steps.length() == 0 || steps.length() > 20) {
            call.reject("BAD_PLAN");
            return;
        }
        call.setKeepAlive(true);
        boolean started = s.tryRun(steps, call.getString("app", ""), r -> {
            call.resolve(js(r));
            call.setKeepAlive(false);
            bridge.releaseCall(call);
        });
        if (!started) {
            call.setKeepAlive(false);
            call.reject("BUSY");
        }
    }

    @PluginMethod
    public void cancel(PluginCall call) {
        if (YawmiAccess.I != null) YawmiAccess.I.stopRun("USER");
        call.resolve();
    }

    @PluginMethod
    public void log(PluginCall call) {
        try {
            JSObject r = new JSObject();
            r.put("list", new JSArray(YawmiAccess.prefs(getContext()).getString("log", "[]")));
            call.resolve(r);
        } catch (Exception e) {
            call.reject("FAILED");
        }
    }

    // ---------- «فكّرني لما»
    @PluginMethod
    public void watches(PluginCall call) {
        try {
            JSObject r = new JSObject();
            r.put("list", new JSArray(YawmiAccess.Watches.all(getContext()).toString()));
            call.resolve(r);
        } catch (Exception e) {
            call.reject("FAILED");
        }
    }

    /** {pkg, app, from, words:[], once, until, label} */
    @PluginMethod
    public void watchAdd(PluginCall call) {
        JSObject w = call.getObject("w", new JSObject());
        String pkg = w.getString("pkg", "");
        String b = YawmiAccess.block(getContext(), pkg);
        if (b != null) {
            call.reject("BLOCK:" + b);
            return;
        }
        synchronized (YawmiAccess.Watches.class) {
          try {
            JSONArray a = YawmiAccess.Watches.all(getContext());
            if (a.length() >= 30) {
                call.reject("TOO_MANY");
                return;
            }
            JSONObject o = new JSONObject(w.toString());
            o.put("id", Long.toString(System.currentTimeMillis(), 36));
            o.put("created", System.currentTimeMillis());
            a.put(o);
            YawmiAccess.Watches.save(getContext(), a);
            JSObject r = new JSObject();
            r.put("id", o.getString("id"));
            call.resolve(r);
          } catch (Exception e) {
            call.reject("FAILED");
          }
        }
    }

    @PluginMethod
    public void watchDel(PluginCall call) {
        String id = call.getString("id", "");
        synchronized (YawmiAccess.Watches.class) {
            JSONArray a = YawmiAccess.Watches.all(getContext()), keep = new JSONArray();
            for (int i = 0; i < a.length(); i++) {
                JSONObject w = a.optJSONObject(i);
                if (w != null && !id.equals(w.optString("id"))) keep.put(w);
            }
            YawmiAccess.Watches.save(getContext(), keep);
        }
        call.resolve();
    }
}
