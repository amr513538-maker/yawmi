package com.mazen.yawmi;

import android.Manifest;
import android.app.AppOpsManager;
import android.app.usage.UsageStats;
import android.app.usage.UsageStatsManager;
import android.content.ActivityNotFoundException;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.content.pm.ApplicationInfo;
import android.content.pm.PackageManager;
import android.database.Cursor;
import android.net.Uri;
import android.os.BatteryManager;
import android.os.Build;
import android.os.Environment;
import android.os.OutcomeReceiver;
import android.os.Process;
import android.os.StatFs;
import android.provider.AlarmClock;
import android.provider.CalendarContract;
import android.provider.Settings;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Map;
import java.util.concurrent.Executor;

/**
 * المستوى 2: المساعد والتليفون. كل حاجة هنا بتتطلب من الصفحة لما المستخدم يسأل بس.
 * الأفعال (منبه، مؤقت، موعد، رسالة، مكالمة) بتتنفذ هنا مباشرة، بس بعد ما المستخدم يأكد الملخص في الشات («نفّذ»).
 * جهات الاتصال قراية بس (عشان يلاقي الاسم)، ومفيش قراية للرسايل خالص.
 * رسالة الواتساب الوحيدة اللي بتتفتح جاهزة والمستخدم يدوس «إرسال»: أندرويد ما بيسمحش لتطبيق يبعتها لوحده.
 */
@CapacitorPlugin(
    name = "YawmiPhone",
    permissions = {
        @Permission(alias = "calendar", strings = { Manifest.permission.READ_CALENDAR }),
        @Permission(alias = "calendarWrite", strings = { Manifest.permission.WRITE_CALENDAR }),
        @Permission(alias = "contacts", strings = { Manifest.permission.READ_CONTACTS }),
        @Permission(alias = "call", strings = { Manifest.permission.CALL_PHONE }),
        @Permission(alias = "sms", strings = { Manifest.permission.SEND_SMS }),
        @Permission(
            alias = "health",
            strings = { "android.permission.health.READ_STEPS", "android.permission.health.READ_SLEEP", "android.permission.health.READ_WEIGHT" }
        )
    }
)
public class PhonePlugin extends Plugin {

    private static final int HC_SDK = 34; // Health Connect جوه أندرويد نفسه من أندرويد 14

    private boolean healthSupported() {
        return Build.VERSION.SDK_INT >= HC_SDK;
    }

    private boolean usageAllowed() {
        Context c = getContext();
        AppOpsManager ops = (AppOpsManager) c.getSystemService(Context.APP_OPS_SERVICE);
        if (ops == null) return false;
        int mode = Build.VERSION.SDK_INT >= 29
            ? ops.unsafeCheckOpNoThrow(AppOpsManager.OPSTR_GET_USAGE_STATS, Process.myUid(), c.getPackageName())
            : ops.checkOpNoThrow(AppOpsManager.OPSTR_GET_USAGE_STATS, Process.myUid(), c.getPackageName());
        return mode == AppOpsManager.MODE_ALLOWED;
    }

    private String state(String alias) {
        PermissionState s = getPermissionState(alias);
        return s == PermissionState.GRANTED ? "granted" : "denied";
    }

    @PluginMethod
    public void status(PluginCall call) {
        JSObject r = new JSObject();
        r.put("sdk", Build.VERSION.SDK_INT);
        r.put("calendar", state("calendar"));
        r.put("calendarWrite", state("calendarWrite"));
        r.put("health", healthSupported() ? state("health") : "unsupported");
        r.put("usage", usageAllowed() ? "granted" : "denied");
        r.put("contacts", state("contacts"));
        r.put("call", state("call"));
        r.put("sms", state("sms"));
        r.put("whatsapp", installed("com.whatsapp") || installed("com.whatsapp.w4b"));
        call.resolve(r);
    }

