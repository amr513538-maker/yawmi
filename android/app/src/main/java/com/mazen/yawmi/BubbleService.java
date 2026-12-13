package com.mazen.yawmi;

import android.annotation.SuppressLint;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.ServiceInfo;
import android.graphics.Color;
import android.graphics.PixelFormat;
import android.graphics.drawable.GradientDrawable;
import android.os.Build;
import android.os.IBinder;
import android.provider.Settings;
import android.util.TypedValue;
import android.view.Gravity;
import android.view.MotionEvent;
import android.view.View;
import android.view.ViewConfiguration;
import android.view.WindowManager;
import android.widget.TextView;
import android.widget.Toast;
import androidx.core.app.NotificationCompat;
import androidx.core.app.ServiceCompat;

/**
 * فقاعة المساعد فوق كل التطبيقات. أندرويد بيشترط إشعار ثابت عشان ما يقفلهاش.
 * سحبها على ✕ تحت بيخفيها (ترجع من الإشعار)، و«وقّف المساعد» في الإشعار بيقفل الخدمة كلها.
 */
public class BubbleService extends Service {

    static final String PREFS = "yawmi_bubble";
    static final String CH = "yawmi_bubble";
    static final int NID = 7301;
    static final String A_SHOW = "show", A_HIDE = "hide", A_STOP = "stop";
    static final int ACCENT = 0xFF0F7A5C;

    private static BubbleService self;
    private static int appCount = 0; // شاشات يومي الظاهرة دلوقتي

    private WindowManager wm;
    private TextView bub, trash;
    private WindowManager.LayoutParams lp, tp;
    private boolean hidden = false;

    static SharedPreferences prefs(Context c) {
        return c.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
    }

    static boolean wanted(Context c) {
        return prefs(c).getBoolean("on", false);
    }

    static boolean running() {
        return self != null;
    }

    static boolean canOverlay(Context c) {
        return Build.VERSION.SDK_INT < 23 || Settings.canDrawOverlays(c);
    }

    static void start(Context c) {
        prefs(c).edit().putBoolean("on", true).putBoolean("hidden", false).apply();
        Intent i = new Intent(c, BubbleService.class).setAction(A_SHOW);
        if (Build.VERSION.SDK_INT >= 26) c.startForegroundService(i);
        else c.startService(i);
    }

    static void stop(Context c) {
        prefs(c).edit().putBoolean("on", false).apply();
        c.stopService(new Intent(c, BubbleService.class));
    }

    /** التطبيق نفسه أو نافذة الشات قدامك: الفقاعة تستخبى لحد ما تخرج */
    static void appShown(Context c, boolean shown) {
        appCount = Math.max(0, appCount + (shown ? 1 : -1));
        if (self != null) self.refreshVisible();
        // أندرويد ممكن يقفل الخدمة: لما التطبيق يبقى قدامك بترجع (ده الوقت اللي مسموح فيه تبدأ)
        else if (shown && wanted(c) && canOverlay(c)) {
            try {
                c.startForegroundService(new Intent(c, BubbleService.class).setAction(prefs(c).getBoolean("hidden", false) ? A_HIDE : A_SHOW));
            } catch (Exception ignored) {}
        }
    }

