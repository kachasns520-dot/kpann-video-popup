const SKIP_SELECTOR = [
  ".d-editor",
  ".d-editor-preview",
  ".ProseMirror",
  ".chat-channel",
  ".dvp-backdrop",
].join(",");

// 站内已有的卡片和懒加载播放器自己处理点击，弹窗组件不碰。
const EMBEDDED_SELECTOR = ".onebox, .lazy-video-container, .video-onebox";

export function isPathExcluded(pathname, patterns) {
  if (!patterns || !patterns.length) {
    return false;
  }

  return patterns.some((pattern) => {
    const value = String(pattern || "").trim();
    if (!value) {
      return false;
    }
    if (value === "/") {
      return pathname === "/";
    }

    const base = value.endsWith("/") ? value.slice(0, -1) : value;
    return pathname === base || pathname.startsWith(`${base}/`);
  });
}

export function findInterceptableAnchor(event, pathname) {
  if (!event || event.defaultPrevented) {
    return null;
  }

  if (event.button !== 0) {
    return null;
  }

  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
    return null;
  }

  const target = event.target;
  if (!(target instanceof Element)) {
    return null;
  }

  if (pathname.startsWith("/admin")) {
    return null;
  }

  if (target.closest(SKIP_SELECTOR)) {
    return null;
  }

  if (target.closest(EMBEDDED_SELECTOR)) {
    return null;
  }

  const cooked = target.closest(".cooked");
  if (!cooked || !cooked.closest("#main-outlet")) {
    return null;
  }

  const anchor = target.closest("a[href]");
  if (!anchor) {
    return null;
  }

  if (anchor.dataset.dvpSkip === "1" || anchor.hasAttribute("download")) {
    return null;
  }

  return anchor;
}