    // الإذن: calendar أو health بطلب أندرويد العادي، وusage بيفتح صفحة إعدادات التليفون
    @PluginMethod
    public void ask(PluginCall call) {
        String what = call.getString("what", "");
        if ("usage".equals(what)) {
            Intent i = new Intent(Settings.ACTION_USAGE_ACCESS_SETTINGS);
            i.setData(Uri.parse("package:" + getContext().getPackageName()));
            try {
                getActivity().startActivity(i);
            } catch (ActivityNotFoundException e) {
                try {
                    getActivity().startActivity(new Intent(Settings.ACTION_USAGE_ACCESS_SETTINGS));
                } catch (ActivityNotFoundException e2) {
                    call.reject("NO_SETTINGS");
                    return;
                }
            }
            JSObject r = new JSObject();
            r.put("opened", true);
            call.resolve(r);
            return;
        }
        if ("health".equals(what) && !healthSupported()) {
            JSObject r = new JSObject();
            r.put("state", "unsupported");
            call.resolve(r);
            return;
        }
        if (!"calendar".equals(what) && !"health".equals(what) && !"contacts".equals(what) && !"call".equals(what) && !"sms".equals(what)) {
            call.reject("UNKNOWN");
            return;
        }
        if ("calendar".equals(what)) {
            if (calOk()) {
                JSObject r = new JSObject();
                r.put("state", "granted");
                call.resolve(r);
                return;
            }
            requestPermissionForAliases(new String[] { "calendar", "calendarWrite" }, call, "askDone");
            return;
        }
        if (getPermissionState(what) == PermissionState.GRANTED) {
            JSObject r = new JSObject();
            r.put("state", "granted");
            call.resolve(r);
            return;
        }
        requestPermissionForAlias(what, call, "askDone");
    }

    @PermissionCallback
    private void askDone(PluginCall call) {
        JSObject r = new JSObject();
        String what = call.getString("what", "calendar");
        r.put("state", "calendar".equals(what) ? (calOk() ? "granted" : "denied") : state(what));
        call.resolve(r);
    }

    private boolean calOk() {
        return getPermissionState("calendar") == PermissionState.GRANTED && getPermissionState("calendarWrite") == PermissionState.GRANTED;
    }

    // البطارية والمساحة: من غير إذن
    @PluginMethod
    public void device(PluginCall call) {
        JSObject r = new JSObject();
        Intent b = getContext().registerReceiver(null, new IntentFilter(Intent.ACTION_BATTERY_CHANGED));
        if (b != null) {
            int level = b.getIntExtra(BatteryManager.EXTRA_LEVEL, -1), scale = b.getIntExtra(BatteryManager.EXTRA_SCALE, -1);
            int st = b.getIntExtra(BatteryManager.EXTRA_STATUS, -1);
            if (level >= 0 && scale > 0) r.put("battery", Math.round(level * 100f / scale));
            r.put("charging", st == BatteryManager.BATTERY_STATUS_CHARGING || st == BatteryManager.BATTERY_STATUS_FULL);
        }
        StatFs fs = new StatFs(Environment.getDataDirectory().getPath());
        r.put("freeMB", fs.getAvailableBytes() / (1024 * 1024));
        r.put("totalMB", fs.getTotalBytes() / (1024 * 1024));
        call.resolve(r);
    }

    // المواعيد بين from وto (ملي ثانية)
    @PluginMethod
    public void events(PluginCall call) {
        if (getPermissionState("calendar") != PermissionState.GRANTED) {
            call.reject("NO_PERMISSION");
            return;
        }
        long from = call.getLong("from", 0L), to = call.getLong("to", 0L);
        if (to <= from) {
            call.reject("BAD_RANGE");
            return;
        }
        String[] proj = {
            CalendarContract.Instances.TITLE,
            CalendarContract.Instances.BEGIN,
            CalendarContract.Instances.END,
            CalendarContract.Instances.ALL_DAY,
            CalendarContract.Instances.EVENT_LOCATION
        };
        JSArray list = new JSArray();
        try (Cursor cur = CalendarContract.Instances.query(getContext().getContentResolver(), proj, from, to)) {
            if (cur != null) {
                while (cur.moveToNext() && list.length() < 50) {
                    JSObject e = new JSObject();
                    e.put("title", cur.getString(0));
                    e.put("start", cur.getLong(1));
                    e.put("end", cur.getLong(2));
                    e.put("allDay", cur.getInt(3) == 1);
                    e.put("place", cur.getString(4));
                    list.put(e);
                }
            }
        } catch (Exception ex) {
            call.reject("READ_FAILED");
            return;
        }
        JSObject r = new JSObject();
        r.put("events", list);
        call.resolve(r);
    }

