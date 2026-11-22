import { Capacitor, registerPlugin } from '@capacitor/core';
const nativeOAuth = () => registerPlugin<{openAuthorization(options: {url: string}): Promise<void>}>('PolarisMcpOAuth');
export async function openMcpOAuthAuthorizationUrl(url: string) {
  if (new URL(url).protocol !== 'https:') throw new Error('授权页面必须使用 HTTPS。');
  if (Capacitor.isNativePlatform()) { await nativeOAuth().openAuthorization({url}); return; }
  globalThis.location.assign(url);
}
