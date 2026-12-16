package com.bensoftware.besledger;

import com.getcapacitor.BridgeActivity;
import android.os.Bundle;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(EncryptedVaultPlugin.class);
        // Dev 即使误装了含短信入口的旧网页资源，也不提供读取桥。
        String id = getPackageName();
        if ("com.bensoftware.besledger".equals(id) || "com.bensoftware.besledger.emulator".equals(id)) {
            registerPlugin(SmsInboxPlugin.class);
        }
        super.onCreate(savedInstanceState);
    }
}
