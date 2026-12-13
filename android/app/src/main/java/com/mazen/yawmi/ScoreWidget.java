package com.mazen.yawmi;

import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.Context;
import android.content.Intent;

public class ScoreWidget extends AppWidgetProvider {

    @Override
    public void onUpdate(Context c, AppWidgetManager m, int[] ids) {
        WidgetData.updateAll(c);
    }

    @Override
    public void onReceive(Context c, Intent intent) {
        if (WidgetData.TICK.equals(intent.getAction())) {
            WidgetData.updateAll(c);
            return;
        }
        super.onReceive(c, intent);
    }
}
