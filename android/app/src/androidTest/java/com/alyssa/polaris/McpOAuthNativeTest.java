package com.alyssa.polaris;

import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.net.Uri;
import androidx.test.core.app.ApplicationProvider;
import androidx.test.ext.junit.runners.AndroidJUnit4;
import com.getcapacitor.JSObject;
import org.junit.Test;
import org.junit.runner.RunWith;
import static org.junit.Assert.*;

@RunWith(AndroidJUnit4.class)
public class McpOAuthNativeTest {
    private final Context context = ApplicationProvider.getApplicationContext();

    private boolean handles(String url) {
        Intent intent = new Intent(Intent.ACTION_VIEW, Uri.parse(url))
            .addCategory(Intent.CATEGORY_BROWSABLE).setPackage(context.getPackageName());
        return context.getPackageManager().resolveActivity(intent, PackageManager.MATCH_DEFAULT_ONLY) != null;
    }

    @Test public void callbackResolvesOnlyForTheHeartbeatPackageAndPath() {
        assertTrue(handles("com.alyssa.polaris.debug://mcp/oauth/callback?state=sample"));
        assertFalse(handles("polaris://mcp/oauth/callback"));
        assertFalse(handles("com.alyssa.polaris.debug://mcp/other"));
    }

    private NativeSecretStorePlugin store() {
        return new NativeSecretStorePlugin() {
            @Override public Context getContext() { return context; }
        };
    }

    @Test public void oauthCredentialsSurvivePluginRecreationEncrypted() throws Exception {
        JSObject data = new JSObject();
        data.put("key", "test-synthetic");
        data.put("value", "synthetic-demo-value");
        HeartbeatWorkerTest.CapturedCall call = new HeartbeatWorkerTest.CapturedCall("set", data);
        store().set(call);
        assertTrue(call.resolved);
        try {
            String stored = context.getSharedPreferences("polaris_mcp_oauth_credentials", Context.MODE_PRIVATE)
                .getString("test-synthetic", null);
            assertNotNull(stored);
            assertFalse(stored.contains("synthetic-demo-value"));
            call = new HeartbeatWorkerTest.CapturedCall("get", data);
            store().get(call);
            assertEquals("synthetic-demo-value", call.result.getString("value"));
        } finally {
            store().delete(new HeartbeatWorkerTest.CapturedCall("delete", data));
        }
    }
}
