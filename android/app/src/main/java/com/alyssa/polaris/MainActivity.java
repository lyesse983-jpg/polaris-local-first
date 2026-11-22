package com.alyssa.polaris;

import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(SystemFilePlugin.class);
        registerPlugin(NativeSecretStorePlugin.class);
        registerPlugin(PolarisMcpOAuthPlugin.class);
        registerPlugin(LocalDataSqlitePlugin.class);
        registerPlugin(NativeProviderHttpPlugin.class);
        registerPlugin(PolarisTriggerAlarmPlugin.class);
        registerPlugin(PolarisHeartbeatWorkerPlugin.class);
        super.onCreate(savedInstanceState);
    }
}
