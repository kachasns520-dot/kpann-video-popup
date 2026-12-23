# Video Popup Player 视频弹窗播放

Discourse 主题组件。把帖子正文里的 YouTube 和哔哩哔哩链接改成站内弹窗播放，不跳转站外，也不在正文里展开。

## 功能

- 支持 YouTube：`youtu.be`、`watch?v=`、`shorts`、`live`、`embed`、`v`、`e`、`list`、`t` / `start`
- 支持哔哩哔哩：`BV`、`av`、`player.bilibili.com`、`p` / `page`
- 只拦帖子正文（`.cooked`）里的链接。onebox 卡片、懒加载播放器、编辑器、聊天、后台一律不碰
- `Ctrl` / `Cmd` / `Shift` / `Alt` 加点击、中键、右键全部放行
- 两种关闭方式：ESC、点背景。没有关闭按钮，弹窗只有播放器
- 关闭时先清空 iframe，再移除节点；焦点还给触发链接
- 手机竖屏和横屏都按视口高度缩放，不切画面，适配 `safe-area-inset`
- YouTube Shorts 用 9:16 竖屏
- 深色 / 浅色跟随主题色板
- 组件文案支持中英文

## 安装

后台 → 自定义 → 主题和组件 → 安装 → 从 Git 仓库安装：

```
https://github.com/kachasns520-dot/kpann-video-popup
```

安装后挂到 Foundation 和 Horizon，确认启用。

## 从 0.1.0 升级

旧版是后台粘贴安装，设置存在旧主题记录上。新版从 Git 安装后是一条新的主题记录，需要手工迁移：

- `applicable_categories` → `popup_categories`（正式站当前值是 `5`）
- 其余设置保持默认

装好并验证通过后，再停用旧主题 364。旧主题先留着做备份。

## 设置

| 设置 | 默认值 | 说明 |
|---|---|---|
| `popup_youtube_enabled` | `true` | 是否接管 YouTube 链接 |
| `popup_bilibili_enabled` | `true` | 是否接管哔哩哔哩链接 |
| `popup_autoplay` | `true` | 打开后自动播放（浏览器仍可能拦截） |
| `popup_width_percent` | `80` | 弹窗宽度占视口百分比，30 到 100 |
| `popup_max_width` | `1100` | 最大宽度（像素），320 到 1920 |
| `popup_close_on_backdrop` | `true` | 点背景是否关闭 |
| `popup_allow_platform_jump` | `true` | 是否允许播放器里的平台标识跳转站外。关闭后用 sandbox 拦住 |
| `popup_categories` | 空 | 只在列出的分类生效。填分类 ID 或 slug，`|` 分隔，留空等于全部 |
| `popup_excluded_categories` | 空 | 这些分类不生效，黑名单优先于白名单 |
| `popup_excluded_paths` | 空 | 这些路径前缀不生效，`|` 分隔 |

分类和路径都支持 ID 和 slug 混填。子分类按它自己的 ID / slug 匹配，不会自动继承父分类。

## 支持的链接

| 链接形态 | 结果 |
|---|---|
| `https://youtu.be/<11位ID>` | 弹窗 |
| `https://www.youtube.com/watch?v=<11位ID>` | 弹窗 |
| `https://youtube.com/shorts/<11位ID>` | 弹窗 |
| `https://www.youtube.com/live/<11位ID>` | 弹窗 |
| `https://www.youtube.com/embed/<11位ID>` | 弹窗 |
| `https://www.youtube.com/playlist?list=<ID>` | 弹窗（`videoseries`） |
| `https://www.bilibili.com/video/BV<10位>` | 弹窗 |
| `https://www.bilibili.com/video/av<数字>` | 弹窗 |
| `https://player.bilibili.com/player.html?bvid=...` | 弹窗 |
| `https://b23.tv/...` | 不拦，直接打开 |
| 频道页、搜索页、用户空间、畸形 ID | 不拦，直接打开 |

## b23.tv 为什么直接跳

`b23.tv` 的真实 BV 号在跨域跳转结果里，前端读不到。硬猜会弹黑框，所以组件对它不做任何处理，交给浏览器正常打开。

## CSP

正式站目前的 CSP 没有 `default-src`，也没有 `frame-src`，弹窗可以正常嵌入。如果以后加了 CSP，需要放行：

```
frame-src https://www.youtube-nocookie.com https://player.bilibili.com;
```

没有 `frame-src` 时会回退到 `default-src`，两者都要检查。

## 安全说明

- 只接受 `http` / `https`，输出一律走 `https`
- host 精确白名单，不用通配
- YouTube ID 固定 11 位，BV 固定 `BV` + 10 位，`av` 只允许数字，`page` 限制 1 到 999
- iframe 地址只用干净的 ID 重新拼，不把原始 URL 塞进 `src`
- `referrerpolicy="strict-origin-when-cross-origin"`。YouTube 在 `no-referrer` 下会报错误 153（播放器配置错误），B 站两种都能加载，所以取 YouTube 能用的这个值。
- 外链统一 `rel="noopener noreferrer"`
- 没有加 `sandbox`：加了会影响全屏和 B 站播放器；这里用「host 白名单 + ID 重建」兜底

## 开发

```bash
npm test
npm run lint
```

没有 Discourse 环境时也能跑单测：`url.js` 和 `guard.js` 不依赖 DOM。

## 已知限制

- 焦点在 iframe 里时，父页面收不到 ESC，这是浏览器跨域限制；点背景也能关
- 自动播放受浏览器策略限制，第一次可能要点一下播放器
- 视频作者禁止嵌入时，播放器里会显示平台的提示，组件不做额外处理
- 没有关闭按钮，手机上点弹窗外的边缘关闭

## 版本

1.0.0，见 [CHANGELOG.md](CHANGELOG.md)。
