package com.mazen.yawmi;

import android.accessibilityservice.AccessibilityService;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.graphics.Color;
import android.graphics.PixelFormat;
import android.graphics.Rect;
import android.graphics.drawable.GradientDrawable;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.provider.Telephony;
import android.util.TypedValue;
import android.view.Gravity;
import android.view.MotionEvent;
import android.view.View;
import android.view.WindowManager;
import android.view.accessibility.AccessibilityEvent;
import android.view.accessibility.AccessibilityNodeInfo;
import android.view.accessibility.AccessibilityWindowInfo;
import android.widget.Button;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.TextView;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import java.util.regex.Pattern;
import org.json.JSONArray;
import org.json.JSONObject;

/**
 * المرحلة 5: المساعد يشوف الشاشة ويتحكم (خدمة «سهولة الاستخدام»).
 * - مقفول لحد ما المستخدم يشغّله من الإعدادات، وبيشتغل في التطبيقات اللي اختارها بس.
 * - «صلاحيات حساسة» (البنوك والمحافظ، كلمات السر، أكواد التحقق، SMS، شاشات الأمان) مقفولة لحد ما يفتحها.
 *   حتى وهي مفتوحة: ما بيكتبش كلمة سر، وزرار التحويل أو الدفع المستخدم هو اللي يدوسه.
 * - القراية لما المستخدم يطلب بس. التنفيذ: الخطة كلها بدوسة واحدة، وشريط «وقّف» فوق طول الوقت.
 * - «فكّرني لما»: المقارنة بتحصل هنا على التليفون، ومفيش حاجة بتتبعت للمساعد وهو مستني.
 */
public class YawmiAccess extends AccessibilityService {

    static volatile YawmiAccess I;
    static final String PREFS = "yawmi_ctl";
    static final String CH_WATCH = "yawmi_watch";
    private static final int MAX_NODES = 500;

    private final Handler main = new Handler(Looper.getMainLooper());
    private long lastScan = 0;

    // ---------- الإعدادات (جاية من الصفحة)
    static SharedPreferences prefs(Context c) {
        return c.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
    }

    static JSONObject cfg(Context c) {
        try {
            return new JSONObject(prefs(c).getString("cfg", "{}"));
        } catch (Exception e) {
            return new JSONObject();
        }
    }

    static boolean sens(Context c, String k) {
        JSONObject s = cfg(c).optJSONObject("sens");
        return s != null && s.optBoolean(k, false);
    }

    static boolean allowedApp(Context c, String pkg) {
        JSONArray a = cfg(c).optJSONArray("apps");
        if (a == null) return false;
        for (int i = 0; i < a.length(); i++) if (pkg.equals(a.optString(i))) return true;
        return false;
    }

    private static final Pattern BANK = Pattern.compile(
        "bank|banque|wallet|pay|cash|fawry|instapay|valu|nbe|cib|qnb|banquemisr|alexbank|emeint|etisalat\\.cash|orange\\.cash|wepay|meeza|paypal|revolut|wise\\.|binance|crypto|telda|khazna|halan|sympl|contactnow|souhoola|aman|mylo|forsa|money|finance|fintech|stc|ahly|banquemisr|adib|hsbc|nbk|saib|ebank|wallet|vodafone\\.(eg\\.)?(ana|cash)|myvodafone|myorange|myetisalat|myweb|we\\.eg",
        Pattern.CASE_INSENSITIVE
    );
    private static final Set<String> SEC = new HashSet<>();

    static {
        SEC.add("com.android.settings");
        SEC.add("com.android.systemui");
        SEC.add("com.google.android.packageinstaller");
        SEC.add("com.android.packageinstaller");
        SEC.add("com.google.android.permissioncontroller");
        SEC.add("com.android.permissioncontroller");
        SEC.add("com.google.android.gms");
        SEC.add("com.android.vending");
        SEC.add("com.android.keychain");
        SEC.add("com.samsung.android.lool");
    }

    static boolean isBank(String pkg) {
        return pkg != null && BANK.matcher(pkg).find();
    }

    static boolean isSms(Context c, String pkg) {
        if (pkg == null) return false;
        String d = null;
        try {
            d = Telephony.Sms.getDefaultSmsPackage(c);
        } catch (Exception ignored) {}
        return pkg.equals(d) || pkg.equals("com.google.android.apps.messaging") || pkg.equals("com.samsung.android.messaging") || pkg.equals("com.android.mms");
    }

    static boolean isSec(String pkg) {
        return pkg != null && SEC.contains(pkg);
    }

    /** ليه المساعد ما يقدرش يشتغل في التطبيق ده (null = يقدر) */
    static String block(Context c, String pkg) {
        if (pkg == null || pkg.isEmpty()) return "NO_WINDOW";
        if (pkg.equals(c.getPackageName())) return "SELF";
        if (!cfg(c).optBoolean("on", false)) return "OFF";
        if (isSms(c, pkg) && !sens(c, "sms")) return "SMS";
        if (isSec(pkg) && !sens(c, "sec")) return "SEC";
        if (isBank(pkg) && !sens(c, "bank")) return "BANK";
        if (!allowedApp(c, pkg)) return "NOT_ALLOWED";
        return null;
    }

    static String label(Context c, String pkg) {
        try {
            return String.valueOf(c.getPackageManager().getApplicationLabel(c.getPackageManager().getApplicationInfo(pkg, 0)));
        } catch (Exception e) {
            return pkg;
        }
    }