    private int dp(float v) {
        return Math.round(TypedValue.applyDimension(TypedValue.COMPLEX_UNIT_DIP, v, getResources().getDisplayMetrics()));
    }

    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }

    @Override
    public void onCreate() {
        super.onCreate();
        self = this;
        wm = (WindowManager) getSystemService(WINDOW_SERVICE);
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        // intent فاضي = أندرويد رجّع الخدمة بعد ما قفلها: نفس الحالة اللي كانت (ظاهرة أو مستخبية)
        String a = intent != null && intent.getAction() != null ? intent.getAction() : null;
        if (A_STOP.equals(a)) {
            prefs(this).edit().putBoolean("on", false).apply();
            Toast.makeText(this, "المساعد وقف. شغّله تاني من الإعدادات.", Toast.LENGTH_LONG).show();
            stopSelf();
            return START_NOT_STICKY;
        }
        hidden = a == null ? prefs(this).getBoolean("hidden", false) : A_HIDE.equals(a);
        prefs(this).edit().putBoolean("hidden", hidden).apply();
        try {
            int type = Build.VERSION.SDK_INT >= 34 ? ServiceInfo.FOREGROUND_SERVICE_TYPE_SPECIAL_USE : 0;
            ServiceCompat.startForeground(this, NID, note(), type);
        } catch (Exception e) {
            stopSelf();
            return START_NOT_STICKY;
        }
        if (!canOverlay(this) || !wanted(this)) {
            stopSelf();
            return START_NOT_STICKY;
        }
        ensureViews();
        refreshVisible();
        return START_STICKY;
    }

    private PendingIntent svc(String action, int code) {
        Intent i = new Intent(this, BubbleService.class).setAction(action);
        return Build.VERSION.SDK_INT >= 26
            ? PendingIntent.getForegroundService(this, code, i, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT)
            : PendingIntent.getService(this, code, i, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
    }

    private Notification note() {
        NotificationManager nm = (NotificationManager) getSystemService(NOTIFICATION_SERVICE);
        if (Build.VERSION.SDK_INT >= 26 && nm != null && nm.getNotificationChannel(CH) == null) {
            NotificationChannel ch = new NotificationChannel(CH, "فقاعة المساعد", NotificationManager.IMPORTANCE_MIN);
            ch.setDescription("إشعار ثابت بيشترطه أندرويد عشان الفقاعة تفضل ظاهرة");
            ch.setShowBadge(false);
            nm.createNotificationChannel(ch);
        }
        Intent open = new Intent(this, MiniActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK).putExtra(HomePlugin.EXTRA_FROM, "bubble");
        PendingIntent pi = PendingIntent.getActivity(this, 1, open, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
        int icon = getResources().getIdentifier("ic_stat_yawmi", "drawable", getPackageName());
        return new NotificationCompat.Builder(this, CH)
            .setSmallIcon(icon != 0 ? icon : getApplicationInfo().icon)
            .setColor(ACCENT)
            .setContentTitle("مساعد يومي شغال")
            .setContentText("الفقاعة ظاهرة فوق التطبيقات. أندرويد بيشترط الإشعار ده عشان ما يقفلهاش.")
            .setStyle(new NotificationCompat.BigTextStyle().bigText("الفقاعة ظاهرة فوق التطبيقات. أندرويد بيشترط الإشعار ده عشان ما يقفلهاش."))
            .setOngoing(true)
            .setPriority(NotificationCompat.PRIORITY_MIN)
            .setContentIntent(pi)
            .addAction(0, hidden ? "ورّي الفقاعة" : "اخفي الفقاعة", svc(hidden ? A_SHOW : A_HIDE, 2))
            .addAction(0, "وقّف المساعد", svc(A_STOP, 3))
            .build();
    }

    private int overlayType() {
        return Build.VERSION.SDK_INT >= 26 ? WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY : WindowManager.LayoutParams.TYPE_PHONE;
    }

    private GradientDrawable circle(int fill, int stroke) {
        GradientDrawable g = new GradientDrawable();
        g.setShape(GradientDrawable.OVAL);
        g.setColor(fill);
        if (stroke != 0) g.setStroke(dp(3), stroke);
        return g;
    }

    @SuppressLint("ClickableViewAccessibility")
    private void ensureViews() {
        if (bub != null) return;
        SharedPreferences p = prefs(this);
        bub = new TextView(this);
        bub.setText("✦");
        bub.setTextColor(Color.WHITE);
        bub.setTextSize(TypedValue.COMPLEX_UNIT_SP, 24);
        bub.setGravity(Gravity.CENTER);
        bub.setBackground(circle(ACCENT, Color.WHITE));
        bub.setElevation(dp(6));
        bub.setContentDescription("مساعد يومي: دوس تفتح الشات، أو اسحبها على ✕ تخفيها");
        lp = new WindowManager.LayoutParams(dp(56), dp(56), overlayType(),
            WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE | WindowManager.LayoutParams.FLAG_LAYOUT_NO_LIMITS, PixelFormat.TRANSLUCENT);
        lp.gravity = Gravity.TOP | Gravity.LEFT; // LEFT مش START: في العربي START بيبقى يمين والسحب يتعكس
        int sw = getResources().getDisplayMetrics().widthPixels, sh = getResources().getDisplayMetrics().heightPixels;
        lp.x = p.getInt("x", sw - dp(56) - dp(8));
        lp.y = p.getInt("y", sh / 3);
        clamp();

        trash = new TextView(this);
        trash.setText("✕");
        trash.setTextColor(Color.WHITE);
        trash.setTextSize(TypedValue.COMPLEX_UNIT_SP, 26);
        trash.setGravity(Gravity.CENTER);
        trash.setBackground(circle(0x8C000000, 0));
        trash.setVisibility(View.GONE);
        tp = new WindowManager.LayoutParams(dp(64), dp(64), overlayType(),
            WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE | WindowManager.LayoutParams.FLAG_NOT_TOUCHABLE, PixelFormat.TRANSLUCENT);
        tp.gravity = Gravity.BOTTOM | Gravity.CENTER_HORIZONTAL;
        tp.y = dp(40);

        final int slop = ViewConfiguration.get(this).getScaledTouchSlop();
        bub.setOnTouchListener(new View.OnTouchListener() {
            float sx, sy;
            int ox, oy;
            boolean drag;

            @Override
            public boolean onTouch(View v, MotionEvent e) {
                switch (e.getActionMasked()) {
                    case MotionEvent.ACTION_DOWN:
                        sx = e.getRawX();
                        sy = e.getRawY();
                        ox = lp.x;
                        oy = lp.y;
                        drag = false;
                        return true;
                    case MotionEvent.ACTION_MOVE:
                        float dx = e.getRawX() - sx, dy = e.getRawY() - sy;
                        if (!drag && Math.hypot(dx, dy) > slop) {
                            drag = true;
                            trash.setVisibility(View.VISIBLE);
                        }
                        if (drag) {
                            lp.x = ox + Math.round(dx);
                            lp.y = oy + Math.round(dy);
                            safeUpdate(bub, lp);
                            trash.setBackground(circle(overTrash(e) ? 0xFFB3261E : 0x8C000000, 0));
                        }
                        return true;
                    case MotionEvent.ACTION_UP:
                    case MotionEvent.ACTION_CANCEL:
                        trash.setVisibility(View.GONE);
                        if (!drag) {
                            if (e.getActionMasked() == MotionEvent.ACTION_UP) openChat();
                            return true;
                        }
                        if (overTrash(e)) {
                            hideBubble();
                            return true;
                        }
                        int w = getResources().getDisplayMetrics().widthPixels;
                        lp.x = lp.x + dp(28) < w / 2 ? dp(8) : w - dp(56) - dp(8);
                        clamp();
                        safeUpdate(bub, lp);
                        prefs(BubbleService.this).edit().putInt("x", lp.x).putInt("y", lp.y).apply();
                        return true;
                }
                return false;
            }
        });
        try {
            wm.addView(trash, tp);
            wm.addView(bub, lp);
        } catch (Exception e) {
            bub = null;
            trash = null;
            stopSelf();
        }
    }

    /** الفقاعة جوه الشاشة دايمًا (بعد اللف أو تغيير المقاس) */
    private void clamp() {
        int sw = getResources().getDisplayMetrics().widthPixels, sh = getResources().getDisplayMetrics().heightPixels;
        lp.x = Math.max(0, Math.min(sw - dp(56), lp.x));
        lp.y = Math.max(dp(24), Math.min(sh - dp(120), lp.y));
    }

    @Override
    public void onConfigurationChanged(android.content.res.Configuration c) {
        super.onConfigurationChanged(c);
        if (bub == null) return;
        int sw = getResources().getDisplayMetrics().widthPixels;
        lp.x = lp.x + dp(28) < sw / 2 ? dp(8) : sw - dp(56) - dp(8);
        clamp();
        safeUpdate(bub, lp);
    }

    private boolean overTrash(MotionEvent e) {
        int sw = getResources().getDisplayMetrics().widthPixels, sh = getResources().getDisplayMetrics().heightPixels;
        float cx = sw / 2f, cy = sh - dp(40) - dp(32);
        return Math.hypot(e.getRawX() - cx, e.getRawY() - cy) < dp(70);
    }

    private void safeUpdate(View v, WindowManager.LayoutParams p) {
        try {
            wm.updateViewLayout(v, p);
        } catch (Exception ignored) {}
    }

    private void openChat() {
        Intent i = new Intent(this, MiniActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK).putExtra(HomePlugin.EXTRA_FROM, "bubble");
        try {
            startActivity(i);
        } catch (Exception ignored) {}
    }

    private void hideBubble() {
        hidden = true;
        prefs(this).edit().putBoolean("hidden", true).apply();
        refreshVisible();
        NotificationManager nm = (NotificationManager) getSystemService(NOTIFICATION_SERVICE);
        if (nm != null) nm.notify(NID, note());
        Toast.makeText(this, "الفقاعة اتخفت. رجّعها من الإشعار فوق.", Toast.LENGTH_LONG).show();
    }

    void refreshVisible() {
        if (bub == null) return;
        bub.setVisibility(hidden || appCount > 0 ? View.GONE : View.VISIBLE);
    }

    @Override
    public void onDestroy() {
        self = null;
        try {
            if (bub != null) wm.removeView(bub);
            if (trash != null) wm.removeView(trash);
        } catch (Exception ignored) {}
        bub = null;
        trash = null;
        super.onDestroy();
    }
}
