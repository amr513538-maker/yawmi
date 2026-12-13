package com.mazen.yawmi;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.ServiceInfo;
import android.os.Build;
import android.os.IBinder;
import androidx.core.app.NotificationCompat;
import androidx.core.app.ServiceCompat;

import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.security.MessageDigest;

/**
 * تحميل ملف الموديل (حوالي 2.6–3.7 جيجا) في الخلفية بإشعار، بيكمّل من مكان ما وقف (Range)،
 * وفي الآخر بيتأكد من الحجم والبصمة (sha256) قبل ما يعتبره جاهز.
 * اللي اتحمّل بيفضل في .part لحد ما يكمل أو المستخدم يلغي.
 */
public class ModelDownload extends Service {

    static final String A_START = "start", A_PAUSE = "pause", A_CANCEL = "cancel";
    static final String CH = "yawmi_model";
    static final int NID = 7311;
    static final int ACCENT = 0xFF0F7A5C;

    /** الموديلات المتاحة: ملف ثابت على نسخة محددة من Hugging Face (ترخيص Apache 2.0). */
    static final class Spec {
        final String id, name, url, sha;
        final long size;

        Spec(String id, String name, String url, long size, String sha) {
            this.id = id;
            this.name = name;
            this.url = url;
            this.size = size;
            this.sha = sha;
        }
    }

    static final Spec[] SPECS = {
        new Spec("e4b", "Gemma 4 E4B",
            "https://huggingface.co/litert-community/gemma-4-E4B-it-litert-lm/resolve/f254b5ba6e36f7d89cc7892e268e9877bc20f0a0/gemma-4-E4B-it.litertlm",
            3659530240L, "0b2a8980ce155fd97673d8e820b4d29d9c7d99b8fa6806f425d969b145bd52e0"),
        new Spec("e2b", "Gemma 4 E2B",
            "https://huggingface.co/litert-community/gemma-4-E2B-it-litert-lm/resolve/0cf3bf1bda4b23e529296ca85ea8ba97807e027c/gemma-4-E2B-it.litertlm",
            2588147712L, "181938105e0eefd105961417e8da75903eacda102c4fce9ce90f50b97139a63c"),
    };

    static Spec spec(String id) {
        for (Spec s : SPECS) if (s.id.equals(id)) return s;
        return null;
    }

    static File dir(Context c) {
        File d = new File(c.getFilesDir(), "models");
        //noinspection ResultOfMethodCallIgnored
        d.mkdirs();
        return d;
    }

    static File file(Context c, String id) {
        return new File(dir(c), id + ".litertlm");
    }

    static File part(Context c, String id) {
        return new File(dir(c), id + ".part");
    }

    static SharedPreferences prefs(Context c) {
        return c.getSharedPreferences("yawmi_model", MODE_PRIVATE);
    }

    /** اللي بيسمع (الإضافة) بيعرف التقدّم من هنا. */
    interface Listener {
        void progress(String id, String state, long done, long total, String err);
    }

    static volatile Listener listener;

    // حالة التحميل الحالي (واحد بس في المرة)
    private static volatile String curId;
    private static volatile boolean pauseFlag, cancelFlag;
    private static volatile long curDone;
    private static volatile String curState = "";

    static String currentId() {
        return curId;
    }

    static String currentState() {
        return curState;
    }

    static long currentDone() {
        return curDone;
    }

    static void start(Context c, String id) {
        Intent i = new Intent(c, ModelDownload.class).setAction(A_START).putExtra("id", id);
        if (Build.VERSION.SDK_INT >= 26) c.startForegroundService(i);
        else c.startService(i);
    }

    static void pause(Context c) {
        pauseFlag = true;
    }

