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
 * المستوى 2: المساعد والتليفون. كل حاجة هنا بتتطلب من الصفحة لما المستخدم يسأل بس،
 * وأي فعل (منبه، مؤقت، موعد، رسالة، اتصال) بيفتح التطبيق بتاعه والمستخدم هو اللي بيأكد.
 * مفيش قراية لرسايل ولا جهات اتصال.
 */
@CapacitorPlugin(
    name = "YawmiPhone",
    permissions = {
        @Permission(alias = "calendar", strings = { Manifest.permission.READ_CALENDAR }),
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
        r.put("health", healthSupported() ? state("health") : "unsupported");
        r.put("usage", usageAllowed() ? "granted" : "denied");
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
        if (!"calendar".equals(what) && !"health".equals(what)) {
            call.reject("UNKNOWN");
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
        r.put("state", state(call.getString("what", "calendar")));
        call.resolve(r);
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
        }
    }

    @PluginMethod
    public void alarm(PluginCall call) {
        Intent i = new Intent(AlarmClock.ACTION_SET_ALARM);
        i.putExtra(AlarmClock.EXTRA_HOUR, call.getInt("hour", 7));
        i.putExtra(AlarmClock.EXTRA_MINUTES, call.getInt("minute", 0));
        String msg = call.getString("label", "");
        if (msg != null && !msg.isEmpty()) i.putExtra(AlarmClock.EXTRA_MESSAGE, msg);
        i.putExtra(AlarmClock.EXTRA_SKIP_UI, false);
        open(call, i);
    }

    @PluginMethod
    public void timer(PluginCall call) {
        Intent i = new Intent(AlarmClock.ACTION_SET_TIMER);
        i.putExtra(AlarmClock.EXTRA_LENGTH, Math.max(1, Math.min(86400, call.getInt("seconds", 60))));
        String msg = call.getString("label", "");
        if (msg != null && !msg.isEmpty()) i.putExtra(AlarmClock.EXTRA_MESSAGE, msg);
        i.putExtra(AlarmClock.EXTRA_SKIP_UI, false);
        open(call, i);
    }

    @PluginMethod
    public void addEvent(PluginCall call) {
        Intent i = new Intent(Intent.ACTION_INSERT).setData(CalendarContract.Events.CONTENT_URI);
        i.putExtra(CalendarContract.Events.TITLE, call.getString("title", ""));
        i.putExtra(CalendarContract.EXTRA_EVENT_BEGIN_TIME, call.getLong("start", System.currentTimeMillis()));
        Long end = call.getLong("end");
        if (end != null) i.putExtra(CalendarContract.EXTRA_EVENT_END_TIME, end);
        String place = call.getString("place");
        if (place != null) i.putExtra(CalendarContract.Events.EVENT_LOCATION, place);
        open(call, i);
    }

    @PluginMethod
    public void sms(PluginCall call) {
        String to = call.getString("to", "").replaceAll("[^0-9+]", "");
        Intent i = new Intent(Intent.ACTION_SENDTO, Uri.parse("smsto:" + to));
        i.putExtra("sms_body", call.getString("body", ""));
        open(call, i);
    }

    @PluginMethod
    public void dial(PluginCall call) {
        String to = call.getString("to", "").replaceAll("[^0-9+]", "");
        open(call, new Intent(Intent.ACTION_DIAL, Uri.parse("tel:" + to)));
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
