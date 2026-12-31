# 小红书小工具上架素材

## 当前推荐：v4（2026-12-31）

由应用自己的花束绘制引擎直接渲染，与产品内的画面、品牌名和纸面风格一致，不含外部生成图。

| 文件 | 尺寸 | 字节数 | SHA-256 |
|---|---|---|---|
| cover-v4.png | 1080 × 1440 | 2201241 | `0DA1B0ABBE1DEAC46DDBAC9503838357A0C54B98C848545D83E98F8A90144C55` |
| icon-v4.png | 1080 × 1080 | 1652902 | `82F13C3D6A62C64C1EE3951B161F7B30590956A4FC1101B7701671BB7C9504C9` |

重新生成：`npm run render:listing`（脚本 `scripts/render-listing.cjs`）。封面标题为「花间小笺」，副题为「把心意，慢慢插成花」；图标为无文字方版花束。二者均为不透明 PNG，仍在平台大小限制内。

## 历史版本（保留未覆盖）

`cover.png` / `icon.png` 为 2026-12-11 的 AI 生成稿，`cover-v3.png` / `icon-v3.png` 为 2026-12-12 的 AI 生成稿，标题仍是旧品牌名「水彩花束小屋」，与当前应用名称不一致，**不建议再用于上架**。旧文件原样保留以便对照。

生成日期：2026-12-11。使用内置 image_gen 工具生成，未上传平台。

| 文件 | 尺寸 | 比例 | 字节数 |
|---|---|---|---|
| icon.png | 1254 × 1254 | 1:1 | 2334704 |
| cover.png | 1086 × 1448 | 3:4 | 2350568 |

均为不透明背景 PNG。图标小于 5 MB，封面小于 10 MB。目视检查花束完整、标题与副标题正确，背景与当前产品水彩风格一致。

## 图标提示词

Create a NEW square 1:1 app icon for the Chinese watercolor bouquet mini tool. The supplied image is STYLE AND SUBJECT REFERENCE ONLY, not an editing target: retain its watercolor botanical character, blush pink ceramic bulb vase, white daisy with golden center, blush peony, apricot ranunculus, sage eucalyptus. Recompose into an excellent small-size app icon: compact generous flower heads, short natural curved stems flowing into a clearly visible pink round vase, balanced asymmetric arrangement, fewer leaves with a clean readable silhouette. Large centered bouquet occupying about 78% of canvas width and 82% height, with safe margins for round corner app icon clipping. Cream to very pale pink opaque background with subtle watercolor paper texture and only 2 soft pastel circles. Delicate painterly pigment and translucent petals, soft grounding shadow. NO TEXT, no letters, no border, no UI, no icon grid, no rounded corners baked into image. One complete full-bleed square artwork.

## 封面提示词

Use case: ads-marketing. Create a polished portrait 3:4 cover image for a Chinese watercolor bouquet mini tool, ideally 1536x2048. Input image is STYLE REFERENCE ONLY. Match its delicate watercolor pigment, blush pink bulb ceramic vase, white daisy with golden center, pink peony, apricot ranunculus and sage eucalyptus. Recompose for a vertical editorial cover with airy asymmetric curved stems and generous botanical shapes. Opaque warm cream/blush watercolor paper background, subtle translucent pastel geometric circles and a few tiny curved pink falling petals. Top 22% contains beautifully legible dark dusty-rose Chinese title, exact text: 水彩花束小屋. Under it a smaller highly readable subtitle, exact text: 把心意，慢慢插成花. Large bouquet occupies middle and lower area with complete vase and soft grounding shadow, safe margins on every side. Refined warm illustration, charming and modern, excellent visual hierarchy and natural spacious leaves. Only the two specified lines of Chinese text. No UI controls, no fake platform logos, no watermarks, no frame, no extra words.

