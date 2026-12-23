# Changelog

## 1.1.0 - 2026-12-23

### Changed

- 去掉顶部平台名、关闭按钮和底部“在原站打开”，弹窗只剩播放器。关闭用 ESC 或点背景。
- 去掉白色边框和阴影。
- 按视口高度限制尺寸，PC 端不再把画面切掉。
- YouTube Shorts 链接用 9:16 竖屏弹窗。

### Added

- 后台“允许跳转平台”开关。关闭后 iframe 加 sandbox，不能打开站外页面。

## 1.0.1 - 2026-12-23

### Fixed

- YouTube 在弹窗里报“错误 153（视频播放器配置错误）”。原因是 iframe 用了 `referrerpolicy="no-referrer"`，YouTube 要求带 referrer。改回 `strict-origin-when-cross-origin`，B 站也正常。

## 1.0.0 - 2026-12-23

### Fixed

- 分类判定改用 `.topic-area[data-topic-id]`。旧代码找 `article[data-topic-id]`，Discourse 2026.12 的 `<article>` 只有 `data-post-id`，导致填分类 ID 时全站不生效。
- 关闭弹窗时先把 iframe 设为 `about:blank`，再移除节点，声音和请求立即停止。
- 关闭后把焦点还给触发链接。
- 锁滚动时补偿滚动条宽度，打开和关闭不再横向跳动。
- 手机横屏不再把关闭按钮挤出视口，改用 `max-height` 加 `dvh`。
- 路径排除改成按路径段匹配，`/c/xianliao` 不会再误伤 `/c/xianliao2`。

### Added

- `aria-labelledby`、iframe `title`、焦点陷阱、关闭按钮 44×44、`:focus-visible` 轮廓。
- 中英文语言包 `locales/en.yml`、`locales/zh_CN.yml`，所有 UI 文案和设置说明走 `themePrefix`。
- URL 变体单测 29 条，覆盖 YouTube、B 站、时间戳、分 P、畸形 ID。
- SPA 路由切换和 `popstate` 时自动关闭弹窗。
- 严格的 ID、分 P、播放列表校验，拒绝畸形链接。

### Changed

- 从 425 行单文件拆成 URL 解析、点击守卫、弹窗状态机三块。
- 三个设置改名：`applicable_categories` → `popup_categories`，`excluded_categories` → `popup_excluded_categories`，`excluded_paths` → `popup_excluded_paths`。
- `popup_max_width` 上限从 2400 收到 1920。
- 颜色改用 Discourse 主题变量；视频区保留黑色作为内容底色。
- 弹窗不再调用 `stopImmediatePropagation`，避免挡掉站点自己的点击统计。

## 0.1.0 - 2026-10-04

- 初版：YouTube / 哔哩哔哩链接弹窗播放，设置项 9 个，后台粘贴安装。