    // وقت الاستخدام لكل تطبيق بين from وto
    @PluginMethod
    public void usage(PluginCall call) {
        if (!usageAllowed()) {
            call.reject("NO_PERMISSION");
            return;
        }
        long from = call.getLong("from", 0L), to = call.getLong("to", System.currentTimeMillis());
        UsageStatsManager um = (UsageStatsManager) getContext().getSystemService(Context.USAGE_STATS_SERVICE);
        if (um == null) {
            call.reject("UNSUPPORTED");
            return;
        }
        Map<String, UsageStats> m = um.queryAndAggregateUsageStats(from, to);
        PackageManager pm = getContext().getPackageManager();
        List<long[]> order = new ArrayList<>();
        List<String> names = new ArrayList<>();
        long total = 0;
        for (Map.Entry<String, UsageStats> en : m.entrySet()) {
            long ms = en.getValue().getTotalTimeInForeground();
            if (ms < 60000 || en.getKey().equals(getContext().getPackageName())) continue;
            String label;
            try {
                ApplicationInfo ai = pm.getApplicationInfo(en.getKey(), 0);
                if ((ai.flags & ApplicationInfo.FLAG_SYSTEM) != 0 && pm.getLaunchIntentForPackage(en.getKey()) == null) continue;
                label = String.valueOf(pm.getApplicationLabel(ai));
            } catch (PackageManager.NameNotFoundException e) {
                continue;
            }
            total += ms;
            order.add(new long[] { ms, names.size() });
            names.add(label);
        }
        Collections.sort(order, (a, b) -> Long.compare(b[0], a[0]));
        JSArray apps = new JSArray();
        for (int i = 0; i < order.size() && i < 12; i++) {
            JSObject a = new JSObject();
            a.put("app", names.get((int) order.get(i)[1]));
            a.put("min", Math.round(order.get(i)[0] / 60000.0));
            apps.put(a);
        }
        JSObject r = new JSObject();
        r.put("apps", apps);
        r.put("totalMin", Math.round(total / 60000.0));
        call.resolve(r);
    }

    // Health Connect (أندرويد 14+): خطوات ونوم بين from وto، وآخر وزن
    @PluginMethod
    public void health(PluginCall call) {
        if (!healthSupported()) {
            call.reject("UNSUPPORTED");
            return;
        }
        if (getPermissionState("health") != PermissionState.GRANTED) {
            call.reject("NO_PERMISSION");
            return;
        }
        Health.read(getContext(), call.getLong("from", 0L), call.getLong("to", System.currentTimeMillis()), call);
    }

    private void open(PluginCall call, Intent i) {
        i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        try {
            getActivity().startActivity(i);
            JSObject r = new JSObject();
            r.put("opened", true);
            call.resolve(r);
        } catch (ActivityNotFoundException e) {
            call.reject("NO_APP");
        } catch (Exception e) {
            call.reject("FAILED");
        }
    }

    @PluginMethod
    public void alarm(PluginCall call) {
        Intent i = new Intent(AlarmClock.ACTION_SET_ALARM);
        i.putExtra(AlarmClock.EXTRA_HOUR, call.getInt("hour", 7));
        i.putExtra(AlarmClock.EXTRA_MINUTES, call.getInt("minute", 0));
        String msg = call.getString("label", "");
        if (msg != null && !msg.isEmpty()) i.putExtra(AlarmClock.EXTRA_MESSAGE, msg);
        i.putExtra(AlarmClock.EXTRA_SKIP_UI, true); // المستخدم أكد في الشات: يتظبط من غير ما تطبيق الساعة يفتح
        open(call, i);
    }

    @PluginMethod
    public void timer(PluginCall call) {
        Intent i = new Intent(AlarmClock.ACTION_SET_TIMER);
        i.putExtra(AlarmClock.EXTRA_LENGTH, Math.max(1, Math.min(86400, call.getInt("seconds", 60))));
        String msg = call.getString("label", "");
        if (msg != null && !msg.isEmpty()) i.putExtra(AlarmClock.EXTRA_MESSAGE, msg);
        i.putExtra(AlarmClock.EXTRA_SKIP_UI, true);
        open(call, i);
    }

