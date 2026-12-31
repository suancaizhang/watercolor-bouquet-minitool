# 水彩虚拟花束定制 · 小红书小工具

Taro 3.6 + React 18 + TypeScript，编译为 H5 后打成小红书小工具离线 ZIP。

已提供 26 个花材选项（15 主花 / 8 配花 / 3 线条）、8 款花器、8 种配叶与无配叶选项、6 种纸色氛围；支持手机单栏、桌面双栏、花束图片分享、3:4 花卡与小红书笔记。当前为本机数据原型，尚不支持跨用户接力。2026-12-29 的画稿更新见 [水彩画稿记录](docs/watercolor-artwork.md)，此前的扩充见 [花店经典花材记录](docs/florist-expansion-2026-12-11.md)。

## 命令

```bash
npm install
npm run build:minitool   # 类型检查 + H5 构建 + 打包 release/watercolor-bouquet-minitool.zip
node scripts/serve-dist.js  # 本地预览 dist（浏览器结果不能代替容器验收）
npm run verify:ui           # 构建后：按钮 CSS 与 Canvas 海报回归检查
npm run verify:florist      # 全素材解码、瓶口几何与混搭海报检查
npm run preview:h5          # 浏览器试玩，模拟 SDK 不进入发布包
npm run verify:platform     # 模拟 SDK：存储、相册逐项结果、安全区回归
npm run verify:mobile       # React/jsdom：容器安全区、撤销、选花与花册恢复
npm run verify:browser      # Playwright：14 种视口、离线试玩与原生 PNG 字节
npm run test:e2e            # 无头 Chrome 冒烟：署名 → 制作 → 保存 → 重新做一束
npm run audit:minitool      # 最终 dist：ES2017、资源、禁用 API、CSS 基线静态门禁
npm run verify:package      # 从 ZIP 回读：清单、CRC、SHA-256 与 dist 逐字节比对
npm run render:listing      # 用花束绘制引擎重新渲染 release/listing 的 cover-v4 / icon-v4
```

## 目录

```
config/index.js                 Taro H5 构建配置（单脚本、相对路径、Chrome 61）
scripts/package-minitool.js     把 dist 内容打成根目录含 index.html 的 ZIP
scripts/inspect-page.mjs        无头 Chrome + 模拟 window.xhs 的冒烟检查
src/index.html                  入口与 JS 加载前的静态首屏
src/pages/index/                单页状态机：creator / contributor / view
src/components/BouquetStage.tsx 花束舞台（z-index 10/20/30/40/50 分层）
src/components/bouquetScene.ts  预览与花卡共用的花束绘制引擎
src/components/glassArt.ts      透明玻璃花器的前后轮廓与水面
src/components/glassStems.ts    瓶内折射茎干与瓶口接点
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


## 最新交付（2026-12-31）

- 水彩画稿整体更新：以 7 张原始画稿拆分素材，配叶、主花、姿态图集、纸张与落瓣装饰全部重绘；花材 26 种、花器 8 款、配叶 8 种（另有「无配叶」）、纸色 6 种。
- 预览与 3:4 花卡共用同一绘制引擎：花头姿态、前后层次、瓶口遮挡、玻璃内外茎干连续，以及 Art Nouveau 纸面边框与夜色纸纹。
- 上架素材 `release/listing/cover-v4.png`（1080×1440）与 `icon-v4.png`（1080×1080）由 `scripts/render-listing.cjs` 从应用同一引擎直接渲染，标题「花间小笺」与产品一致；旧 AI 生成封面/图标保留未覆盖，详见 [listing 说明](release/listing/README.md)。
- [最新 ZIP](release/watercolor-bouquet-minitool.zip) · [包大小与 SHA256](release/packaging-summary.json)：44 个文件、2,065,606 字节，SHA-256 `155cae3f9ca084869fb50b758912aa2ab1ca782fc9b25adbc21900a565297ac4`，回读与 `dist` 逐字节一致。
- 已通过：`typecheck`、`build:h5`、`verify:ui`、`verify:florist`（42 项素材解码、16,224 次瓶口几何、29 张混搭海报）、`verify:platform`（30 项）、`verify:mobile`、`verify:browser`（14 种视口、5 张原生 PNG、0 警告 0 错误）、`test:e2e`（8 步）、`audit:minitool`（44 文件）。记录见 [2026-12-31 验收](docs/polish-2026-12-31.md)。
- 创服模拟器、Android/iOS 真机验收与平台上传仍未执行；浏览器与模拟 SDK 结果不能替代真机验收。
