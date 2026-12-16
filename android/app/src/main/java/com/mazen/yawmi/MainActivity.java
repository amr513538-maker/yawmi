package com.mazen.yawmi;

import android.content.Intent;
import android.os.Bundle;
import androidx.activity.EdgeToEdge;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        registerPlugin(PhonePlugin.class);
        registerPlugin(HomePlugin.class);
        registerPlugin(ScreenPlugin.class);
        registerPlugin(LocalAIPlugin.class);
        registerPlugin(GoogleAuthPlugin.class);
        registerPlugin(VaultPlugin.class);
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
    }

    @Override
    protected void onNewIntent(Intent intent) {
        setIntent(intent);
        super.onNewIntent(intent);
    }

    // الفقاعة بتستخبى والتطبيق نفسه قدامك (فيه زرار «اسأل» بتاعه)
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