    /** موعد جديد في التقويم الأساسي مباشرة (بعد تأكيد المستخدم). بيرجّع id الموعد */
    @PluginMethod
    public void addEvent(PluginCall call) {
        if (getPermissionState("calendarWrite") != PermissionState.GRANTED) {
            call.reject("NO_PERMISSION");
            return;
        }
        String[] calName = { "" };
        long cal = writableCalendar(calName);
        if (cal < 0) {
            call.reject("NO_CALENDAR");
            return;
        }
        long start = call.getLong("start", System.currentTimeMillis());
        Long end = call.getLong("end");
        android.content.ContentValues v = new android.content.ContentValues();
        v.put(CalendarContract.Events.CALENDAR_ID, cal);
        v.put(CalendarContract.Events.TITLE, call.getString("title", ""));
        v.put(CalendarContract.Events.DTSTART, start);
        v.put(CalendarContract.Events.DTEND, end != null ? end : start + 3600000L);
        v.put(CalendarContract.Events.EVENT_TIMEZONE, java.util.TimeZone.getDefault().getID());
        String place = call.getString("place");
        if (place != null) v.put(CalendarContract.Events.EVENT_LOCATION, place);
        try {
            Uri u = getContext().getContentResolver().insert(CalendarContract.Events.CONTENT_URI, v);
            if (u == null) {
                call.reject("FAILED");
                return;
            }
            JSObject r = new JSObject();
            r.put("id", u.getLastPathSegment());
            r.put("calendar", calName[0]);
            call.resolve(r);
        } catch (Exception e) {
            call.reject("FAILED");
        }
    }

    private long writableCalendar(String[] name) {
        String[] cols = { CalendarContract.Calendars._ID, CalendarContract.Calendars.IS_PRIMARY, CalendarContract.Calendars.CALENDAR_DISPLAY_NAME };
        String sel = CalendarContract.Calendars.CALENDAR_ACCESS_LEVEL + ">=" + CalendarContract.Calendars.CAL_ACCESS_CONTRIBUTOR + " AND " + CalendarContract.Calendars.VISIBLE + "=1";
        long first = -1;
        try (Cursor c = getContext().getContentResolver().query(CalendarContract.Calendars.CONTENT_URI, cols, sel, null, null)) {
            if (c == null) return -1;
            while (c.moveToNext()) {
                if (first < 0) {
                    first = c.getLong(0);
                    name[0] = c.getString(2) == null ? "" : c.getString(2);
                }
                if (c.getInt(1) == 1) {
                    name[0] = c.getString(2) == null ? "" : c.getString(2);
                    return c.getLong(0);
                }
            }
        } catch (Exception ignored) {}
        return first;
    }

    private boolean installed(String pkg) {
        try {
            getContext().getPackageManager().getPackageInfo(pkg, 0);
            return true;
        } catch (Exception e) {
            return false;
        }
    }

    static final String WA_CALL = "vnd.android.cursor.item/vnd.com.whatsapp.voip.call";
    static final String WA_CALL_B = "vnd.android.cursor.item/vnd.com.whatsapp.w4b.voip.call";

    /** رقم الواتساب من السطر بتاعه (2010…@s.whatsapp.net ← 2010…) */
    private static String jid(String s) {
        if (s == null) return "";
        int at = s.indexOf('@');
        return digits(at > 0 ? s.substring(0, at) : s);
    }

    private static Object[] waRow(android.content.ContentResolver cr, String sel, String[] args) {
        try (
            Cursor c = cr.query(
                android.provider.ContactsContract.Data.CONTENT_URI,
                new String[] {
                    android.provider.ContactsContract.Data._ID,
                    android.provider.ContactsContract.Data.DATA1,
                    android.provider.ContactsContract.Data.MIMETYPE
                },
                "(" + android.provider.ContactsContract.Data.MIMETYPE + "=? OR " + android.provider.ContactsContract.Data.MIMETYPE + "=?) AND " + sel,
                concat(new String[] { WA_CALL, WA_CALL_B }, args),
                null
            )
        ) {
            if (c != null && c.moveToFirst()) return new Object[] { c.getLong(0), c.getString(1), c.getString(2) };
        } catch (Exception ignored) {}
        return null;
    }

    private static String[] concat(String[] a, String[] b) {
        String[] o = new String[a.length + b.length];
        System.arraycopy(a, 0, o, 0, a.length);
        System.arraycopy(b, 0, o, a.length, b.length);
        return o;
    }

