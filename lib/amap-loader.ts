/*
 * Lazy loader for AMap JS SDK v2.0
 */

let amapLoading: Promise<typeof window.AMap | null> | null = null;
let amapFallbackTried = false;

async function injectScript(version: string, key: string): Promise<typeof window.AMap | null> {
    return new Promise((resolve, reject) => {
        const existing = document.querySelector(`script[data-amap-version="${version}"]`);
        if (existing && window.AMap) {
            resolve(window.AMap);
            return;
        }
        const script = document.createElement('script');
        script.type = 'text/javascript';
        script.async = true;
        script.dataset.amapVersion = version;
        script.src = `https://webapi.amap.com/maps?v=${encodeURIComponent(version)}&key=${encodeURIComponent(key)}`;
        script.onerror = () => reject(new Error(`Failed to load AMap JS SDK v${version}`));
        script.onload = () => {
            if (window.AMap) resolve(window.AMap);
            else reject(new Error(`AMap JS SDK v${version} did not initialize`));
        };
        document.head.appendChild(script);
    });
}

export async function loadAMap(): Promise<typeof window.AMap | null> {
    if (typeof window === 'undefined') {
        return null;
    }
    if (window.AMap) return window.AMap;
    if (amapLoading) return amapLoading;

    const key = (process.env.NEXT_PUBLIC_AMAP_JS_KEY as string) || '';
    if (!key) {
        console.error('[AMap] 缺少 NEXT_PUBLIC_AMAP_JS_KEY，无法加载 JSAPI');
        return null;
    }
    // 注入前端 JSAPI 安全密钥（securityJsCode）
    const securityJsCode = process.env.NEXT_PUBLIC_AMAP_JS_SECURITY as string | undefined;
    if (securityJsCode) {
        (window as any)._AMapSecurityConfig = { securityJsCode };
    }

    const wantedVersion = (process.env.NEXT_PUBLIC_AMAP_JS_VERSION || '2.0').trim();

    amapLoading = (async () => {
        try {
            const sdk = await injectScript(wantedVersion, key);
            // 监听潜在的样式解码错误并尝试一次降级
            if (sdk && !amapFallbackTried) {
                const originalOnError = window.onerror;
                window.onerror = function (msg) {
                    if (typeof msg === 'string' && msg.includes('Unimplemented type: 3')) {
                        if (!amapFallbackTried) {
                            amapFallbackTried = true;
                            console.warn(
                                '[AMap] Vector decode error, falling back to v1.4.15 raster'
                            );
                            // 清理当前 SDK 脚本（不强制销毁实例，由调用处重建）
                            try {
                                const badScript = document.querySelector(
                                    `script[data-amap-version="${wantedVersion}"]`
                                );
                                badScript?.parentElement?.removeChild(badScript);
                            } catch {}
                            injectScript('1.4.15', key).then(() => {
                                console.info('[AMap] Fallback to v1.4.15 ready');
                            });
                        }
                    }
                    return originalOnError ? originalOnError.apply(this, arguments as any) : false;
                };
            }
            return sdk;
        } catch {
            if (!amapFallbackTried) {
                amapFallbackTried = true;
                try {
                    const fallback = await injectScript('1.4.15', key);
                    return fallback;
                } catch (e2) {
                    console.error('[AMap] primary and fallback load failed', e2);
                    return null;
                }
            }
            return null;
        }
    })();

    return amapLoading;
}
