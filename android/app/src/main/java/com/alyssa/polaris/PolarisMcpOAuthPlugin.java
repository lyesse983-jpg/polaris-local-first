package com.alyssa.polaris;

import android.content.Intent;
import android.net.Uri;
import com.getcapacitor.*;
import com.getcapacitor.annotation.CapacitorPlugin;

/** User-initiated authorization always opens in the external browser. */
@CapacitorPlugin(name = "PolarisMcpOAuth")
public class PolarisMcpOAuthPlugin extends Plugin {
    @PluginMethod public void openAuthorization(PluginCall call) {
        try {
            String raw = call.getString("url");
            if (raw == null || raw.length() > 12000) { call.reject("授权地址无效。"); return; }
            Uri uri = Uri.parse(raw);
            if (!"https".equals(uri.getScheme()) || uri.getHost() == null || uri.getUserInfo() != null) {
                call.reject("授权页面必须使用 HTTPS。"); return;
            }
            getActivity().startActivity(new Intent(Intent.ACTION_VIEW, uri).addCategory(Intent.CATEGORY_BROWSABLE));
            call.resolve();
        } catch (RuntimeException unavailable) { call.reject("无法打开授权页面，请检查默认浏览器。"); }
    }
}
