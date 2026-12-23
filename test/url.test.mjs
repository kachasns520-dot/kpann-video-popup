import assert from "node:assert/strict";
import { test } from "node:test";

import {
  buildEmbedUrl,
  parsePageNumber,
  parseStartTime,
  parseVideoUrl,
} from "../javascripts/discourse/lib/video-popup/url.js";
import { isPathExcluded } from "../javascripts/discourse/lib/video-popup/guard.js";

const YOUTUBE_ID = "Gg55fDV9TKc";
const BILIBILI_BV = "BV1xx411c7mD";

test("YouTube: youtu.be short link", () => {
  const media = parseVideoUrl(`https://youtu.be/${YOUTUBE_ID}`);
  assert.equal(media.provider, "youtube");
  assert.equal(media.id, YOUTUBE_ID);
  assert.equal(media.playlistId, null);
});

test("YouTube: watch?v= with t= in seconds", () => {
  const media = parseVideoUrl(
    `https://www.youtube.com/watch?v=${YOUTUBE_ID}&t=90`
  );
  assert.equal(media.id, YOUTUBE_ID);
  assert.equal(media.start, 90);
});

test("YouTube: t=1m30s", () => {
  const media = parseVideoUrl(`https://youtu.be/${YOUTUBE_ID}?t=1m30s`);
  assert.equal(media.start, 90);
});

test("YouTube: t=1h2m3s", () => {
  const media = parseVideoUrl(`https://youtu.be/${YOUTUBE_ID}?t=1h2m3s`);
  assert.equal(media.start, 3723);
});

test("YouTube: shorts, live, embed, v", () => {
  for (const path of ["shorts", "live", "embed", "v"]) {
    const media = parseVideoUrl(`https://www.youtube.com/${path}/${YOUTUBE_ID}`);
    assert.equal(media.id, YOUTUBE_ID, path);
  }
});

test("YouTube: music subdomain", () => {
  const media = parseVideoUrl(
    `https://music.youtube.com/watch?v=${YOUTUBE_ID}&feature=share`
  );
  assert.equal(media.id, YOUTUBE_ID);
});

test("YouTube: playlist only", () => {
  const media = parseVideoUrl(
    "https://www.youtube.com/playlist?list=PL1234567890abcdef"
  );
  assert.equal(media.id, null);
  assert.equal(media.playlistId, "PL1234567890abcdef");
});

test("YouTube: video plus playlist", () => {
  const media = parseVideoUrl(
    `https://www.youtube.com/watch?v=${YOUTUBE_ID}&list=PL1234567890abcdef`
  );
  assert.equal(media.id, YOUTUBE_ID);
  assert.equal(media.playlistId, "PL1234567890abcdef");
});

test("YouTube: shorts uses portrait orientation", () => {
  const media = parseVideoUrl(`https://www.youtube.com/shorts/${YOUTUBE_ID}`);
  assert.equal(media.orientation, "portrait");
});

test("YouTube: watch and short links default to landscape", () => {
  assert.equal(
    parseVideoUrl(`https://www.youtube.com/watch?v=${YOUTUBE_ID}`).orientation,
    "landscape"
  );
  assert.equal(
    parseVideoUrl(`https://youtu.be/${YOUTUBE_ID}`).orientation,
    "landscape"
  );
});

test("Bilibili: no portrait orientation", () => {
  const media = parseVideoUrl(`https://www.bilibili.com/video/${BILIBILI_BV}`);
  assert.equal(media.orientation, undefined);
});

test("YouTube: malformed ids are not intercepted", () => {
  for (const value of ["abc", "abcdef", "abcdefghijklmnop", "short!"]) {
    assert.equal(
      parseVideoUrl(`https://www.youtube.com/watch?v=${value}`),
      null,
      value
    );
  }
  assert.equal(parseVideoUrl("https://youtu.be/"), null);
});

test("YouTube: channel, search and user pages are not intercepted", () => {
  for (const url of [
    "https://www.youtube.com/@plave",
    "https://www.youtube.com/channel/UC123",
    "https://www.youtube.com/results?search_query=plave",
    "https://www.youtube.com/user/someone",
  ]) {
    assert.equal(parseVideoUrl(url), null, url);
  }
});

test("Bilibili: video page with p", () => {
  const media = parseVideoUrl(
    `https://www.bilibili.com/video/${BILIBILI_BV}/?p=2&spm_id_from=333`
  );
  assert.equal(media.provider, "bilibili");
  assert.equal(media.bvid, BILIBILI_BV);
  assert.equal(media.page, 2);
});

test("Bilibili: av id", () => {
  const media = parseVideoUrl("https://www.bilibili.com/video/av123456");
  assert.equal(media.aid, "123456");
  assert.equal(media.bvid, null);
});

