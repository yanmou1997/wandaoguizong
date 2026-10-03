export interface WindowInfo {
  windowWidth: number; windowHeight: number;
  safeArea?: { top: number; bottom: number };
}
export interface WechatWindow {
  getWindowInfo?: () => WindowInfo;
  getSystemInfoSync?: () => WindowInfo;
  getMenuButtonBoundingClientRect?: () => { bottom: number };
}
/** All returned values use the 750px-wide design coordinate system. */
export class SafeAreaAdapter {
  static measure(width: number, height: number, wx?: WechatWindow) {
    let info: WindowInfo = { windowWidth: width, windowHeight: height };
    let capsuleBottom = 0;
    try { info = wx?.getWindowInfo?.() ?? wx?.getSystemInfoSync?.() ?? info; } catch { /* Preview fallback. */ }
    try { capsuleBottom = wx?.getMenuButtonBoundingClientRect?.().bottom ?? 0; } catch { /* Not WeChat. */ }
    const scale = 750 / Math.max(1, info.windowWidth);
    const h = info.windowHeight * scale;
    const top = Math.max((info.safeArea?.top ?? 20) * scale, capsuleBottom * scale) + 16;
    const bottom = Math.max(0, info.windowHeight - (info.safeArea?.bottom ?? info.windowHeight - 16)) * scale;
    return { width: 750, height: h, top, bottom };
  }
}