    // ---------- تطبيع الكلام للمقارنة (عربي وإنجليزي)
    static String norm(String s) {
        if (s == null) return "";
        s = s.toLowerCase(Locale.ROOT)
            .replaceAll("[ً-ٰٟـ]", "")
            .replaceAll("[أإآٱ]", "ا")
            .replace('ة', 'ه')
            .replaceAll("[ىی]", "ي")
            .replace('ک', 'ك')
            .replaceAll("[^\\p{L}\\p{N} ]", " ")
            .replaceAll("\\s+", " ")
            .trim();
        return s;
    }

    private static final Pattern CODE_WORD = Pattern.compile("code|otp|pin|verification|كود|رمز|تحقق|التحقق|كلمة المرور المؤقتة", Pattern.CASE_INSENSITIVE);
    private static final Pattern DIGITS = Pattern.compile("(?<![\\d٠-٩])[\\d٠-٩](?:[ \\-]?[\\d٠-٩]){3,7}(?![\\d٠-٩])");

    /** أكواد التحقق بتتخفى هنا الأول (لو «أكواد التحقق» مقفولة) */
    static String maskCodes(Context c, String t) {
        if (t == null || sens(c, "otp")) return t;
        if (!CODE_WORD.matcher(t).find()) return t;
        return maskDigits(t);
    }

    static String maskDigits(String t) {
        return DIGITS.matcher(t).replaceAll("[كود مخفي]");
    }

    // ---------- الخدمة
    @Override
    protected void onServiceConnected() {
        I = this;
    }

    @Override
    public boolean onUnbind(Intent intent) {
        if (I == this) I = null;
        stopRun("OFF");
        return super.onUnbind(intent);
    }

    @Override
    public void onDestroy() {
        if (I == this) I = null;
        super.onDestroy();
    }

    @Override
    public void onInterrupt() {}

    @Override
    public void onAccessibilityEvent(AccessibilityEvent e) {
        if (e == null || e.getPackageName() == null) return;
        String pkg = e.getPackageName().toString();
        try {
            if (e.getEventType() == AccessibilityEvent.TYPE_NOTIFICATION_STATE_CHANGED) {
                StringBuilder title = new StringBuilder(), body = new StringBuilder();
                if (e.getParcelableData() instanceof Notification) {
                    Bundle x = ((Notification) e.getParcelableData()).extras;
                    if (x != null) {
                        CharSequence t = x.getCharSequence(Notification.EXTRA_TITLE), b = x.getCharSequence(Notification.EXTRA_TEXT), bb = x.getCharSequence(Notification.EXTRA_BIG_TEXT);
                        if (t != null) title.append(t);
                        if (bb != null) body.append(bb);
                        else if (b != null) body.append(b);
                    }
                }
                for (CharSequence s : e.getText()) body.append(' ').append(s);
                Watches.check(this, pkg, title.toString(), body.toString(), true);
            } else if (e.getEventType() == AccessibilityEvent.TYPE_WINDOW_CONTENT_CHANGED || e.getEventType() == AccessibilityEvent.TYPE_WINDOW_STATE_CHANGED) {
                long now = System.currentTimeMillis();
                if (now - lastScan < 3000 || !Watches.watching(this, pkg)) return;
                lastScan = now;
                AccessibilityNodeInfo r = getRootInActiveWindow();
                if (r == null || r.getPackageName() == null || !pkg.equals(r.getPackageName().toString())) return;
                StringBuilder all = new StringBuilder();
                collectText(r, all, 0, new int[] { 0 });
                Watches.check(this, pkg, "", all.toString(), false);
            }
        } catch (Exception ignored) {}
    }

    private void collectText(AccessibilityNodeInfo n, StringBuilder out, int depth, int[] count) {
        if (n == null || depth > 40 || count[0] > MAX_NODES) return;
        count[0]++;
        if (!n.isPassword()) {
            if (n.getText() != null) out.append(n.getText()).append('\n');
            else if (n.getContentDescription() != null) out.append(n.getContentDescription()).append('\n');
        }
        for (int i = 0; i < n.getChildCount(); i++) collectText(n.getChild(i), out, depth + 1, count);
    }

    // ---------- قراية الشاشة (لما المستخدم يطلب)
    /** أعلى نافذة تطبيق مش «يومي» (تحت نافذة الشات الصغيرة لو مفتوحة) */
    AccessibilityNodeInfo appRoot() {
        try {
            List<AccessibilityWindowInfo> ws = getWindows();
            for (AccessibilityWindowInfo w : ws) {
                if (w.getType() != AccessibilityWindowInfo.TYPE_APPLICATION) continue;
                AccessibilityNodeInfo r = w.getRoot();
                if (r == null || r.getPackageName() == null) continue;
                if (getPackageName().equals(r.getPackageName().toString())) continue;
                return r;
            }
        } catch (Exception ignored) {}
        AccessibilityNodeInfo r = getRootInActiveWindow();
        if (r != null && r.getPackageName() != null && !getPackageName().equals(r.getPackageName().toString())) return r;
        return null;
    }

