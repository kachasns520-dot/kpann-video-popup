import { apiInitializer } from "discourse/lib/api";

import { findInterceptableAnchor, isPathExcluded } from "../lib/video-popup/guard";
import VideoPopup from "../lib/video-popup/popup";
import { buildEmbedUrl, parseVideoUrl } from "../lib/video-popup/url";

function listFrom(value) {
  if (!value) {
    return [];
  }

  if (Array.isArray(value)) {
    return value.map((item) => String(item).trim()).filter(Boolean);
  }

  return String(value)
    .split("|")
    .map((item) => item.trim())
    .filter(Boolean);
}

function clampInt(value, min, max, fallback) {
  const number = Number.parseInt(value, 10);
  if (!Number.isFinite(number)) {
    return fallback;
  }
  return Math.min(max, Math.max(min, number));
}

function slugFromBody() {
  const token = Array.from(document.body.classList).find((name) =>
    name.startsWith("category-")
  );
  return token ? token.slice("category-".length) : null;
}

let preloadedTopics = null;

function readPreloadedTopics() {
  if (preloadedTopics) {
    return preloadedTopics;
  }

  preloadedTopics = new Map();

  const node = document.getElementById("data-preloaded");
  if (!node) {
    return preloadedTopics;
  }

  try {
    const data = JSON.parse(node.textContent);
    Object.keys(data).forEach((key) => {
      if (!key.startsWith("topic_")) {
        return;
      }
      try {
        preloadedTopics.set(key.slice("topic_".length), JSON.parse(data[key]));
      } catch {
        // 单条预加载数据坏了就跳过，不影响其他帖子。
      }
    });
  } catch {
    // data-preloaded 不是合法 JSON 时直接放弃这条兜底路径。
  }

  return preloadedTopics;
}

function currentCategory(api) {
  const area = document.querySelector(".topic-area[data-topic-id]");
  const topicId = area ? area.dataset.topicId : null;

  if (topicId) {
    try {
      const store = api.container.lookup("service:store");
      const topic = store && store.peekRecord("topic", topicId);
      if (topic && topic.category_id !== null && topic.category_id !== undefined) {
        return {
          id: String(topic.category_id),
          slug: topic.category ? topic.category.slug : null,
        };
      }
    } catch {
      // store 取不到就走预加载数据。
    }

    const preloaded = readPreloadedTopics().get(String(topicId));
    if (
      preloaded &&
      preloaded.category_id !== null &&
      preloaded.category_id !== undefined
    ) {
      return {
        id: String(preloaded.category_id),
        slug: preloaded.category_slug || null,
      };
    }
  }

  return { id: null, slug: slugFromBody() };
}

function categoryAllowed(category, include, exclude) {
  const id = category.id ? String(category.id) : "";
  const slug = category.slug ? String(category.slug).toLowerCase() : "";

  const matches = (value) => {
    const entry = String(value).trim();
    if (!entry) {
      return false;
    }
    if (id && entry === id) {
      return true;
    }
    return Boolean(slug) && entry.toLowerCase() === slug;
  };

  if (exclude.length && exclude.some(matches)) {
    return false;
  }

  if (include.length && !include.some(matches)) {
    return false;
  }

  return true;
}

export default apiInitializer("1.0", (api) => {
  const translate = (key) => I18n.t(themePrefix(`video_popup.${key}`));

  const popup = new VideoPopup({
    translate,
    closeOnBackdrop: settings.popup_close_on_backdrop !== false,
    widthPercent: clampInt(settings.popup_width_percent, 30, 100, 80),
    maxWidth: clampInt(settings.popup_max_width, 320, 1920, 1100),
    allowPlatformJump: settings.popup_allow_platform_jump !== false,
  });

  const onClick = (event) => {
    const anchor = findInterceptableAnchor(event, window.location.pathname);
    if (!anchor) {
      return;
    }

    if (isPathExcluded(window.location.pathname, listFrom(settings.popup_excluded_paths))) {
      return;
    }

    const media = parseVideoUrl(anchor.href, window.location.origin);
    if (!media) {
      return;
    }

    if (media.provider === "youtube" && settings.popup_youtube_enabled === false) {
      return;
    }

    if (media.provider === "bilibili" && settings.popup_bilibili_enabled === false) {
      return;
    }

    const category = currentCategory(api);
    const allowed = categoryAllowed(
      category,
      listFrom(settings.popup_categories),
      listFrom(settings.popup_excluded_categories)
    );

    if (!allowed) {
      return;
    }

    const embedUrl = buildEmbedUrl(media, {
      autoplay: settings.popup_autoplay !== false,
    });

    if (!embedUrl) {
      return;
    }

    event.preventDefault();
    event.stopPropagation();

    popup.open({ ...media, embedUrl }, anchor);
  };

  document.addEventListener("click", onClick, true);

  api.onAppEvent("page:changed", () => popup.close({ restoreFocus: false }));
  window.addEventListener("popstate", () =>
    popup.close({ restoreFocus: false })
  );
});