test("Bilibili: player page with bvid and page", () => {
  const media = parseVideoUrl(
    `https://player.bilibili.com/player.html?bvid=${BILIBILI_BV}&page=3`
  );
  assert.equal(media.bvid, BILIBILI_BV);
  assert.equal(media.page, 3);
});

test("Bilibili: player page with aid", () => {
  const media = parseVideoUrl(
    "https://player.bilibili.com/player.html?aid=123456"
  );
  assert.equal(media.aid, "123456");
});

test("Bilibili: b23.tv opens directly", () => {
  assert.equal(parseVideoUrl("https://b23.tv/abc123"), null);
});

test("Bilibili: space and read pages are not intercepted", () => {
  assert.equal(parseVideoUrl("https://space.bilibili.com/123"), null);
  assert.equal(
    parseVideoUrl("https://www.bilibili.com/read/cv123456"),
    null
  );
});

test("Bilibili: lowercase bv prefix is normalized", () => {
  const media = parseVideoUrl("https://www.bilibili.com/video/bv1xx411c7mD");
  assert.equal(media.bvid, BILIBILI_BV);
});

test("Bilibili: malformed bv is not intercepted", () => {
  assert.equal(
    parseVideoUrl("https://www.bilibili.com/video/BV123"),
    null
  );
});

test("Bilibili: p=abc falls back to page 1", () => {
  const media = parseVideoUrl(
    `https://www.bilibili.com/video/${BILIBILI_BV}?p=abc`
  );
  assert.equal(media.page, null);
  assert.match(buildEmbedUrl(media), /[?&]page=1(&|$)/);
});

test("http links are upgraded to https in sourceUrl", () => {
  const media = parseVideoUrl(`http://youtu.be/${YOUTUBE_ID}`);
  assert.equal(media.sourceUrl, `https://youtu.be/${YOUTUBE_ID}`);
});

test("other hosts and protocols are ignored", () => {
  assert.equal(parseVideoUrl("https://vimeo.com/123"), null);
  assert.equal(parseVideoUrl("javascript:alert(1)"), null);
});

test("embed URL: youtube", () => {
  const media = parseVideoUrl(
    `https://www.youtube.com/watch?v=${YOUTUBE_ID}&t=1m30s`
  );
  const url = buildEmbedUrl(media, { autoplay: true });
  assert.match(url, /^https:\/\/www\.youtube-nocookie\.com\/embed\//);
  assert.match(url, new RegExp(YOUTUBE_ID));
  assert.match(url, /[?&]autoplay=1(&|$)/);
  assert.match(url, /[?&]start=90(&|$)/);
});

test("embed URL: youtube autoplay off", () => {
  const media = parseVideoUrl(`https://youtu.be/${YOUTUBE_ID}`);
  const url = buildEmbedUrl(media, { autoplay: false });
  assert.doesNotMatch(url, /autoplay=/);
});

test("embed URL: playlist only uses videoseries", () => {
  const media = parseVideoUrl(
    "https://www.youtube.com/playlist?list=PL1234567890abcdef"
  );
  const url = buildEmbedUrl(media);
  assert.match(url, /\/embed\/videoseries\?/);
  assert.match(url, /[?&]list=PL1234567890abcdef(&|$)/);
});

test("embed URL: bilibili page and autoplay", () => {
  const media = parseVideoUrl(
    `https://www.bilibili.com/video/${BILIBILI_BV}?p=2`
  );
  const url = buildEmbedUrl(media, { autoplay: false });
  assert.match(url, /^https:\/\/player\.bilibili\.com\/player\.html\?/);
  assert.match(url, /[?&]bvid=BV1xx411c7mD(&|$)/);
  assert.match(url, /[?&]page=2(&|$)/);
  assert.match(url, /[?&]autoplay=0(&|$)/);
});

test("embed URL: empty input", () => {
  assert.equal(buildEmbedUrl(null), null);
});

test("start time parser", () => {
  assert.equal(parseStartTime("90"), 90);
  assert.equal(parseStartTime("1m30s"), 90);
  assert.equal(parseStartTime("0"), 0);
  assert.equal(parseStartTime(""), null);
  assert.equal(parseStartTime("1m30"), null);
  assert.equal(parseStartTime("999999"), null);
});

test("page parser", () => {
  assert.equal(parsePageNumber("2"), 2);
  assert.equal(parsePageNumber("0"), null);
  assert.equal(parsePageNumber("abc"), null);
  assert.equal(parsePageNumber("1000"), null);
});

test("path exclusion uses a boundary", () => {
  assert.equal(isPathExcluded("/c/xianliao/t/1", ["/c/xianliao"]), true);
  assert.equal(isPathExcluded("/c/xianliao", ["/c/xianliao"]), true);
  assert.equal(isPathExcluded("/c/xianliao2", ["/c/xianliao"]), false);
  assert.equal(isPathExcluded("/t/1", []), false);
  assert.equal(isPathExcluded("/", ["/"]), true);
  assert.equal(isPathExcluded("/t/1", ["/"]), false);
});
