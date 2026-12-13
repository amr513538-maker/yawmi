package com.mazen.yawmi;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.view.View;
import android.widget.RemoteViews;
import java.util.Calendar;
import java.util.Locale;
import org.json.JSONArray;
import org.json.JSONObject;

/**
 * بيانات الويدجت: ملخص النهارده وبكره بيجي جاهز من الصفحة (YawmiHome.widgets)،
 * والويدجت بتختار منه حسب الساعة: البلوك الحالي، الصلاة الجاية، ويوم جديد بعد نهاية اليوم.
 */
final class WidgetData {

    static final String PREFS = "yawmi_widgets";
    static final String TICK = "com.mazen.yawmi.WIDGET_TICK";

    private WidgetData() {}

    static void save(Context c, String json) {
        c.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit().putString("data", json).apply();
    }

    static JSONObject load(Context c) {
        try {
            String s = c.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getString("data", null);
            return s == null ? null : new JSONObject(s);
        } catch (Exception e) {
            return null;
        }
    }

    static void updateAll(Context c) {
        AppWidgetManager m = AppWidgetManager.getInstance(c);
        if (m == null) return;
        int[] a = m.getAppWidgetIds(new ComponentName(c, ChatWidget.class)), b = m.getAppWidgetIds(new ComponentName(c, StatsWidget.class)),
            d = m.getAppWidgetIds(new ComponentName(c, ScoreWidget.class));
        update(c, m, a, "chat");
        update(c, m, b, "stats");
        update(c, m, d, "score");
        // من غير ويدجت على الشاشة مفيش داعي نصحّي التليفون
        if ((b != null && b.length > 0) || (d != null && d.length > 0)) schedule(c);
    }

    static void update(Context c, AppWidgetManager m, int[] ids, String kind) {
        if (ids == null || ids.length == 0) return;
        RemoteViews v = "chat".equals(kind) ? chat(c) : "stats".equals(kind) ? stats(c) : score(c);
        for (int id : ids) {
            try {
                m.updateAppWidget(id, v);
            } catch (Exception ignored) {}
        }
    }

    // ---- الوقت بنفس حساب التطبيق: اليوم بيخلص عند cut، واللي بعد نص الليل بيتحسب +1440
    static String fmt(int m) {
        m = ((m % 1440) + 1440) % 1440;
        int h = m / 60;
        return (h % 12 == 0 ? 12 : h % 12) + ":" + String.format(Locale.US, "%02d", m % 60) + " " + (h < 12 ? "ص" : "م");
    }

    static final class Now {
        String key;
        int min;
        JSONObject day, next;
    }

    static Now now(JSONObject d) {
        Now n = new Now();
        int cut = d == null ? 0 : d.optInt("cut", 0);
        Calendar r = Calendar.getInstance();
        int m = r.get(Calendar.HOUR_OF_DAY) * 60 + r.get(Calendar.MINUTE);
        Calendar l = (Calendar) r.clone();
        l.add(Calendar.MINUTE, -cut);
        n.key = String.format(Locale.US, "%04d-%02d-%02d", l.get(Calendar.YEAR), l.get(Calendar.MONTH) + 1, l.get(Calendar.DAY_OF_MONTH));
        n.min = m < cut ? m + 1440 : m;
        JSONArray days = d == null ? null : d.optJSONArray("days");
        if (days != null) for (int i = 0; i < days.length(); i++) {
            JSONObject x = days.optJSONObject(i);
            if (x != null && n.key.equals(x.optString("date"))) {
                n.day = x;
                n.next = days.optJSONObject(i + 1);
            }
        }
        return n;
    }

