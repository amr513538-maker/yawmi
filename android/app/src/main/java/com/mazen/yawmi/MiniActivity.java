package com.mazen.yawmi;

import android.graphics.Color;
import android.graphics.PixelFormat;
import android.graphics.drawable.ColorDrawable;
import android.os.Bundle;
import com.getcapacitor.BridgeActivity;
import com.getcapacitor.CapConfig;
import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import org.json.JSONObject;

/**
 * نافذة شات صغيرة فوق أي تطبيق أو فوق الشاشة الرئيسية (من الفقاعة أو ويدجت الشات).
 * نفس محرك المساعد ونفس البيانات، بس بتفتح mini.html بدل التطبيق كله.
 */
public class MiniActivity extends BridgeActivity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        registerPlugin(PhonePlugin.class);
        registerPlugin(HomePlugin.class);
        registerPlugin(ScreenPlugin.class);
        registerPlugin(LocalAIPlugin.class);
        registerPlugin(GoogleAuthPlugin.class);
        registerPlugin(VaultPlugin.class);
        config = miniConfig();
        super.onCreate(savedInstanceState);
        getWindow().setFormat(PixelFormat.TRANSLUCENT);
        getWindow().setBackgroundDrawable(new ColorDrawable(Color.TRANSPARENT));
        if (bridge != null && bridge.getWebView() != null) bridge.getWebView().setBackgroundColor(Color.TRANSPARENT);
    }

    /**
     * Capacitor بيحط شكل التطبيق العادي (نافذة مقفولة) جوه onCreate، فالجزء الفاضي كان بيبان أسود.
     * النافذة الصغيرة بتفضل بشكلها الشفاف دايمًا، والتطبيق اللي تحت يفضل باين.
     */
    @Override
    public void setTheme(int resid) {
        super.setTheme(R.style.AppTheme_Mini);
    }

    /** نفس إعدادات Capacitor بتاعة التطبيق، بس البداية mini.html */
    private CapConfig miniConfig() {
        try (InputStream in = getAssets().open("capacitor.config.json")) {
            byte[] b = new byte[in.available()];
            int n = 0;
            while (n < b.length) {
                int r = in.read(b, n, b.length - n);
                if (r < 0) break;
                n += r;
            }
            JSONObject o = new JSONObject(new String(b, 0, n, StandardCharsets.UTF_8));
            JSONObject server = o.optJSONObject("server");
            if (server == null) server = new JSONObject();
            server.put("appStartPath", "/mini.html");
            o.put("server", server);
            File dir = new File(getFilesDir(), "mini");
            if (!dir.exists() && !dir.mkdirs()) return null;
            try (FileOutputStream out = new FileOutputStream(new File(dir, "capacitor.config.json"))) {
                out.write(o.toString().getBytes(StandardCharsets.UTF_8));
            }
            return CapConfig.loadFromFile(this, dir.getAbsolutePath());
        } catch (Exception e) {
            return null;
        }
    }

    @Override
    public void onResume() {
        super.onResume();
        BubbleService.appShown(this, true);
    }

    @Override
    public void onPause() {
        super.onPause();
        BubbleService.appShown(this, false);
    }
}