    /** الحماية في التليفون نفسه كمان: الرقم لازم يكون في جهات الاتصال */
    private boolean inContacts(String number) {
        if (getPermissionState("contacts") != PermissionState.GRANTED) return false;
        Uri u = Uri.withAppendedPath(android.provider.ContactsContract.PhoneLookup.CONTENT_FILTER_URI, Uri.encode(number));
        try (Cursor c = getContext().getContentResolver().query(u, new String[] { android.provider.ContactsContract.PhoneLookup._ID }, null, null, null)) {
            return c != null && c.moveToFirst();
        } catch (Exception e) {
            return false;
        }
    }

    private static long idOf(PluginCall call, String key) {
        Object v = call.getData().opt(key);
        if (v instanceof Number) return ((Number) v).longValue();
        try {
            return Long.parseLong(String.valueOf(v));
        } catch (Exception e) {
            return -1;
        }
    }

    private static String digits(String s) {
        return s == null ? "" : s.replaceAll("[^0-9]", "");
    }

    /** آخر 9 أرقام: بيطابق 0100… و+20100… و20100… */
    private static String tail(String s) {
        String d = digits(s);
        return d.length() > 9 ? d.substring(d.length() - 9) : d;
    }

    /** كل جهات الاتصال (الاسم والأرقام، ومين عليه واتساب). البحث بالاسم بيحصل في الصفحة، واللي بيتبعت للمساعد أقرب كام اسم بس */
    @PluginMethod
    public void contacts(PluginCall call) {
        if (getPermissionState("contacts") != PermissionState.GRANTED) {
            call.reject("NO_PERMISSION");
            return;
        }
        android.content.ContentResolver cr = getContext().getContentResolver();
        java.util.HashMap<Long, JSObject> byId = new java.util.HashMap<>();
        java.util.HashMap<Long, JSArray> nums = new java.util.HashMap<>();
        java.util.HashMap<String, String> wa = new java.util.HashMap<>();
        try (
            Cursor c = cr.query(
                android.provider.ContactsContract.Data.CONTENT_URI,
                new String[] { android.provider.ContactsContract.Data.CONTACT_ID, android.provider.ContactsContract.Data.DATA1 },
                android.provider.ContactsContract.Data.MIMETYPE + "=? OR " + android.provider.ContactsContract.Data.MIMETYPE + "=?",
                new String[] { WA_CALL, WA_CALL_B },
                null
            )
        ) {
            if (c != null) while (c.moveToNext()) wa.put(c.getLong(0) + ":" + tail(c.getString(1)), jid(c.getString(1)));
        } catch (Exception ignored) {}
        String[] cols = {
            android.provider.ContactsContract.CommonDataKinds.Phone.CONTACT_ID,
            android.provider.ContactsContract.CommonDataKinds.Phone.DISPLAY_NAME,
            android.provider.ContactsContract.CommonDataKinds.Phone.NUMBER,
            android.provider.ContactsContract.CommonDataKinds.Phone.TYPE,
            android.provider.ContactsContract.CommonDataKinds.Phone.LABEL
        };
        try (Cursor c = cr.query(android.provider.ContactsContract.CommonDataKinds.Phone.CONTENT_URI, cols, null, null, null)) {
            if (c != null) while (c.moveToNext() && byId.size() < 5000) {
                long id = c.getLong(0);
                String num = c.getString(2);
                if (num == null || digits(num).length() < 3) continue;
                JSObject o = byId.get(id);
                if (o == null) {
                    o = new JSObject();
                    o.put("id", id);
                    o.put("name", c.getString(1) == null ? "" : c.getString(1));
                    byId.put(id, o);
                    nums.put(id, new JSArray());
                }
                JSArray ns = nums.get(id);
                String norm = num.replaceAll("[^0-9+]", "");
                boolean dup = false;
                for (int i = 0; i < ns.length(); i++) {
                    try {
                        if (tail(ns.getJSONObject(i).getString("number")).equals(tail(norm))) dup = true;
                    } catch (Exception ignored) {}
                }
                if (dup) continue;
                JSObject n = new JSObject();
                n.put("number", norm);
                int type = c.getInt(3);
                n.put("type", type == android.provider.ContactsContract.CommonDataKinds.Phone.TYPE_MOBILE ? "mobile"
                    : type == android.provider.ContactsContract.CommonDataKinds.Phone.TYPE_HOME ? "home"
                    : type == android.provider.ContactsContract.CommonDataKinds.Phone.TYPE_WORK ? "work" : "other");
                if (c.getString(4) != null) n.put("label", c.getString(4));
                String w = wa.get(id + ":" + tail(norm));
                n.put("wa", w != null && w.length() >= 6);
                if (w != null && w.length() >= 6) n.put("waNum", w);
                ns.put(n);
            }
        } catch (Exception e) {
            call.reject("FAILED");
            return;
        }
        JSArray out = new JSArray();
        for (Long id : byId.keySet()) {
            JSObject o = byId.get(id);
            o.put("nums", nums.get(id));
            out.put(o);
        }
        JSObject r = new JSObject();
        r.put("list", out);
        call.resolve(r);
    }

