# 水彩虚拟花束定制 · 小红书小工具

Taro 3.6 + React 18 + TypeScript，编译为 H5 后打成小红书小工具离线 ZIP。

已内置 15 款原创水彩 PNG 素材，支持手机单栏、桌面双栏、花束图片分享及 3:4 海报。当前为本机数据原型，尚不支持跨用户接力。最近的改动与验证范围见 [UI / UX 打磨记录](docs/ui-polish-2026-12-11.md)。

## 命令

```bash
npm install
npm run build:minitool   # 类型检查 + H5 构建 + 打包 release/watercolor-bouquet-minitool.zip
node scripts/serve-dist.js  # 本地预览 dist（浏览器结果不能代替容器验收）
npm run verify:ui           # 构建后：按钮 CSS 与 Canvas 海报回归检查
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
src/assets/                    8 花 / 4 瓶 / 3 叶的原创水彩 PNG
src/components/watercolorSvg.ts SVG 后备素材
src/config/bouquetAssets.ts     素材、氛围色、上限配置；imageUrl 可替换为包内图片
src/services/xhsPlatform.ts     window.xhs.miniTool 适配：Storage、share、相册、内容安全钩子
src/services/bouquetStore.ts    createBouquet / getBouquetById / addFlowerToBouquet
```

## 平台限制（依据 2026-12-10 小工具在线文档）

最近更新：[保存按钮修复与第二轮视觉打磨](docs/refinement-2026-12-11.md)。

- 页面不能联网：素材只能用包内文件或 data URI，不能用远程 HTTPS 图片；REST 数据源在小工具包内不可用。
- `share({ type: 'card' })` 不接受标题、封面或路径，分享卡片不会带 `bouquetId`。
- 容器 Storage 只存在本机，好友在自己手机上打开看不到发起人的花束。真正的多人接力需要平台提供跨用户数据通道。
- 平台没有公开的文本内容安全接口；`registerContentSafetyHook` 是预留注入点。