    static void cancel(Context c, String id) {
        if (id.equals(curId)) cancelFlag = true;
        else {
            //noinspection ResultOfMethodCallIgnored
            part(c, id).delete();
            prefs(c).edit().remove("st_" + id).remove("err_" + id).apply();
        }
    }

    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        String id = intent != null ? intent.getStringExtra("id") : null;
        Spec s = id != null ? spec(id) : null;
        // أندرويد بيشترط إشعار في أول 5 ثواني حتى لو هنقفل على طول
        try {
            int type = Build.VERSION.SDK_INT >= 34 ? ServiceInfo.FOREGROUND_SERVICE_TYPE_DATA_SYNC : 0;
            ServiceCompat.startForeground(this, NID, note(s != null ? s.name : "الموديل", 0, 0, "بيبدأ التحميل…", true), type);
        } catch (Exception e) {
            stopSelf();
            return START_NOT_STICKY;
        }
        if (s == null || curId != null) {
            if (curId == null) stopSelf();
            return START_NOT_STICKY;
        }
        curId = s.id;
        pauseFlag = false;
        cancelFlag = false;
        new Thread(() -> run(s), "yawmi-model-dl").start();
        return START_NOT_STICKY;
    }

    private void emit(Spec s, String state, long done, String err) {
        curState = state;
        curDone = done;
        Listener l = listener;
        if (l != null) {
            try { l.progress(s.id, state, done, s.size, err); } catch (Exception ignore) { }
        }
    }

    private void run(Spec s) {
        Context c = getApplicationContext();
        File p = part(c, s.id), f = file(c, s.id);
        SharedPreferences pr = prefs(c);
        String err = null;
        int tries = 0;
        try {
            while (true) {
                try {
                    if (get(s, p)) break;
                    // اتوقف مؤقت أو اتلغى
                    break;
                } catch (IOException e) {
                    tries++;
                    if (tries >= 4 || pauseFlag || cancelFlag) {
                        err = "النت فصل أو ضعيف (" + e.getClass().getSimpleName() + ")";
                        break;
                    }
                    emit(s, "retry", p.length(), null);
                    updateNote(s, p.length(), "النت فصل… بيحاول تاني");
                    try { Thread.sleep(5000L * tries); } catch (InterruptedException ignore) { }
                }
            }
            if (cancelFlag) {
                //noinspection ResultOfMethodCallIgnored
                p.delete();
                pr.edit().remove("st_" + s.id).remove("err_" + s.id).apply();
                emit(s, "none", 0, null);
            } else if (pauseFlag) {
                pr.edit().putString("st_" + s.id, "paused").remove("err_" + s.id).apply();
                emit(s, "paused", p.length(), null);
            } else if (err != null) {
                pr.edit().putString("st_" + s.id, "fail").putString("err_" + s.id, err).apply();
                emit(s, "fail", p.length(), err);
            } else {
                emit(s, "check", p.length(), null);
                updateNote(s, p.length(), "بيتأكد إن الملف سليم…");
                String bad = null;
                if (p.length() != s.size) bad = "حجم الملف مش مظبوط (" + p.length() + " بدل " + s.size + ")";
                else if (!s.sha.equalsIgnoreCase(sha256(p))) bad = "الملف وصل بايظ (البصمة مش مطابقة)";
                if (bad != null) {
                    //noinspection ResultOfMethodCallIgnored
                    p.delete();
                    pr.edit().putString("st_" + s.id, "fail").putString("err_" + s.id, bad + ". هيتحمّل من الأول.").apply();
                    emit(s, "fail", 0, bad + ". هيتحمّل من الأول.");
                } else if (!p.renameTo(f)) {
                    pr.edit().putString("st_" + s.id, "fail").putString("err_" + s.id, "مقدرتش أحفظ الملف").apply();
                    emit(s, "fail", p.length(), "مقدرتش أحفظ الملف");
                } else {
                    pr.edit().putString("st_" + s.id, "ok").putLong("at_" + s.id, System.currentTimeMillis()).remove("err_" + s.id).apply();
                    emit(s, "ok", s.size, null);
                }
            }
        } catch (Exception e) {
            pr.edit().putString("st_" + s.id, "fail").putString("err_" + s.id, "حصل خطأ: " + e.getClass().getSimpleName()).apply();
            emit(s, "fail", p.length(), "حصل خطأ: " + e.getClass().getSimpleName());
        } finally {
            curId = null;
            curState = "";
            String st = pr.getString("st_" + s.id, "");
            ServiceCompat.stopForeground(this, ServiceCompat.STOP_FOREGROUND_REMOVE);
            NotificationManager nm = (NotificationManager) getSystemService(NOTIFICATION_SERVICE);
            if (nm != null && ("ok".equals(st) || "fail".equals(st))) {
                nm.notify(NID + 1, note(s.name, 0, 0, "ok".equals(st) ? "✓ الموديل جاهز على التليفون." : "التحميل وقف: " + pr.getString("err_" + s.id, ""), false));
            }
            stopSelf();
        }
    }

    /** بيرجع true لو الملف كمل، false لو اتوقف/اتلغى. */
    private boolean get(Spec s, File p) throws IOException {
        long have = p.exists() ? p.length() : 0;
        if (have > s.size) {
            //noinspection ResultOfMethodCallIgnored
            p.delete();
            have = 0;
        }
        if (have == s.size) return true;
        HttpURLConnection con = (HttpURLConnection) new URL(s.url).openConnection();
        con.setConnectTimeout(20000);
        con.setReadTimeout(30000);
        con.setInstanceFollowRedirects(true);
        if (have > 0) con.setRequestProperty("Range", "bytes=" + have + "-");
        int code = con.getResponseCode();
        boolean append = code == 206;
        if (code != 200 && code != 206) {
            con.disconnect();
            throw new IOException("HTTP " + code);
        }
        if (!append) have = 0;
        long lastEmit = 0;
        try (InputStream in = con.getInputStream(); FileOutputStream out = new FileOutputStream(p, append)) {
            byte[] buf = new byte[1 << 20];
            int n;
            while ((n = in.read(buf)) > 0) {
                out.write(buf, 0, n);
                have += n;
                if (pauseFlag || cancelFlag) return false;
                long now = System.currentTimeMillis();
                if (now - lastEmit > 700) {
                    lastEmit = now;
                    emit(s, "dl", have, null);
                    updateNote(s, have, null);
                }
            }
        } finally {
            con.disconnect();
        }
        if (have < s.size) throw new IOException("انقطع عند " + have);
        return true;
    }

    private void updateNote(Spec s, long done, String text) {
        NotificationManager nm = (NotificationManager) getSystemService(NOTIFICATION_SERVICE);
        if (nm == null) return;
        int pct = (int) (done * 100 / Math.max(1, s.size));
        nm.notify(NID, note(s.name, 100, pct, text != null ? text : pct + "% · " + gb(done) + " من " + gb(s.size) + " جيجا", true));
    }

    static String gb(long b) {
        return String.format(java.util.Locale.US, "%.2f", b / 1e9);
    }

    private Notification note(String name, int max, int pct, String text, boolean ongoing) {
        NotificationManager nm = (NotificationManager) getSystemService(NOTIFICATION_SERVICE);
        if (Build.VERSION.SDK_INT >= 26 && nm != null && nm.getNotificationChannel(CH) == null) {
            NotificationChannel ch = new NotificationChannel(CH, "تحميل الموديل", NotificationManager.IMPORTANCE_LOW);
            ch.setDescription("تقدّم تحميل موديل المساعد على التليفون");
            ch.setShowBadge(false);
            nm.createNotificationChannel(ch);
        }
        Intent open = new Intent(this, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        PendingIntent pi = PendingIntent.getActivity(this, 3, open, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
        int icon = getResources().getIdentifier("ic_stat_yawmi", "drawable", getPackageName());
        NotificationCompat.Builder b = new NotificationCompat.Builder(this, CH)
            .setSmallIcon(icon != 0 ? icon : getApplicationInfo().icon)
            .setColor(ACCENT)
            .setContentTitle("تحميل " + name)
            .setContentText(text)
            .setOnlyAlertOnce(true)
            .setOngoing(ongoing)
            .setPriority(NotificationCompat.PRIORITY_LOW)
            .setContentIntent(pi);
        if (max > 0) b.setProgress(max, pct, false);
        return b.build();
    }

    static String sha256(File f) throws Exception {
        MessageDigest md = MessageDigest.getInstance("SHA-256");
        try (InputStream in = new FileInputStream(f)) {
            byte[] buf = new byte[1 << 20];
            int n;
            while ((n = in.read(buf)) > 0) md.update(buf, 0, n);
        }
        StringBuilder sb = new StringBuilder();
        for (byte x : md.digest()) sb.append(String.format("%02x", x));
        return sb.toString();
    }
}