    /** مكالمة عادية بتبدأ على طول (بعد تأكيد المستخدم في الشات) */
    @PluginMethod
    public void callNow(PluginCall call) {
        if (getPermissionState("call") != PermissionState.GRANTED) {
            call.reject("NO_PERMISSION");
            return;
        }
        String to = call.getString("to", "").replaceAll("[^0-9+]", "");
        if (to.length() < 3) {
            call.reject("BAD_NUMBER");
            return;
        }
        if (!inContacts(to)) {
            call.reject("NOT_CONTACT");
            return;
        }
        Intent i = new Intent(Intent.ACTION_CALL, Uri.parse("tel:" + Uri.encode(to)));
        open(call, i);
    }

    /** مكالمة واتساب بتبدأ على طول: من سطر واتساب بتاع جهة الاتصال (لازم الرقم يكون متسجل وعليه واتساب) */
    @PluginMethod
    public void waCall(PluginCall call) {
        if (getPermissionState("contacts") != PermissionState.GRANTED) {
            call.reject("NO_PERMISSION");
            return;
        }
        long cid = idOf(call, "contactId");
        String t = tail(call.getString("to", ""));
        long dataId = -1;
        String mime = WA_CALL;
        try (
            Cursor c = getContext().getContentResolver().query(
                android.provider.ContactsContract.Data.CONTENT_URI,
                new String[] {
                    android.provider.ContactsContract.Data._ID,
                    android.provider.ContactsContract.Data.DATA1,
                    android.provider.ContactsContract.Data.MIMETYPE
                },
                "(" + android.provider.ContactsContract.Data.MIMETYPE + "=? OR " + android.provider.ContactsContract.Data.MIMETYPE + "=?) AND " + android.provider.ContactsContract.Data.CONTACT_ID + "=?",
                new String[] { WA_CALL, WA_CALL_B, String.valueOf(cid) },
                null
            )
        ) {
            if (c != null) while (c.moveToNext()) if (t.length() >= 6 && tail(c.getString(1)).equals(t)) {
                dataId = c.getLong(0);
                mime = c.getString(2);
            }
        } catch (Exception ignored) {}
        if (cid < 0 || dataId < 0) {
            call.reject("NO_WA");
            return;
        }
        Intent i = new Intent(Intent.ACTION_VIEW);
        i.setDataAndType(Uri.parse("content://com.android.contacts/data/" + dataId), mime);
        i.setPackage(WA_CALL_B.equals(mime) ? "com.whatsapp.w4b" : "com.whatsapp");
        open(call, i);
    }

    /** SMS بتتبعت على طول، وبنستنى رد الشبكة لحد 20 ثانية عشان نقول اتبعتت ولا لأ */
    @PluginMethod
    public void sendSms(PluginCall call) {
        if (getPermissionState("sms") != PermissionState.GRANTED) {
            call.reject("NO_PERMISSION");
            return;
        }
        final String to = call.getString("to", "").replaceAll("[^0-9+]", ""), body = call.getString("body", "");
        if (to.length() < 3 || body.isEmpty()) {
            call.reject("BAD_NUMBER");
            return;
        }
        if (!inContacts(to)) {
            call.reject("NOT_CONTACT");
            return;
        }
        final Context ctx = getContext();
        try {
            sendSmsNow(call, ctx, to, body);
        } catch (Exception e) {
            call.reject("FAILED");
        }
    }