    static PendingIntent openMain(Context c, String to, int code) {
        Intent i = new Intent(c, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        i.putExtra(HomePlugin.EXTRA_TO, to);
        return PendingIntent.getActivity(c, code, i, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
    }

    static RemoteViews chat(Context c) {
        JSONObject d = load(c);
        RemoteViews v = new RemoteViews(c.getPackageName(), R.layout.widget_chat);
        String last = d == null ? "" : d.optString("last", "");
        boolean locked = d != null && d.optBoolean("locked", false);
        v.setTextViewText(R.id.w_last, locked ? "يومي مقفول برقم سري. افتحه تشوف المحادثة." : last.isEmpty() ? "أهلًا. اسألني عن يومك أو أي حاجة." : last);
        Intent mini = new Intent(c, MiniActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK).putExtra(HomePlugin.EXTRA_FROM, "home");
        v.setOnClickPendingIntent(R.id.w_ask, PendingIntent.getActivity(c, 20, mini, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT));
        v.setOnClickPendingIntent(R.id.w_last, openMain(c, "chat", 21));
        v.setOnClickPendingIntent(R.id.w_head, openMain(c, "chat", 22));
        return v;
    }

    static RemoteViews score(Context c) {
        JSONObject d = load(c);
        Now n = now(d);
        RemoteViews v = new RemoteViews(c.getPackageName(), R.layout.widget_score);
        v.setTextViewText(R.id.w_big, n.day == null ? "—" : n.day.optString("score", "—"));
        v.setOnClickPendingIntent(R.id.w_root, openMain(c, "today", 30));
        return v;
    }

    static void cell(RemoteViews v, int box, int val, int sub, boolean on, String value, String subText) {
        v.setViewVisibility(box, on ? View.VISIBLE : View.GONE);
        v.setTextViewText(val, value);
        v.setTextViewText(sub, subText == null ? "" : subText);
        v.setViewVisibility(sub, subText == null || subText.isEmpty() ? View.GONE : View.VISIBLE);
    }

    static RemoteViews stats(Context c) {
        JSONObject d = load(c);
        Now n = now(d);
        JSONObject show = d == null ? null : d.optJSONObject("show");
        boolean sScore = show == null || show.optBoolean("score", true), sMeals = show == null || show.optBoolean("meals", true),
            sBlock = show == null || show.optBoolean("block", true), sCourse = show == null || show.optBoolean("course", true),
            sPray = show == null || (show.optBoolean("prayer", true) && d.optBoolean("prayOn", true));
        RemoteViews v = new RemoteViews(c.getPackageName(), R.layout.widget_stats);
        JSONObject day = n.day;
        v.setTextViewText(R.id.w_date, day == null ? "" : day.optString("label", ""));
        String stale = "افتح يومي";
        cell(v, R.id.c_score, R.id.v_score, R.id.s_score, sScore, day == null ? "—" : day.optString("score", "—"), day == null ? stale : null);
        cell(v, R.id.c_meals, R.id.v_meals, R.id.s_meals, sMeals, day == null ? "—" : day.optString("meals", "—"), null);
        // البلوك الحالي والجاي
        String bv = "—", bs = null;
        if (day != null) {
            JSONArray bl = day.optJSONArray("blocks");
            JSONObject cur = null, nx = null;
            if (bl != null) for (int i = 0; i < bl.length(); i++) {
                JSONObject b = bl.optJSONObject(i);
                if (b == null) continue;
                if (b.optInt("s") <= n.min && n.min < b.optInt("e")) cur = b;
                else if (b.optInt("s") > n.min && nx == null) nx = b;
            }
            if (cur != null) {
                bv = cur.optString("n");
                bs = "لحد " + fmt(cur.optInt("e")) + (nx != null ? " · بعده " + nx.optString("n") : "");
            } else if (nx != null) {
                bv = "الجاي: " + nx.optString("n");
                bs = fmt(nx.optInt("s"));
            } else bv = "خلص اليوم";
        }
        cell(v, R.id.c_block, R.id.v_block, R.id.s_block, sBlock, bv, bs);
        // حصة الكورس
        String cv = "—", cs = null;
        if (day != null) {
            JSONObject co = day.optJSONObject("course");
            if (co == null) cv = "مفيش حصة النهارده";
            else if (co.optBoolean("done")) {
                cv = "✓ خلصت";
                cs = co.optString("n");
            } else {
                cv = fmt(co.optInt("t"));
                cs = co.optString("n");
            }
        }
        cell(v, R.id.c_course, R.id.v_course, R.id.s_course, sCourse, cv, cs);
        // الصلاة الجاية
        String pv = "—";
        JSONObject p = nextPrayer(n);
        if (p != null) pv = p.optString("n") + " " + fmt(p.optInt("min"));
        cell(v, R.id.c_pray, R.id.v_pray, R.id.s_pray, sPray, pv, null);
        v.setViewVisibility(R.id.r1, sScore || sMeals || sPray ? View.VISIBLE : View.GONE);
        v.setViewVisibility(R.id.r2, sBlock || sCourse ? View.VISIBLE : View.GONE);
        v.setViewVisibility(R.id.w_empty, sScore || sMeals || sBlock || sCourse || sPray ? View.GONE : View.VISIBLE);
        v.setOnClickPendingIntent(R.id.c_score, openMain(c, "today", 40));
        v.setOnClickPendingIntent(R.id.c_meals, openMain(c, "food", 41));
        v.setOnClickPendingIntent(R.id.c_block, openMain(c, "today", 42));
        v.setOnClickPendingIntent(R.id.c_course, openMain(c, "courses", 43));
        v.setOnClickPendingIntent(R.id.c_pray, openMain(c, "today", 44));
        v.setOnClickPendingIntent(R.id.w_head, openMain(c, "today", 45));
        v.setOnClickPendingIntent(R.id.w_empty, openMain(c, "prefs-phone", 46));
        return v;
    }

    static JSONObject nextPrayer(Now n) {
        if (n.day != null) {
            JSONArray ps = n.day.optJSONArray("prayers");
            if (ps != null) for (int i = 0; i < ps.length(); i++) {
                JSONObject x = ps.optJSONObject(i);
                if (x != null && x.optInt("min") > n.min) return x;
            }
        }
        if (n.next != null) {
            JSONArray ps = n.next.optJSONArray("prayers");
            if (ps != null && ps.length() > 0) return ps.optJSONObject(0);
        }
        return null;
    }

    /** تحديث عند أقرب تغيير: بداية أو نهاية بلوك، صلاة، أو يوم جديد */
    static void schedule(Context c) {
        JSONObject d = load(c);
        Now n = now(d);
        int best = n.min + 60;
        if (n.day != null) {
            JSONArray bl = n.day.optJSONArray("blocks");
            if (bl != null) for (int i = 0; i < bl.length(); i++) {
                JSONObject b = bl.optJSONObject(i);
                if (b == null) continue;
                for (int t : new int[] { b.optInt("s"), b.optInt("e") }) if (t > n.min && t < best) best = t;
            }
            JSONArray ps = n.day.optJSONArray("prayers");
            if (ps != null) for (int i = 0; i < ps.length(); i++) {
                JSONObject x = ps.optJSONObject(i);
                if (x != null && x.optInt("min") > n.min && x.optInt("min") < best) best = x.optInt("min");
            }
        }
        int cut = d == null ? 0 : d.optInt("cut", 0);
        if (cut + 1440 > n.min && cut + 1440 < best) best = cut + 1440;
        long at = System.currentTimeMillis() + Math.max(1, best - n.min) * 60000L - Calendar.getInstance().get(Calendar.SECOND) * 1000L + 2000L;
        AlarmManager am = (AlarmManager) c.getSystemService(Context.ALARM_SERVICE);
        if (am == null) return;
        Intent i = new Intent(c, StatsWidget.class).setAction(TICK);
        PendingIntent pi = PendingIntent.getBroadcast(c, 50, i, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
        try {
            am.set(AlarmManager.RTC, at, pi);
        } catch (Exception ignored) {}
    }
}
