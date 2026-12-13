package com.mazen.yawmi;

import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/**
 * المرحلة 4ب: فقاعة المساعد فوق التطبيقات، ونافذة الشات الصغيرة، وبيانات الويدجت.
 * الصفحة بتبعت ملخص اليوم جاهز للعرض، والويدجت بتختار منه حسب الساعة من غير ما تفتح التطبيق.
 */
@CapacitorPlugin(name = "YawmiHome")
public class HomePlugin extends Plugin {

    static final String EXTRA_TO = "yawmi_to";
    static final String EXTRA_FROM = "yawmi_from";

    @Override
    protected void handleOnNewIntent(Intent intent) {
        super.handleOnNewIntent(intent);
        JSObject r = launchOf(intent);
        if (r != null) notifyListeners("launch", r, true);
    }

    private static JSObject launchOf(Intent intent) {
        if (intent == null || (intent.getFlags() & Intent.FLAG_ACTIVITY_LAUNCHED_FROM_HISTORY) != 0) return null;
        String to = intent.getStringExtra(EXTRA_TO), from = intent.getStringExtra(EXTRA_FROM);
        if (to == null && from == null) return null;
        intent.removeExtra(EXTRA_TO);
        JSObject r = new JSObject();
        if (to != null) r.put("to", to);
        if (from != null) r.put("from", from);
        return r;
    }

    /** لو التطبيق اتفتح من ويدجت أو من الفقاعة: هو جاي لفين */
    @PluginMethod
    public void launch(PluginCall call) {
        JSObject r = launchOf(getActivity().getIntent());
        call.resolve(r == null ? new JSObject() : r);
    }

    private boolean canOverlay() {
        return Build.VERSION.SDK_INT < 23 || Settings.canDrawOverlays(getContext());
    }

    @PluginMethod
    public void bubbleStatus(PluginCall call) {
        JSObject r = new JSObject();
        r.put("perm", canOverlay());
        r.put("on", BubbleService.wanted(getContext()) && BubbleService.running());
        r.put("running", BubbleService.running());
        call.resolve(r);
    }

    /** بيفتح صفحة أندرويد «الظهور فوق التطبيقات التانية» للتطبيق ده */
    @PluginMethod
    public void askOverlay(PluginCall call) {
        Intent i = new Intent(Settings.ACTION_MANAGE_OVERLAY_PERMISSION, Uri.parse("package:" + getContext().getPackageName()));
        try {
            getActivity().startActivity(i);
            call.resolve();
        } catch (Exception e) {
            call.reject("NO_APP");
        }
    }

    @PluginMethod
    public void bubble(PluginCall call) {
        boolean on = Boolean.TRUE.equals(call.getBoolean("on", false));
        if (on && !canOverlay()) {
            call.reject("NO_PERMISSION");
            return;
        }
        if (on) BubbleService.start(getContext());
        else BubbleService.stop(getContext());
        JSObject r = new JSObject();
        r.put("on", on);
        call.resolve(r);
    }

    /** ملخص اليوم للويدجت (JSON جاهز). بيتحفظ وكل الويدجت بتتحدث */
    @PluginMethod
    public void widgets(PluginCall call) {
        String data = call.getString("data", "");
        if (data == null || data.isEmpty()) {
            call.reject("EMPTY");
            return;
        }
        WidgetData.save(getContext(), data);
        WidgetData.updateAll(getContext());
        call.resolve();
    }

    /** من نافذة الشات الصغيرة: افتح التطبيق كله على حاجة معينة */
    @PluginMethod
    public void openMain(PluginCall call) {
        Intent i = new Intent(getContext(), MainActivity.class);
        i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        i.putExtra(EXTRA_TO, call.getString("to", "chat"));
        getContext().startActivity(i);
        if (getActivity() instanceof MiniActivity) getActivity().finish();
        call.resolve();
    }

    @PluginMethod
    public void closeMini(PluginCall call) {
        call.resolve();
        if (getActivity() instanceof MiniActivity) getActivity().finish();
    }
}