    /** نص الشاشة: كل سطر فيه كلام، وجنبه لو زرار أو خانة كتابة. region = جزء من الشاشة (اختياري) */
    JSONObject read(Rect region) {
        JSONObject o = new JSONObject();
        try {
            AccessibilityNodeInfo r = appRoot();
            String pkg = r == null || r.getPackageName() == null ? "" : r.getPackageName().toString();
            o.put("pkg", pkg);
            o.put("app", pkg.isEmpty() ? "" : label(this, pkg));
            String b = block(this, pkg);
            if (b != null) {
                o.put("blocked", b);
                return o;
            }
            JSONArray lines = new JSONArray();
            boolean[] pass = { false };
            if (!sens(this, "pass") && hasPassword(r, 0)) {
                o.put("blocked", "PASS");
                return o;
            }
            walk(r, lines, region, 0, new int[] { 0 }, pass);
            // كلمة «كود» في سطر والأرقام في سطر تاني: لو فيه كلمة كود في الشاشة، كل مجموعات الأرقام القصيرة بتستخبى
            if (!sens(this, "otp")) {
                boolean code = false;
                for (int i = 0; i < lines.length() && !code; i++) code = CODE_WORD.matcher(lines.optString(i)).find();
                if (code) {
                    JSONArray m = new JSONArray();
                    for (int i = 0; i < lines.length(); i++) m.put(maskDigits(lines.optString(i)));
                    lines = m;
                }
            }
            o.put("lines", lines);
            o.put("password", pass[0]);
        } catch (Exception ignored) {}
        return o;
    }

    private void walk(AccessibilityNodeInfo n, JSONArray out, Rect region, int depth, int[] count, boolean[] pass) throws Exception {
        if (n == null || depth > 40 || count[0] > MAX_NODES) return;
        count[0]++;
        if (!n.isVisibleToUser()) return;
        Rect b = new Rect();
        n.getBoundsInScreen(b);
        boolean inside = region == null || Rect.intersects(region, b);
        if (inside) {
            if (n.isPassword()) {
                pass[0] = true;
                out.put("[خانة كلمة سر]");
            } else {
                CharSequence t = n.getText() != null ? n.getText() : n.getContentDescription();
                if (t != null && t.toString().trim().length() > 0) {
                    String s = maskCodes(this, t.toString().trim());
                    if (s.length() > 600) s = s.substring(0, 600) + "…";
                    out.put((n.isEditable() ? "[خانة كتابة] " : n.isClickable() ? "[زرار] " : "") + s);
                }
            }
        }
        for (int i = 0; i < n.getChildCount(); i++) walk(n.getChild(i), out, region, depth + 1, count, pass);
    }

    // ---------- شريط «وقّف» وتحديد جزء من الشاشة (فوق أي تطبيق، من غير إذن زيادة)
    private View barView;
    private TextView barText;
    private LinearLayout barBtns;

    private int dp(float v) {
        return Math.round(TypedValue.applyDimension(TypedValue.COMPLEX_UNIT_DIP, v, getResources().getDisplayMetrics()));
    }

    private WindowManager wm() {
        return (WindowManager) getSystemService(WINDOW_SERVICE);
    }

    private Button pill(String t, int bg) {
        Button b = new Button(this);
        b.setText(t);
        b.setAllCaps(false);
        b.setTextColor(Color.WHITE);
        b.setTextSize(14);
        GradientDrawable d = new GradientDrawable();
        d.setColor(bg);
        d.setCornerRadius(dp(20));
        b.setBackground(d);
        b.setMinHeight(dp(40));
        b.setMinimumHeight(dp(40));
        b.setPadding(dp(14), 0, dp(14), 0);
        return b;
    }

