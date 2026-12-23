export default class VideoPopup {
  constructor({
    translate,
    closeOnBackdrop = true,
    widthPercent = 80,
    maxWidth = 1100,
    allowPlatformJump = true,
  }) {
    this.translate = translate;
    this.closeOnBackdrop = closeOnBackdrop;
    this.widthPercent = widthPercent;
    this.maxWidth = maxWidth;
    this.allowPlatformJump = allowPlatformJump;

    this.root = null;
    this.iframe = null;
    this.trigger = null;
    this.scrollY = 0;
    this.savedBodyStyle = null;
    this.inertElements = [];
  }

  get isOpen() {
    return Boolean(this.root);
  }

  open(media, trigger) {
    if (!media || !media.embedUrl) {
      return;
    }

    this.close({ restoreFocus: false });

    const titleText = this.translate(
      media.provider === "youtube" ? "youtube_title" : "bilibili_title"
    );

    const root = document.createElement("div");
    root.className = "dvp-backdrop";
    root.setAttribute("role", "dialog");
    root.setAttribute("aria-modal", "true");
    root.setAttribute("aria-label", titleText);
    root.tabIndex = -1;
    root.style.setProperty("--dvp-pct", String(this.widthPercent));
    root.style.setProperty("--dvp-wide", `${this.maxWidth}px`);

    const box = document.createElement("div");
    box.className =
      media.orientation === "portrait" ? "dvp-box dvp-portrait" : "dvp-box";

    const iframe = document.createElement("iframe");
    iframe.className = "dvp-iframe";
    iframe.setAttribute("title", titleText);
    iframe.setAttribute(
      "allow",
      "autoplay; encrypted-media; fullscreen; picture-in-picture"
    );
    iframe.setAttribute("allowfullscreen", "true");
    iframe.setAttribute("referrerpolicy", "strict-origin-when-cross-origin");

    // 关掉“允许跳转平台”时用 sandbox 禁止 iframe 打开站外页面。
    if (!this.allowPlatformJump) {
      iframe.setAttribute(
        "sandbox",
        "allow-scripts allow-same-origin allow-presentation allow-forms"
      );
    }

    iframe.src = media.embedUrl;

    box.append(iframe);
    root.append(box);
    root.addEventListener("click", this.handleBackdropClick);

    for (const element of [
      document.getElementById("main-outlet"),
      document.querySelector("header"),
    ]) {
      if (element && !element.hasAttribute("inert")) {
        element.setAttribute("inert", "");
        this.inertElements.push(element);
      }
    }

    document.body.append(root);
    document.addEventListener("keydown", this.handleKeyDown, true);

    this.root = root;
    this.iframe = iframe;
    this.trigger = trigger || null;

    this.lockScroll();
    root.focus({ preventScroll: true });
  }

  close({ restoreFocus = true } = {}) {
    if (!this.root) {
      return;
    }

    const root = this.root;
    const trigger = this.trigger;

    document.removeEventListener("keydown", this.handleKeyDown, true);
    root.removeEventListener("click", this.handleBackdropClick);

    if (this.iframe) {
      try {
        this.iframe.src = "about:blank";
      } catch {
        // 老浏览器在移除前清 src 可能抛错，忽略即可。
      }
      this.iframe.remove();
    }

    this.root = null;
    this.iframe = null;
    this.trigger = null;

    root.remove();
    this.unlockScroll();

    for (const element of this.inertElements) {
      element.removeAttribute("inert");
    }
    this.inertElements = [];

    if (restoreFocus && trigger && trigger.isConnected) {
      trigger.focus({ preventScroll: true });
    }
  }

  destroy() {
    this.close({ restoreFocus: false });
  }

  handleBackdropClick = (event) => {
    if (event.target === this.root && this.closeOnBackdrop) {
      this.close();
    }
  };

  handleKeyDown = (event) => {
    if (event.key === "Escape") {
      event.preventDefault();
      this.close();
    }
  };

  lockScroll() {
    const body = document.body;

    this.scrollY = window.scrollY;
    this.savedBodyStyle = {
      position: body.style.position,
      top: body.style.top,
      left: body.style.left,
      right: body.style.right,
      width: body.style.width,
      overflow: body.style.overflow,
      paddingRight: body.style.paddingRight,
    };

    const scrollbarWidth =
      window.innerWidth - document.documentElement.clientWidth;

    body.style.position = "fixed";
    body.style.top = `-${this.scrollY}px`;
    body.style.left = "0";
    body.style.right = "0";
    body.style.width = "100%";
    body.style.overflow = "hidden";

    if (scrollbarWidth > 0) {
      body.style.paddingRight = `${scrollbarWidth}px`;
    }
  }

  unlockScroll() {
    const body = document.body;
    const saved = this.savedBodyStyle;

    if (saved) {
      body.style.position = saved.position;
      body.style.top = saved.top;
      body.style.left = saved.left;
      body.style.right = saved.right;
      body.style.width = saved.width;
      body.style.overflow = saved.overflow;
      body.style.paddingRight = saved.paddingRight;
    }

    this.savedBodyStyle = null;
    window.scrollTo(0, this.scrollY);
  }
}