    private void sendSmsNow(PluginCall call, Context ctx, String to, String body) {
        android.telephony.SmsManager sm = Build.VERSION.SDK_INT >= 31 ? ctx.getSystemService(android.telephony.SmsManager.class) : android.telephony.SmsManager.getDefault();
        if (sm == null) {
            call.reject("UNSUPPORTED");
            return;
        }
        final String action = "com.mazen.yawmi.SMS_SENT." + System.nanoTime();
        final ArrayList<String> parts = sm.divideMessage(body);
        final int[] left = { parts.size() };
        final boolean[] failed = { false }, done = { false };
        final android.os.Handler h = new android.os.Handler(android.os.Looper.getMainLooper());
        final android.content.BroadcastReceiver[] rx = new android.content.BroadcastReceiver[1];
        final Runnable finish = () -> {
            if (done[0]) return;
            done[0] = true;
            try {
                ctx.unregisterReceiver(rx[0]);
            } catch (Exception ignored) {}
            JSObject r = new JSObject();
            r.put("status", failed[0] ? "failed" : left[0] <= 0 ? "sent" : "unknown");
            call.resolve(r);
        };
        rx[0] = new android.content.BroadcastReceiver() {
            @Override
            public void onReceive(Context c, Intent i) {
                if (getResultCode() != android.app.Activity.RESULT_OK) failed[0] = true;
                left[0]--;
                if (left[0] <= 0 || failed[0]) finish.run();
            }
        };
        IntentFilter f = new IntentFilter(action);
        if (Build.VERSION.SDK_INT >= 33) ctx.registerReceiver(rx[0], f, Context.RECEIVER_NOT_EXPORTED);
        else ctx.registerReceiver(rx[0], f);
        ArrayList<android.app.PendingIntent> sent = new ArrayList<>();
        for (int k = 0; k < parts.size(); k++) {
            Intent si = new Intent(action).setPackage(ctx.getPackageName());
            sent.add(android.app.PendingIntent.getBroadcast(ctx, k, si, android.app.PendingIntent.FLAG_IMMUTABLE | android.app.PendingIntent.FLAG_ONE_SHOT));
        }
        try {
            sm.sendMultipartTextMessage(to, null, parts, sent, null);
        } catch (Exception e) {
            done[0] = true;
            try {
                ctx.unregisterReceiver(rx[0]);
            } catch (Exception ignored) {}
            call.reject("FAILED");
            return;
        }
        h.postDelayed(finish, 20000);
    }

    /** رسالة واتساب: المحادثة بتتفتح والرسالة مكتوبة، والمستخدم يدوس «إرسال» (أندرويد ما بيسمحش بغير كده) */
    @PluginMethod
    public void waText(PluginCall call) {
        if (getPermissionState("contacts") != PermissionState.GRANTED) {
            call.reject("NO_PERMISSION");
            return;
        }
        String num = digits(call.getString("wa", ""));
        Object[] row = num.length() >= 6 ? waRow(getContext().getContentResolver(), android.provider.ContactsContract.Data.DATA1 + " LIKE ?", new String[] { num + "@%" }) : null;
        if (row == null) {
            call.reject("NO_WA");
            return;
        }
        Intent i = new Intent(Intent.ACTION_VIEW, Uri.parse("https://api.whatsapp.com/send?phone=" + num + "&text=" + Uri.encode(call.getString("body", ""))));
        String pkg = WA_CALL_B.equals(row[2]) ? "com.whatsapp.w4b" : "com.whatsapp";
        if (installed(pkg)) i.setPackage(pkg);
        open(call, i);
    }

    /** Health Connect الخاص بأندرويد 14+ (من غير مكتبات إضافية). في كلاس لوحده عشان ما يتحمّلش على الأجهزة الأقدم. */
    @androidx.annotation.RequiresApi(api = HC_SDK)
    static final class Health {