    void showBar(final String text, final String[][] buttons) {
        main.post(() -> {
            try {
                if (barView == null) {
                    LinearLayout l = new LinearLayout(this);
                    l.setOrientation(LinearLayout.HORIZONTAL);
                    l.setGravity(Gravity.CENTER_VERTICAL);
                    l.setLayoutDirection(View.LAYOUT_DIRECTION_RTL);
                    l.setBackgroundColor(0xF01F2B27);
                    l.setPadding(dp(12), dp(8), dp(12), dp(8));
                    barText = new TextView(this);
                    barText.setTextColor(Color.WHITE);
                    barText.setTextSize(14);
                    l.addView(barText, new LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1));
                    barBtns = new LinearLayout(this);
                    barBtns.setOrientation(LinearLayout.HORIZONTAL);
                    l.addView(barBtns);
                    WindowManager.LayoutParams p = new WindowManager.LayoutParams(
                        WindowManager.LayoutParams.MATCH_PARENT,
                        WindowManager.LayoutParams.WRAP_CONTENT,
                        WindowManager.LayoutParams.TYPE_ACCESSIBILITY_OVERLAY,
                        WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE | WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN,
                        PixelFormat.TRANSLUCENT
                    );
                    p.gravity = Gravity.TOP;
                    int sb = getResources().getIdentifier("status_bar_height", "dimen", "android");
                    p.y = sb > 0 ? getResources().getDimensionPixelSize(sb) : dp(24);
                    wm().addView(l, p);
                    barView = l;
                }
                barText.setText(text);
                barBtns.removeAllViews();
                for (String[] b : buttons) {
                    Button x = pill(b[0], "stop".equals(b[1]) ? 0xFFC0392B : 0xFF0F7A5C);
                    final String act = b[1];
                    x.setOnClickListener(v -> onBar(act));
                    LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(LinearLayout.LayoutParams.WRAP_CONTENT, LinearLayout.LayoutParams.WRAP_CONTENT);
                    lp.setMarginStart(dp(6));
                    barBtns.addView(x, lp);
                }
            } catch (Exception ignored) {}
        });
    }

    void hideBar(long after) {
        main.postDelayed(() -> {
            if (barView != null && (cur == null || cur.finished)) {
                try {
                    wm().removeView(barView);
                } catch (Exception ignored) {}
                barView = null;
            }
        }, after);
    }

    private void onBar(String act) {
        Run r = cur;
        if (r == null) {
            hideBar(0);
            return;
        }
        synchronized (r) {
            if ("stop".equals(act)) r.cancel = true;
            else if ("go".equals(act)) r.resume = true;
            r.notifyAll();
        }
    }

    interface RegionCb {
        void done(Rect r);
    }

    /** المستخدم بيسحب على الشاشة يحدد جزء */
    void pickRegion(final RegionCb cb) {
        main.post(() -> {
            final FrameLayout f = new FrameLayout(this);
            f.setBackgroundColor(0x33000000);
            final View box = new View(this);
            GradientDrawable d = new GradientDrawable();
            d.setColor(0x22F0A500);
            d.setStroke(dp(2), 0xFFF0A500, dp(8), dp(5));
            box.setBackground(d);
            box.setVisibility(View.GONE);
            f.addView(box, new FrameLayout.LayoutParams(0, 0));
            final TextView tip = new TextView(this);
            tip.setText("اسحب على الجزء اللي عايز تسأل عنه");
            tip.setTextColor(Color.WHITE);
            tip.setBackgroundColor(0xE01F2B27);
            tip.setPadding(dp(12), dp(10), dp(12), dp(10));
            tip.setGravity(Gravity.CENTER);
            f.addView(tip, new FrameLayout.LayoutParams(FrameLayout.LayoutParams.MATCH_PARENT, FrameLayout.LayoutParams.WRAP_CONTENT, Gravity.TOP));
            LinearLayout btns = new LinearLayout(this);
            btns.setLayoutDirection(View.LAYOUT_DIRECTION_RTL);
            btns.setGravity(Gravity.CENTER);
            btns.setPadding(0, 0, 0, dp(24));
            final Button use = pill("استخدم الجزء ده", 0xFF0F7A5C), no = pill("لأ", 0xFF555555);
            use.setEnabled(false);
            btns.addView(use);
            LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(LinearLayout.LayoutParams.WRAP_CONTENT, LinearLayout.LayoutParams.WRAP_CONTENT);
            lp.setMarginStart(dp(8));
            btns.addView(no, lp);
            f.addView(btns, new FrameLayout.LayoutParams(FrameLayout.LayoutParams.MATCH_PARENT, FrameLayout.LayoutParams.WRAP_CONTENT, Gravity.BOTTOM));
            final Rect sel = new Rect();
            final float[] start = new float[2];
            final int[] loc = new int[2];
            f.setOnTouchListener((v, e) -> {
                f.getLocationOnScreen(loc);
                if (e.getAction() == MotionEvent.ACTION_DOWN) {
                    start[0] = e.getRawX();
                    start[1] = e.getRawY();
                } else if (e.getAction() == MotionEvent.ACTION_MOVE || e.getAction() == MotionEvent.ACTION_UP) {
                    sel.set((int) Math.min(start[0], e.getRawX()), (int) Math.min(start[1], e.getRawY()), (int) Math.max(start[0], e.getRawX()), (int) Math.max(start[1], e.getRawY()));
                    FrameLayout.LayoutParams bp = new FrameLayout.LayoutParams(sel.width(), sel.height());
                    bp.leftMargin = sel.left - loc[0];
                    bp.topMargin = sel.top - loc[1];
                    box.setLayoutParams(bp);
                    box.setVisibility(View.VISIBLE);
                    use.setEnabled(sel.width() > dp(24) && sel.height() > dp(24));
                }
                return true;
            });
            WindowManager.LayoutParams p = new WindowManager.LayoutParams(
                WindowManager.LayoutParams.MATCH_PARENT,
                WindowManager.LayoutParams.MATCH_PARENT,
                WindowManager.LayoutParams.TYPE_ACCESSIBILITY_OVERLAY,
                WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN,
                PixelFormat.TRANSLUCENT
            );
            final boolean[] once = { false };
            View.OnClickListener end = v -> {
                if (once[0]) return;
                once[0] = true;
                try {
                    wm().removeView(f);
                } catch (Exception ignored) {}
                cb.done(v == use ? new Rect(sel) : null);
            };
            use.setOnClickListener(end);
            no.setOnClickListener(end);
            try {
                wm().addView(f, p);
            } catch (Exception e) {
                cb.done(null);
            }
        });
    }

    // ---------- التنفيذ: الخطة كلها بدوسة واحدة
    interface RunCb {
        void done(JSONObject r);
    }

    static final class Run {
        JSONArray steps;
        String app;
        volatile boolean cancel, resume, finished;
        RunCb cb;
    }

    private volatile Run cur;

    boolean busy() {
        return cur != null && !cur.finished;
    }

    void stopRun(String why) {
        Run r = cur;
        if (r != null) synchronized (r) {
            r.cancel = true;
            r.notifyAll();
        }
    }

    /** false = فيه مهمة شغالة (من الشات الصغير أو التطبيق) */
    synchronized boolean tryRun(JSONArray steps, String app, RunCb cb) {
        if (busy()) return false;
        run(steps, app, cb);
        return true;
    }

    private void run(JSONArray steps, String app, RunCb cb) {
        final Run r = new Run();
        r.steps = steps;
        r.app = app;
        r.cb = cb;
        cur = r;
        new Thread(() -> exec(r), "yawmi-run").start();
    }

    private void finish(Run r, String status, int done, String reason) {
        if (r.finished) return;
        r.finished = true;
        String msg;
        switch (status) {
            case "done":
                msg = "✓ خلصت";
                break;
            case "stopped":
                msg = "وقّفت. ما كمّلتش.";
                break;
            case "wrong_chat":
                msg = "وقفت قبل الإرسال: المحادثة مش هي.";
                break;
            default:
                msg = "وقفت: " + (reason == null ? "" : reason);
        }
        showBar(msg, new String[0][]);
        hideBar(2500);
        Log.add(this, r.app, r.steps.length(), status);
        try {
            JSONObject o = new JSONObject();
            o.put("status", status);
            o.put("done", done);
            o.put("of", r.steps.length());
            if (reason != null) o.put("reason", reason);
            r.cb.done(o);
        } catch (Exception ignored) {}
    }

    private void sleep(Run r, long ms) {
        synchronized (r) {
            try {
                if (!r.cancel) r.wait(ms);
            } catch (InterruptedException ignored) {}
        }
    }

    private String curPkg() {
        AccessibilityNodeInfo n = getRootInActiveWindow();
        return n == null || n.getPackageName() == null ? "" : n.getPackageName().toString();
    }

    private void exec(Run r) {
        int n = r.steps.length();
        for (int i = 0; i < n; i++) {
            if (r.cancel) {
                finish(r, "stopped", i, null);
                return;
            }
            JSONObject s = r.steps.optJSONObject(i);
            if (s == null) {
                finish(r, "failed", i, "خطوة مش مفهومة");
                return;
            }
            showBar("✦ المساعد شغّال · خطوة " + (i + 1) + " من " + n, new String[][] { { "وقّف", "stop" } });
            String res = null;
            // المحادثة ممكن تاخد شوية لحد ما اسمها يظهر فوق: نستنى لحد 6 ثواني قبل ما نقول «مش هي»
            for (int t = 0; t < 7; t++) {
                res = step(r, s);
                if (res == null) break;
                boolean wrong = res.equals("!WRONG_CHAT");
                if (wrong ? t >= 6 : (res.startsWith("!") || t >= 1)) break;
                sleep(r, wrong ? 1000 : 1200);
                if (r.cancel) break;
            }
            if (r.cancel) {
                finish(r, "stopped", i, null);
                return;
            }
            if (res == null) continue;
            if (res.equals("!WRONG_CHAT")) {
                finish(r, "wrong_chat", i, "المحادثة اللي اتفتحت مش هي اللي في الخطة");
                return;
            }
            if (res.startsWith("!PAUSE:")) {
                // كلمة سر أو زرار دفع: المستخدم يكمّل بإيده ويدوس «كمّل»
                showBar(res.substring(7), new String[][] { { "كمّل", "go" }, { "خلّص", "stop" } });
                synchronized (r) {
                    long until = System.currentTimeMillis() + 5 * 60000;
                    while (!r.resume && !r.cancel && System.currentTimeMillis() < until) try {
                        r.wait(1000);
                    } catch (InterruptedException ignored) {}
                }
                if (!r.resume) {
                    finish(r, "stopped", i, null);
                    return;
                }
                r.resume = false;
                continue;
            }
            finish(r, res.startsWith("!BLOCK") ? "blocked" : "failed", i, res.replaceFirst("^!(BLOCK:)?", ""));
            return;
        }
        finish(r, "done", n, null);
    }

    private String waitPkg(Run r, String pkg, long ms) {
        long until = System.currentTimeMillis() + ms;
        while (System.currentTimeMillis() < until && !r.cancel) {
            String p = curPkg();
            if (p.equals(pkg)) return null;
            sleep(r, 300);
        }
        return "التطبيق ما اتفتحش";
    }

    /** null = نجحت، نص = فشلت (تتجرب تاني)، «!…» = وقفة نهائية */
    private String step(Run r, JSONObject s) {
        String op = s.optString("op");
        try {
            if (op.equals("open_app") || op.equals("open_url")) {
                String pkg = s.optString("pkg");
                String b = block(this, pkg);
                if (b != null) return "!BLOCK:" + b;
                Intent i;
                if (op.equals("open_app")) {
                    i = getPackageManager().getLaunchIntentForPackage(pkg);
                    if (i == null) return "!BLOCK:NO_APP";
                } else {
                    i = new Intent(Intent.ACTION_VIEW, Uri.parse(s.optString("url")));
                    i.setPackage(pkg);
                }
                i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                startActivity(i);
                return waitPkg(r, pkg, 8000);
            }
            AccessibilityNodeInfo root = getRootInActiveWindow();
            if (root == null) return "مفيش شاشة";
            String pkg = root.getPackageName() == null ? "" : root.getPackageName().toString();
            String b = block(this, pkg);
            if (b != null) return "!BLOCK:" + b;
            boolean passScreen = hasPassword(root, 0);
            if (passScreen && !sens(this, "pass")) return "!BLOCK:PASS";
            if (op.equals("back")) {
                performGlobalAction(GLOBAL_ACTION_BACK);
                sleep(r, 700);
                return null;
            }
            if (op.equals("wait")) {
                return find(root, s.optString("text"), false) != null ? null : "مش لاقي «" + s.optString("text") + "»";
            }
            if (op.equals("scroll")) {
                AccessibilityNodeInfo sc = scrollable(root, 0);
                if (sc == null) return "مفيش حاجة تتسحب";
                sc.performAction("up".equals(s.optString("dir")) ? AccessibilityNodeInfo.ACTION_SCROLL_BACKWARD : AccessibilityNodeInfo.ACTION_SCROLL_FORWARD);
                sleep(r, 700);
                return null;
            }
            if (op.equals("tap")) {
                AccessibilityNodeInfo n = find(root, s.optString("text"), true);
                if (n == null) return "مش لاقي «" + s.optString("text") + "»";
                if (isBank(pkg) && payWord(n)) return "!PAUSE:زرار دفع أو تحويل: دوسه إنت لو موافق، وبعدين «كمّل»";
                if (n.isPassword()) return "!PAUSE:خانة كلمة سر: اكتبها إنت، وبعدين «كمّل»";
                // زرار إرسال بـtap: نفس شروط «send» (لازم اسم المحادثة)
                if (isSendNode(n)) {
                    String expect = s.optString("expect");
                    if (expect.isEmpty() || !titleHas(root, expect)) return "!WRONG_CHAT";
                }
                if (!click(n)) return "ما عرفتش أدوس";
                sleep(r, 900);
                return null;
            }
            if (op.equals("type")) {
                AccessibilityNodeInfo n = editable(root, s.optString("field"));
                if (n == null) return "مش لاقي خانة الكتابة";
                if (n.isPassword() || hasPassword(root, 0)) {
                    if (!sens(this, "pass")) return "!BLOCK:PASS";
                    if (n.isPassword()) return "!PAUSE:خانة كلمة سر: اكتبها إنت، وبعدين «كمّل»";
                }
                Bundle a = new Bundle();
                a.putCharSequence(AccessibilityNodeInfo.ACTION_ARGUMENT_SET_TEXT_CHARSEQUENCE, s.optString("text"));
                n.performAction(AccessibilityNodeInfo.ACTION_FOCUS);
                if (!n.performAction(AccessibilityNodeInfo.ACTION_SET_TEXT, a)) return "ما عرفتش أكتب";
                sleep(r, 600);
                return null;
            }
            if (op.equals("send")) {
                // قبل الإرسال: اسم المحادثة على الشاشة لازم يكون هو اللي في الخطة
                String expect = s.optString("expect");
                if (expect.isEmpty() || !titleHas(root, expect)) return "!WRONG_CHAT";
                if (!sendable(root)) return "الرسالة مش مكتوبة";
                AccessibilityNodeInfo n = sendButton(root);
                if (n == null) return "مش لاقي زرار الإرسال";
                // في البنوك والمحافظ «إرسال» غالبًا تحويل: إنت اللي تدوسه
                if (isBank(pkg)) return "!PAUSE:زرار إرسال في تطبيق فلوس: دوسه إنت لو موافق، وبعدين «كمّل»";
                if (!click(n)) return "ما عرفتش أدوس إرسال";
                sleep(r, 1200);
                return null;
            }
            return "!خطوة مش معروفة";
        } catch (Exception e) {
            return "حصلت مشكلة";
        }
    }

    private static final Pattern PAY = Pattern.compile("تحويل|حوّل|حول|ادفع|إدفع|دفع|اشتر|شراء|تأكيد|أكد|اكد|إرسال|ارسال|ابعت|متابعة|استمرار|التالي|موافق|سحب|شحن|\\b(confirm|pay|transfer|send|buy|checkout|withdraw|continue|next|proceed|submit|ok|done|top ?up)\\b", Pattern.CASE_INSENSITIVE);

    private boolean payWord(AccessibilityNodeInfo n) {
        CharSequence t = n.getText() != null ? n.getText() : n.getContentDescription();
        return t != null && PAY.matcher(t).find();
    }

    private boolean click(AccessibilityNodeInfo n) {
        AccessibilityNodeInfo x = n;
        for (int i = 0; i < 6 && x != null; i++) {
            if (x.isClickable() && x.isEnabled()) return x.performAction(AccessibilityNodeInfo.ACTION_CLICK);
            x = x.getParent();
        }
        return false;
    }

    private AccessibilityNodeInfo find(AccessibilityNodeInfo root, String text, boolean visible) {
        String q = norm(text);
        if (q.isEmpty()) return null;
        List<AccessibilityNodeInfo> all = new ArrayList<>();
        flat(root, all, 0);
        AccessibilityNodeInfo best = null;
        for (AccessibilityNodeInfo n : all) {
            if (visible && !n.isVisibleToUser()) continue;
            String t = norm(n.getText() == null ? null : n.getText().toString()), d = norm(n.getContentDescription() == null ? null : n.getContentDescription().toString());
            if (t.equals(q) || d.equals(q)) return n;
            if (best == null && (t.contains(q) || d.contains(q))) best = n;
        }
        return best;
    }

    private void flat(AccessibilityNodeInfo n, List<AccessibilityNodeInfo> out, int depth) {
        if (n == null || depth > 40 || out.size() > MAX_NODES) return;
        out.add(n);
        for (int i = 0; i < n.getChildCount(); i++) flat(n.getChild(i), out, depth + 1);
    }

    private AccessibilityNodeInfo editable(AccessibilityNodeInfo root, String field) {
        List<AccessibilityNodeInfo> all = new ArrayList<>();
        flat(root, all, 0);
        String q = norm(field);
        AccessibilityNodeInfo first = null, focused = null;
        for (AccessibilityNodeInfo n : all) {
            if (!n.isEditable() || !n.isVisibleToUser()) continue;
            if (!q.isEmpty()) {
                CharSequence h = Build.VERSION.SDK_INT >= 26 ? n.getHintText() : null;
                String all2 = norm((h == null ? "" : h) + " " + (n.getContentDescription() == null ? "" : n.getContentDescription()) + " " + (n.getViewIdResourceName() == null ? "" : n.getViewIdResourceName()));
                if (all2.contains(q)) return n;
            }
            if (n.isFocused()) focused = n;
            if (first == null) first = n;
        }
        return focused != null ? focused : first;
    }

    private boolean hasPassword(AccessibilityNodeInfo n, int depth) {
        if (n == null || depth > 40) return false;
        if (n.isPassword() && n.isVisibleToUser()) return true;
        for (int i = 0; i < n.getChildCount(); i++) if (hasPassword(n.getChild(i), depth + 1)) return true;
        return false;
    }

    private AccessibilityNodeInfo scrollable(AccessibilityNodeInfo n, int depth) {
        if (n == null || depth > 40) return null;
        if (n.isScrollable() && n.isVisibleToUser()) return n;
        for (int i = 0; i < n.getChildCount(); i++) {
            AccessibilityNodeInfo x = scrollable(n.getChild(i), depth + 1);
            if (x != null) return x;
        }
        return null;
    }

    /** اسم المحادثة في أعلى الشاشة (ربع الشاشة اللي فوق) */
    // أرقام بس (والأرقام العربية بتتحول لإنجليزي)
    static String digits(String s) {
        if (s == null) return "";
        StringBuilder o = new StringBuilder();
        for (char c : s.toCharArray()) {
            if (c >= '0' && c <= '9') o.append(c);
            else if (c >= '\u0660' && c <= '\u0669') o.append((char) ('0' + (c - '\u0660')));
            else if (c >= '\u06F0' && c <= '\u06F9') o.append((char) ('0' + (c - '\u06F0')));
        }
        return o.toString();
    }

    /** العنوان بيطابق الاسم لو: نفس الاسم، أو الاسم ككلمات كاملة جواه («محمد مصطفى» في «محمد مصطفى أحمد»، مش «علي» في «علياء»)، أو نفس الرقم */
    static boolean titleMatch(String title, String expect) {
        String t = norm(title);
        if (t.isEmpty()) return false;
        for (String alt : expect.split("\\|")) {
            String q = norm(alt);
            if (q.isEmpty()) continue;
            if (t.equals(q) || (" " + t + " ").contains(" " + q + " ")) return true;
            String dq = digits(alt), dt = digits(title);
            if (dq.length() >= 7 && dt.length() >= 7) {
                String a = dq.substring(Math.max(0, dq.length() - 9)), b = dt.substring(Math.max(0, dt.length() - 9));
                if (a.equals(b)) return true;
            }
        }
        return false;
    }

    private boolean titleHas(AccessibilityNodeInfo root, String expect) {
        String q = norm(expect);
        if (q.isEmpty() && digits(expect).isEmpty()) return true;
        int h = getResources().getDisplayMetrics().heightPixels;
        List<AccessibilityNodeInfo> all = new ArrayList<>();
        flat(root, all, 0);
        for (AccessibilityNodeInfo n : all) {
            if (!n.isVisibleToUser() || n.isEditable()) continue;
            Rect b = new Rect();
            n.getBoundsInScreen(b);
            if (b.top > h / 4) continue;
            String raw = n.getText() != null ? n.getText().toString() : n.getContentDescription() != null ? n.getContentDescription().toString() : null;
            // الاسم لازم يطابق ككلمات كاملة أو بالرقم، وفي شريط العنوان
            if (!titleMatch(raw, expect)) continue;
            if (b.top < h / 8 || inToolbar(n)) return true;
        }
        return false;
    }

    private boolean inToolbar(AccessibilityNodeInfo n) {
        AccessibilityNodeInfo x = n;
        for (int i = 0; i < 6 && x != null; i++, x = x.getParent()) {
            String id = x.getViewIdResourceName() == null ? "" : x.getViewIdResourceName().toLowerCase(Locale.ROOT);
            String cl = x.getClassName() == null ? "" : x.getClassName().toString().toLowerCase(Locale.ROOT);
            if (id.contains("toolbar") || id.contains("action_bar") || id.contains("conversation_contact_name") || id.contains("contact_name") || id.endsWith("/title") || cl.contains("toolbar")) return true;
        }
        return false;
    }

    private boolean sendable(AccessibilityNodeInfo root) {
        AccessibilityNodeInfo e = editable(root, "");
        return e != null && e.getText() != null && e.getText().toString().trim().length() > 0;
    }

    private static final Pattern SEND = Pattern.compile("^(send|إرسال|ارسال|ابعت|إرسال الرسالة|send message)$", Pattern.CASE_INSENSITIVE);

    private boolean isSendNode(AccessibilityNodeInfo n) {
        for (AccessibilityNodeInfo x = n; x != null; x = x.getParent()) {
            String id = x.getViewIdResourceName() == null ? "" : x.getViewIdResourceName();
            CharSequence d = x.getContentDescription() != null ? x.getContentDescription() : x.getText();
            if (id.endsWith(":id/send") || id.endsWith(":id/send_btn") || id.endsWith(":id/send_button") || (d != null && SEND.matcher(d.toString().trim()).find())) return true;
            if (x.isClickable()) break;
        }
        return false;
    }

    private AccessibilityNodeInfo sendButton(AccessibilityNodeInfo root) {
        List<AccessibilityNodeInfo> all = new ArrayList<>();
        flat(root, all, 0);
        for (AccessibilityNodeInfo n : all) {
            if (!n.isVisibleToUser()) continue;
            String id = n.getViewIdResourceName() == null ? "" : n.getViewIdResourceName();
            CharSequence d = n.getContentDescription() != null ? n.getContentDescription() : n.getText();
            if (id.endsWith(":id/send") || id.endsWith(":id/send_btn") || id.endsWith(":id/send_button") || (d != null && SEND.matcher(d.toString().trim()).find())) return n;
        }
        return null;
    }

    // ---------- سجل التحكم: التطبيق وعدد الخطوات والنتيجة بس (من غير أي كلام من الشاشة)
    static final class Log {

        static void add(Context c, String app, int steps, String status) {
            try {
                JSONArray a = new JSONArray(prefs(c).getString("log", "[]")), b = new JSONArray();
                JSONObject e = new JSONObject();
                e.put("at", System.currentTimeMillis());
                e.put("app", app == null ? "" : app);
                e.put("steps", steps);
                e.put("result", status);
                b.put(e);
                for (int i = 0; i < a.length() && b.length() < 50; i++) b.put(a.get(i));
                prefs(c).edit().putString("log", b.toString()).apply();
            } catch (Exception ignored) {}
        }
    }

    // ---------- «فكّرني لما»
    static final class Watches {

        static JSONArray all(Context c) {
            try {
                return new JSONArray(prefs(c).getString("watches", "[]"));
            } catch (Exception e) {
                return new JSONArray();
            }
        }

        static synchronized void save(Context c, JSONArray a) {
            prefs(c).edit().putString("watches", a.toString()).apply();
            pkgs = null;
        }

        /** التطبيقات المتراقبة في الذاكرة (عشان أي حدث على الشاشة ما يقراش التخزين) */
        private static volatile Set<String> pkgs;

        static boolean watching(Context c, String pkg) {
            Set<String> p = pkgs;
            if (p == null) {
                p = new HashSet<>();
                JSONArray a = all(c);
                for (int i = 0; i < a.length(); i++) {
                    JSONObject w = a.optJSONObject(i);
                    if (w != null) p.add(w.optString("pkg"));
                }
                pkgs = p;
            }
            return p.contains(pkg);
        }

        static synchronized void check(Context c, String pkg, String title, String body, boolean notif) {
            JSONArray a = all(c), keep = new JSONArray();
            if (a.length() == 0) return;
            long now = System.currentTimeMillis();
            boolean changed = false;
            String nt = norm(title), nb = norm(body), both = nt + " " + nb;
            for (int i = 0; i < a.length(); i++) {
                JSONObject w = a.optJSONObject(i);
                if (w == null) continue;
                if (w.optLong("until", Long.MAX_VALUE) < now) {
                    changed = true;
                    continue;
                }
                boolean hit = pkg.equals(w.optString("pkg")) && block(c, pkg) == null;
                if (hit && !"".equals(w.optString("from"))) {
                    String f = norm(w.optString("from"));
                    hit = notif ? nt.contains(f) : both.contains(f);
                }
                JSONArray words = w.optJSONArray("words");
                if (hit && words != null) for (int k = 0; k < words.length(); k++) if (!both.contains(norm(words.optString(k)))) hit = false;
                if (hit && !notif && now - w.optLong("last", 0) < 10 * 60000) hit = false;
                if (hit && !canNotify(c)) hit = false;
                if (hit) {
                    notify(c, w);
                    changed = true;
                    try {
                        w.put("last", now);
                    } catch (Exception ignored) {}
                    if (w.optBoolean("once", true)) continue;
                }
                keep.put(w);
            }
            if (changed) save(c, keep);
        }

        static boolean canNotify(Context c) {
            NotificationManager nm = (NotificationManager) c.getSystemService(NOTIFICATION_SERVICE);
            if (nm == null || !nm.areNotificationsEnabled()) return false;
            if (Build.VERSION.SDK_INT >= 26) {
                NotificationChannel ch = nm.getNotificationChannel(CH_WATCH);
                if (ch != null && ch.getImportance() == NotificationManager.IMPORTANCE_NONE) return false;
            }
            return true;
        }

        static void notify(Context c, JSONObject w) {
            NotificationManager nm = (NotificationManager) c.getSystemService(NOTIFICATION_SERVICE);
            if (nm == null) return;
            if (Build.VERSION.SDK_INT >= 26 && nm.getNotificationChannel(CH_WATCH) == null) {
                NotificationChannel ch = new NotificationChannel(CH_WATCH, "فكّرني لما", NotificationManager.IMPORTANCE_HIGH);
                ch.setDescription("التذكيرات اللي طلبتها من المساعد");
                nm.createNotificationChannel(ch);
            }
            Intent open = c.getPackageManager().getLaunchIntentForPackage(w.optString("pkg"));
            PendingIntent pi = open == null ? null : PendingIntent.getActivity(c, w.optString("id").hashCode(), open, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
            int icon = c.getResources().getIdentifier("ic_stat_yawmi", "drawable", c.getPackageName());
            Notification.Builder b = Build.VERSION.SDK_INT >= 26 ? new Notification.Builder(c, CH_WATCH) : new Notification.Builder(c);
            b.setSmallIcon(icon != 0 ? icon : c.getApplicationInfo().icon)
                .setContentTitle(w.optString("label", "اللي طلبته حصل"))
                .setContentText(w.optString("app") + (w.optBoolean("once", true) ? " · التذكير ده خلص" : ""))
                .setAutoCancel(true);
            if (pi != null) b.setContentIntent(pi);
            try {
                nm.notify(("w" + w.optString("id")).hashCode(), b.build());
            } catch (Exception ignored) {}
        }
    }
}
