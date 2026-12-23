let dialogCounter = 0;

export default class VideoPopup {
  constructor({
    translate,
    closeOnBackdrop = true,
    widthPercent = 80,
    maxWidth = 1100,
  }) {
    this.translate = translate;
    this.closeOnBackdrop = closeOnBackdrop;
    this.widthPercent = widthPercent;
    this.maxWidth = maxWidth;

    this.root = null;
    this.iframe = null;
    this.closeButton = null;
    this.trigger = null;
    this.scrollY = 0;
    this.savedBodyStyle = null;
  }

  get isOpen() {
    return Boolean(this.root);
  }

  open(media, trigger) {
    if (!media || !media.embedUrl) {
      return;
    }

    this.close({ restoreFocus: false });

    const titleId = `dvp-title-${(dialogCounter += 1)}`;
    const titleText = this.translate(
      media.provider === "youtube" ? "youtube_title" : "bilibili_title"
    );

    const root = document.createElement("div");
    root.className = "dvp-backdrop";
    root.setAttribute("role", "dialog");
    root.setAttribute("aria-modal", "true");
    root.setAttribute("aria-labelledby", titleId);
    root.style.setProperty("--dvp-pct", String(this.widthPercent));
    root.style.setProperty("--dvp-wide", `${this.maxWidth}px`);

    const box = document.createElement("div");
    box.className = "dvp-box";

    const bar = document.createElement("div");
    bar.className = "dvp-bar";

    const title = document.createElement("div");
    title.className = "dvp-title";
    title.id = titleId;
    title.textContent = titleText;

    const closeButton = document.createElement("button");
    closeButton.type = "button";
    closeButton.className = "dvp-close";
    closeButton.setAttribute("aria-label", this.translate("close"));
    closeButton.textContent = "\u00d7";

    bar.append(title, closeButton);

    const frame = document.createElement("div");
    frame.className = "dvp-frame";

    const iframe = document.createElement("iframe");
    iframe.className = "dvp-iframe";
    iframe.setAttribute("title", titleText);
    iframe.setAttribute(
      "allow",
      "autoplay; encrypted-media; fullscreen; picture-in-picture"
    );
    iframe.setAttribute("allowfullscreen", "true");
    iframe.setAttribute("referrerpolicy", "strict-origin-when-cross-origin");
    iframe.src = media.embedUrl;

    frame.append(iframe);

    const foot = document.createElement("div");
    foot.className = "dvp-foot";

    const original = document.createElement("a");
    original.className = "dvp-original";
    original.href = media.sourceUrl;
    original.target = "_blank";
    original.rel = "noopener noreferrer";
    original.textContent = this.translate("open_original");

    foot.append(original);
    box.append(bar, frame, foot);
    root.append(box);

    root.addEventListener("click", this.handleBackdropClick);

    document.body.append(root);
    document.addEventListener("keydown", this.handleKeyDown, true);

    this.root = root;
    this.iframe = iframe;
    this.closeButton = closeButton;
    this.trigger = trigger || null;

    this.lockScroll();
    closeButton.focus({ preventScroll: true });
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
    this.closeButton = null;
    this.trigger = null;

    root.remove();
    this.unlockScroll();

    if (restoreFocus && trigger && trigger.isConnected) {
      trigger.focus({ preventScroll: true });
    }
  }

  destroy() {
    this.close({ restoreFocus: false });
  }

  handleBackdropClick = (event) => {
    if (event.target.closest(".dvp-close")) {
      this.close();
      return;
    }

    if (event.target === this.root && this.closeOnBackdrop) {
      this.close();
    }
  };

  handleKeyDown = (event) => {
    if (!this.root) {
      return;
    }

    if (event.key === "Escape") {
      event.preventDefault();
      this.close();
      return;
    }

    if (event.key !== "Tab") {
      return;
    }

    const nodes = this.focusableElements();
    if (!nodes.length) {
      return;
    }

    const first = nodes[0];
    const last = nodes[nodes.length - 1];
    const active = document.activeElement;

    if (!this.root.contains(active)) {
      event.preventDefault();
      first.focus();
      return;
    }

    if (event.shiftKey && active === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && active === last) {
      event.preventDefault();
      first.focus();
    }
  };

  focusableElements() {
    if (!this.root) {
      return [];
    }

    return Array.from(
      this.root.querySelectorAll(
        'a[href], button:not([disabled]), iframe, [tabindex]:not([tabindex="-1"])'
      )
    );
  }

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