        static void read(Context ctx, long from, long to, PluginCall call) {
            android.health.connect.HealthConnectManager hc = ctx.getSystemService(android.health.connect.HealthConnectManager.class);
            if (hc == null) {
                call.reject("UNSUPPORTED");
                return;
            }
            Executor ex = ctx.getMainExecutor();
            android.health.connect.TimeInstantRangeFilter range = new android.health.connect.TimeInstantRangeFilter.Builder()
                .setStartTime(Instant.ofEpochMilli(from))
                .setEndTime(Instant.ofEpochMilli(to))
                .build();
            JSObject r = new JSObject();
            android.health.connect.AggregateRecordsRequest<Long> steps = new android.health.connect.AggregateRecordsRequest.Builder<Long>(range)
                .addAggregationType(android.health.connect.datatypes.StepsRecord.STEPS_COUNT_TOTAL)
                .build();
            hc.aggregate(
                steps,
                ex,
                new OutcomeReceiver<android.health.connect.AggregateRecordsResponse<Long>, android.health.connect.HealthConnectException>() {
                    @Override
                    public void onResult(android.health.connect.AggregateRecordsResponse<Long> res) {
                        Long s = res.get(android.health.connect.datatypes.StepsRecord.STEPS_COUNT_TOTAL);
                        r.put("steps", s == null ? 0 : s);
                        sleep(hc, ex, range, r, call);
                    }

                    @Override
                    public void onError(android.health.connect.HealthConnectException e) {
                        call.reject("READ_FAILED");
                    }
                }
            );
        }

        static void sleep(
            android.health.connect.HealthConnectManager hc,
            Executor ex,
            android.health.connect.TimeInstantRangeFilter range,
            JSObject r,
            PluginCall call
        ) {
            android.health.connect.ReadRecordsRequestUsingFilters<android.health.connect.datatypes.SleepSessionRecord> q =
                new android.health.connect.ReadRecordsRequestUsingFilters.Builder<>(android.health.connect.datatypes.SleepSessionRecord.class)
                    .setTimeRangeFilter(range)
                    .build();
            hc.readRecords(
                q,
                ex,
                new OutcomeReceiver<
                    android.health.connect.ReadRecordsResponse<android.health.connect.datatypes.SleepSessionRecord>,
                    android.health.connect.HealthConnectException
                >() {
                    @Override
                    public void onResult(android.health.connect.ReadRecordsResponse<android.health.connect.datatypes.SleepSessionRecord> res) {
                        long ms = 0;
                        for (android.health.connect.datatypes.SleepSessionRecord s : res.getRecords()) ms +=
                            s.getEndTime().toEpochMilli() - s.getStartTime().toEpochMilli();
                        r.put("sleepMin", Math.round(ms / 60000.0));
                        weight(hc, ex, r, call);
                    }

                    @Override
                    public void onError(android.health.connect.HealthConnectException e) {
                        call.reject("READ_FAILED");
                    }
                }
            );
        }

        static void weight(android.health.connect.HealthConnectManager hc, Executor ex, JSObject r, PluginCall call) {
            android.health.connect.TimeInstantRangeFilter last30 = new android.health.connect.TimeInstantRangeFilter.Builder()
                .setStartTime(Instant.now().minusSeconds(30L * 86400))
                .setEndTime(Instant.now())
                .build();
            android.health.connect.ReadRecordsRequestUsingFilters<android.health.connect.datatypes.WeightRecord> q =
                new android.health.connect.ReadRecordsRequestUsingFilters.Builder<>(android.health.connect.datatypes.WeightRecord.class)
                    .setTimeRangeFilter(last30)
                    .setPageSize(50)
                    .build();
            hc.readRecords(
                q,
                ex,
                new OutcomeReceiver<
                    android.health.connect.ReadRecordsResponse<android.health.connect.datatypes.WeightRecord>,
                    android.health.connect.HealthConnectException
                >() {
                    @Override
                    public void onResult(android.health.connect.ReadRecordsResponse<android.health.connect.datatypes.WeightRecord> res) {
                        android.health.connect.datatypes.WeightRecord best = null;
                        for (android.health.connect.datatypes.WeightRecord w : res.getRecords()) if (
                            best == null || w.getTime().isAfter(best.getTime())
                        ) best = w;
                        if (best != null) {
                            r.put("weightKg", Math.round(best.getWeight().getInGrams() / 100.0) / 10.0);
                            r.put("weightAt", best.getTime().toEpochMilli());
                        }
                        call.resolve(r);
                    }

                    @Override
                    public void onError(android.health.connect.HealthConnectException e) {
                        call.resolve(r);
                    }
                }
            );
        }
    }
}
