import { useEffect, useRef } from 'react';
import { App as CapacitorApp } from '@capacitor/app';
import { Capacitor, type PluginListenerHandle } from '@capacitor/core';
import { clearMcpOAuthCallbackFromWebUrl, completeMcpOAuthAuthorization, dispatchMcpOAuthCompleted, isMcpOAuthCallbackUrl } from '../../engines/mcp-auth';
import { deleteMcpOAuthToken } from '../../engines/mcp-auth/secureStore';
import { invalidateMcpToolCatalogCache, resolveMcpToolCatalog } from '../../engines/mcpRuntime';
import { useRuntimeStore } from '../../stores/runtimeStore';

export function useMcpOAuthCallbackRuntime({enabled, setCommandStatus}: {enabled: boolean; setCommandStatus: (message: string, isError?: boolean) => void}) {
  const seen = useRef(new Set<string>());
  useEffect(() => {
    if (!enabled) return;
    let disposed = false;
    let listener: PluginListenerHandle | undefined;
    const receive = async (url: string) => {
      if (!isMcpOAuthCallbackUrl(url) || seen.current.has(url)) return;
      seen.current.add(url);
      if (seen.current.size > 64) seen.current.delete(seen.current.values().next().value!);
      try {
        const completed = await completeMcpOAuthAuthorization(url);
        if (!completed) return;
        const store = useRuntimeStore.getState();
        const server = store.mcpServers.find(item => item.id === completed.serverId);
        if (!server) { await deleteMcpOAuthToken(completed.serverId); return; }
        invalidateMcpToolCatalogCache();
        const catalog = await resolveMcpToolCatalog({servers: [{...server, isActive: true}], timeoutSeconds: store.mcpToolTimeoutSeconds,
          retryDelaysMs: [], useCachedOnFailure: false, includeDisabledTools: true});
        if (catalog.errors.length) throw new Error(catalog.errors.join('\n'));
        const fresh = useRuntimeStore.getState().mcpServers.find(item => item.id === server.id);
        if (!fresh || fresh.url !== server.url) return;
        store.updateMcpServer(server.id, {tools: catalog.tools.map(tool => ({name: tool.toolName, description: tool.description,
          inputSchema: tool.inputSchema, enabled: fresh.tools?.find(old => old.name === tool.toolName)?.enabled ?? true}))});
        await useRuntimeStore.getState().persistToDb();
        dispatchMcpOAuthCompleted(completed);
        setCommandStatus(`${server.name} 已授权，已读取 ${catalog.tools.length} 个工具。`);
      } catch (error) {
        setCommandStatus(error instanceof Error ? error.message : 'MCP 授权未完成，请重新连接。', true);
      } finally {
        clearMcpOAuthCallbackFromWebUrl();
      }
    };
    if (Capacitor.isNativePlatform()) {
      void CapacitorApp.addListener('appUrlOpen', event => { if (!disposed) void receive(event.url); }).then(handle => {
        if (disposed) void handle.remove(); else listener = handle;
      }).catch(() => { if (!disposed) setCommandStatus('无法接收 MCP 授权回调。', true); });
      void CapacitorApp.getLaunchUrl().then(event => { if (!disposed && event?.url) void receive(event.url); }).catch(() => {});
    } else if (typeof location !== 'undefined') {
      void receive(location.href);
    }
    return () => { disposed = true; void listener?.remove(); };
  }, [enabled, setCommandStatus]);
}
