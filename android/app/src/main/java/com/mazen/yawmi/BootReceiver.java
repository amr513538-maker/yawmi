package com.mazen.yawmi;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

/** بعد ما التليفون يقوم من الأول: الفقاعة ترجع لو كانت شغالة، والويدجت تتحدث */
public class BootReceiver extends BroadcastReceiver {

    @Override
    public void onReceive(Context c, Intent intent) {
        String a = intent.getAction();
        if (!Intent.ACTION_BOOT_COMPLETED.equals(a) && !Intent.ACTION_MY_PACKAGE_REPLACED.equals(a)) return;
        WidgetData.updateAll(c);
        if (BubbleService.wanted(c) && BubbleService.canOverlay(c)) {
            try {
                Intent i = new Intent(c, BubbleService.class).setAction(BubbleService.prefs(c).getBoolean("hidden", false) ? BubbleService.A_HIDE : BubbleService.A_SHOW);
                c.startForegroundService(i);
            } catch (Exception ignored) {}
        }
    }
}
