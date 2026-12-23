const YOUTUBE_HOSTS = new Set([
  "youtube.com",
  "www.youtube.com",
  "m.youtube.com",
  "music.youtube.com",
  "youtube-nocookie.com",
  "www.youtube-nocookie.com",
  "youtu.be",
]);

const BILIBILI_HOSTS = new Set([
  "bilibili.com",
  "www.bilibili.com",
  "m.bilibili.com",
  "player.bilibili.com",
  "b23.tv",
  "www.b23.tv",
]);

const YOUTUBE_ID_PATTERN = /^[A-Za-z0-9_-]{11}$/;
const BILIBILI_BV_PATTERN = /^BV[0-9A-Za-z]{10}$/;
const BILIBILI_AV_PATTERN = /^av([0-9]{1,10})$/i;
const PLAYLIST_ID_PATTERN = /^[A-Za-z0-9_-]{10,64}$/;

const MAX_START_SECONDS = 86400;
const MAX_PAGE = 999;

export function normalizeHost(hostname) {
  return String(hostname || "")
    .toLowerCase()
    .replace(/\.$/, "");
}

function toHttpsUrl(url) {
  if (url.protocol !== "http:") {
    return url.href;
  }
  const copy = new URL(url.href);
  copy.protocol = "https:";
  return copy.href;
}

export function parseStartTime(value) {
  if (value === null || value === undefined || value === "") {
    return null;
  }

  const raw = String(value).trim();

  if (/^[0-9]+$/.test(raw)) {
    const seconds = Number(raw);
    return seconds >= 0 && seconds <= MAX_START_SECONDS ? seconds : null;
  }

  const match = raw.match(/^(?:([0-9]+)h)?(?:([0-9]+)m)?(?:([0-9]+)s)?$/i);
  if (!match || (!match[1] && !match[2] && !match[3])) {
    return null;
  }

  const seconds =
    Number(match[1] || 0) * 3600 +
    Number(match[2] || 0) * 60 +
    Number(match[3] || 0);

  return seconds <= MAX_START_SECONDS ? seconds : null;
}

export function parsePageNumber(value) {
  if (value === null || value === undefined || value === "") {
    return null;
  }

  const raw = String(value).trim();
  if (!/^[0-9]{1,4}$/.test(raw)) {
    return null;
  }

  const page = Number(raw);
  return page >= 1 && page <= MAX_PAGE ? page : null;
}

function normalizeBv(value) {
  if (!value) {
    return null;
  }

  const raw = String(value).trim();
  if (!/^bv/i.test(raw)) {
    return null;
  }

  const candidate = `BV${raw.slice(2)}`;
  return BILIBILI_BV_PATTERN.test(candidate) ? candidate : null;
}

function normalizeAid(value) {
  if (!value) {
    return null;
  }

  const raw = String(value).trim();
  const match = raw.match(BILIBILI_AV_PATTERN);
  if (match) {
    return match[1];
  }

  return /^[0-9]{1,10}$/.test(raw) ? raw : null;
}

function parseYouTube(url) {
  const host = normalizeHost(url.hostname);
  const parts = url.pathname.split("/").filter(Boolean);
  let rawId = null;

  if (host === "youtu.be") {
    rawId = parts[0] || null;
  } else if (parts[0] === "watch") {
    rawId = url.searchParams.get("v");
  } else if (["shorts", "live", "embed", "v", "e"].includes(parts[0])) {
    rawId = parts[1] || null;
  }

  if (rawId && !YOUTUBE_ID_PATTERN.test(rawId)) {
    return null;
  }

  const rawList = url.searchParams.get("list");
  const playlistId =
    rawList && PLAYLIST_ID_PATTERN.test(rawList) ? rawList : null;

  if (!rawId && !playlistId) {
    return null;
  }

  const startParam =
    url.searchParams.get("t") || url.searchParams.get("start");

  return {
    provider: "youtube",
    id: rawId,
    playlistId,
    start: parseStartTime(startParam),
    orientation: parts[0] === "shorts" ? "portrait" : "landscape",
    sourceUrl: toHttpsUrl(url),
  };
}

function parseBilibili(url) {
  const host = normalizeHost(url.hostname);

  // b23.tv 的跳转结果在浏览器里读不到，拿不到真实 BV 就交给浏览器直接打开。
  if (host === "b23.tv" || host === "www.b23.tv") {
    return null;
  }

  const pageParam = url.searchParams.get("p") || url.searchParams.get("page");
  const page = parsePageNumber(pageParam);

  if (host === "player.bilibili.com") {
    const bvid = normalizeBv(url.searchParams.get("bvid"));
    const aid = normalizeAid(
      url.searchParams.get("aid") || url.searchParams.get("avid")
    );

    if (!bvid && !aid) {
      return null;
    }

    return {
      provider: "bilibili",
      bvid,
      aid,
      page,
      sourceUrl: toHttpsUrl(url),
    };
  }

  const parts = url.pathname.split("/").filter(Boolean);

  for (const part of parts) {
    const bvid = normalizeBv(part);
    if (bvid) {
      return {
        provider: "bilibili",
        bvid,
        aid: null,
        page,
        sourceUrl: toHttpsUrl(url),
      };
    }
  }

  for (const part of parts) {
    const aid = normalizeAid(part);
    if (aid) {
      return {
        provider: "bilibili",
        bvid: null,
        aid,
        page,
        sourceUrl: toHttpsUrl(url),
      };
    }
  }

  const queryBv = normalizeBv(url.searchParams.get("bvid"));
  if (queryBv) {
    return {
      provider: "bilibili",
      bvid: queryBv,
      aid: null,
      page,
      sourceUrl: toHttpsUrl(url),
    };
  }

  return null;
}

export function parseVideoUrl(href, baseUrl = "https://example.invalid") {
  let url;

  try {
    url = new URL(href, baseUrl);
  } catch {
    return null;
  }

  if (url.protocol !== "http:" && url.protocol !== "https:") {
    return null;
  }

  const host = normalizeHost(url.hostname);

  if (YOUTUBE_HOSTS.has(host)) {
    return parseYouTube(url);
  }

  if (BILIBILI_HOSTS.has(host)) {
    return parseBilibili(url);
  }

  return null;
}

export function buildEmbedUrl(media, { autoplay = true } = {}) {
  if (!media) {
    return null;
  }

  if (media.provider === "youtube") {
    const params = new URLSearchParams();

    if (autoplay) {
      params.set("autoplay", "1");
    }
    if (media.playlistId) {
      params.set("list", media.playlistId);
    }
    if (Number.isInteger(media.start)) {
      params.set("start", String(media.start));
    }

    params.set("rel", "0");
    params.set("playsinline", "1");
    params.set("modestbranding", "1");

    const path = media.id ? `embed/${media.id}` : "embed/videoseries";
    return `https://www.youtube-nocookie.com/${path}?${params.toString()}`;
  }

  if (media.provider === "bilibili") {
    const params = new URLSearchParams();

    if (media.bvid) {
      params.set("bvid", media.bvid);
    }
    if (media.aid) {
      params.set("aid", media.aid);
    }

    params.set("page", String(media.page || 1));
    params.set("autoplay", autoplay ? "1" : "0");
    params.set("danmaku", "0");
    params.set("high_quality", "1");
    params.set("as_wide", "1");

    return `https://player.bilibili.com/player.html?${params.toString()}`;
  }

  return null;
}
