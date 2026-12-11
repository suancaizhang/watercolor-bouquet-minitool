# 水彩虚拟花束定制 · 小红书小工具

Taro 3.6 + React 18 + TypeScript，编译为 H5 后打成小红书小工具离线 ZIP。

已提供 22 个花材选项、8 款花瓶和 8 种配叶（另有无配叶选项），由 15 款原创水彩 PNG 与新增植物 SVG 组成，支持手机单栏、桌面双栏、花束图片分享及 3:4 海报。当前为本机数据原型，尚不支持跨用户接力。最近的扩充见 [花店经典花材记录](docs/florist-expansion-2026-12-11.md)。

## 命令

```bash
npm install
npm run build:minitool   # 类型检查 + H5 构建 + 打包 release/watercolor-bouquet-minitool.zip
node scripts/serve-dist.js  # 本地预览 dist（浏览器结果不能代替容器验收）
npm run verify:ui           # 构建后：按钮 CSS 与 Canvas 海报回归检查
npm run verify:florist      # 全素材解码、瓶口几何与混搭海报检查
npm run preview:h5          # 浏览器试玩，模拟 SDK 不进入发布包
npm run verify:platform     # 模拟 SDK：存储、相册逐项结果、安全区回归
npm run audit:minitool      # 最终 dist：ES2017、资源、禁用 API、CSS 基线静态门禁
```

## 目录

```
config/index.js                 Taro H5 构建配置（单脚本、相对路径、Chrome 61）
scripts/package-minitool.js     把 dist 内容打成根目录含 index.html 的 ZIP
scripts/inspect-page.mjs        无头 Chrome + 模拟 window.xhs 的冒烟检查
src/index.html                  入口与 JS 加载前的静态首屏
src/pages/index/                单页状态机：creator / contributor / view
src/components/BouquetStage.tsx 花束舞台（z-index 10/20/30/40/50 分层）
src/components/slotCalculator.ts 12 个扇形插花槽位
src/components/CreatorControls.tsx 选花、花瓶、配叶、氛围、昵称、祝福
src/components/BlessingBubble.tsx 祝福气泡
src/components/posterGenerator.ts Canvas 2D 1080×1440 海报
src/assets/                    水彩 PNG；目录共 22 花 / 8 瓶 / 8 叶，搭配 SVG 素材
src/components/watercolorSvg.ts SVG 后备素材
src/config/bouquetAssets.ts     素材、氛围色、上限配置；imageUrl 可替换为包内图片
src/services/xhsPlatform.ts     window.xhs.miniTool 适配：Storage、share、postNote、相册、内容安全钩子
src/services/bouquetStore.ts    createBouquet / getBouquetById / addFlowerToBouquet
```

## 平台限制（依据 2026-12-11 获取的小工具在线文档）

本次使用指定的 `.codex/minitool-zip-builder/SKILL.md`（1.11.1）完成检查，详见 [规范校验与修复记录](docs/compliance/review-2026-12-11.md)。`package:minitool` 会先执行静态门禁，再生成 ZIP。模拟器、Android 和 iOS 真机仍待验证。

最近更新：[保存按钮修复与第二轮视觉打磨](docs/refinement-2026-12-11.md)。

- 页面不能联网：素材只能用包内文件或 data URI，不能用远程 HTTPS 图片；REST 数据源在小工具包内不可用。
- `share({ type: 'card' })` 不接受标题、封面或路径，分享卡片不会带 `bouquetId`。
- 容器 Storage 只存在本机，好友在自己手机上打开看不到发起人的花束。真正的多人接力需要平台提供跨用户数据通道。
- 平台没有公开的文本内容安全接口；`registerContentSafetyHook` 是预留注入点。
- 所有环境的数据层均调用容器 Storage；普通浏览器调试需要显式注入模拟 SDK，不回退到浏览器存储。
- 相册保存优先使用 `saveMediaToPhotosAlbum` 并检查逐项结果；旧客户端保留 `saveImageToPhotosAlbum`，由客户端处理授权。


## 最新交付（2026-12-11）

- 默认进入花束定制，选择区包含主花、配花、线条，以及花瓶、配叶、氛围；不再显示 Cake / Pets / 精选入口。
- 五款新增水彩花头、八款配叶布局、玻璃瓶内外枝条衔接、氛围圆点与花瓣、输入框对齐已更新。
- 完成页支持发小红书笔记（postNote，携带 3:4 海报与文案）、分享图片和保存相册；浏览器试玩仅模拟预览。
- [最新 ZIP](release/watercolor-bouquet-minitool.zip) · [包大小与 SHA256](release/packaging-summary.json) · [打包校验记录](docs/compliance/packaging-final-2026-12-11.md)。
- 本地构建、静态审计与模拟 SDK 检查已通过；创服模拟器和 Android/iOS 真机验收尚未完成。
