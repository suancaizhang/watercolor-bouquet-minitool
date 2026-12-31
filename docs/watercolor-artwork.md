# 花间小笺 · 水彩画稿记录

2026 年 12 月 29 日。共使用内置 image_gen 生成七张原始画稿。图中单个花头、枝叶、纹理分别作为本项目的素材使用。花束组合、叶与花茎的连接位置、瓶口遮挡、玻璃内外枝茎、纸面边框和文字由代码绘制。未引入网络图片、远程字体或音乐。

项目内用于制作的图片位于 [src/assets](../src/assets/)。本机还将原始图集归档在 `generated-images/studio-20261229/`，该目录依照项目的忽略规则保留在本地。离线包只含运行时用到的素材，构建时对指定图层执行 WebP 编码，保留原始像素尺寸。生成时的要求与实际采用范围可能不同，以下分别记录。

## 1. 第一组配叶

取银叶菊、喷泉草、高山羊齿和栀子叶。初版黄莺和尤加利经对照后改用第七组。

原始文件为 `exec-a99df5ea-4268-4a67-81c9-8e098d846a83.png`。工作区原稿为 `generated-images/studio-20261229/leaf.png`。

[dustyMiller.png](../src/assets/botanical/dustyMiller.png) · [fountainGrass.png](../src/assets/botanical/fountainGrass.png) · [leatherleaf.png](../src/assets/botanical/leatherleaf.png) · [gardenia.png](../src/assets/botanical/gardenia.png)

<details>
<summary>查看完整生成提示词</summary>

```text
Create a professional transparent PNG texture atlas for an interactive floral arranging tool. Landscape 3:2 orientation. Strict invisible regular grid of 3 columns by 2 rows, six SEPARATE hand-painted botanical specimens, centered in their own square cells, nothing touching or spilling out, 8% transparent margins within each cell. Botanical watercolor naturalism, a skilled professional watercolorist painting from nature in pale sunlight. Elegant, lively, individual masterful brush strokes, luminous pigment pooling, subtle granulation, layered translucent washes, fine veins, variation across leaves, authentic green and muted blue-green foliage on fine khaki stems with botanical detail. Rich enough for both white and dark backgrounds. No harsh outlines, no clip-art styling. Each specimen is a broad, airy, wide open fan of foliage sprigs that go BEHIND bouquet flowers, with pleasantly irregular branch lengths, a few arching branches reaching sideways, some leaves low on the stem. Each specimen must converge precisely into ONE thin cut-stem base at the bottom center of its cell. No bottle, no bow, no ties, no flowers except the third plant’s own tiny yellow florets.
Top left: silver dusty miller, finely lobed large pale silvery sage matte leaves.
Top center: graceful fountain grass, curved long blades with a few golden fluffy feathery seedheads.
Top right: airy spray of solidago goldenrod with many minute clusters of warm yellow golden tiny blossoms, delicate olive stems and narrow lance leaves.
Bottom left: dark green leatherleaf fern with elegant triangular segmented fronds.
Bottom center: a few sprigs of rich evergreen gardenia foliage, glossy pointed oval dark jade leaves, pale veins. No white flowers.
Bottom right: wild blue-gray silver dollar eucalyptus, generous branches of round leaves in varied foreshortened orientations and young pinkish tips. 
Must be exactly six isolated illustrations in a 3 by 2 layout. True alpha transparency between leaves, between the six specimens, and around all edges. No paper/background, no shadows, no grid lines, no text, no decorative flecks.
```

</details>

## 2. 主花

默认花束由粉色牡丹、白雏菊和橘色洋牡丹组成。花头与枝茎分层，排列随花器和数量变化。

原始文件为 `exec-3fa1aa87-3b39-4b8f-9eea-2d1677c4a17b.png`。工作区原稿为 `generated-images/studio-20261229/bloom.png`。

[peony-studio.png](../src/assets/flowers/peony-studio.png) · [daisy-studio.png](../src/assets/flowers/daisy-studio.png) · [ranunculus-studio.png](../src/assets/flowers/ranunculus-studio.png) · [tulip-studio.png](../src/assets/flowers/tulip-studio.png) · [lily-studio.png](../src/assets/flowers/lily-studio.png) · [hydrangea-studio.png](../src/assets/flowers/hydrangea-studio.png)

<details>
<summary>查看完整生成提示词</summary>

```text
A single transparent PNG texture atlas for a beautiful interactive watercolor florist application. Horizontal 3:2 format. Precisely THREE columns by TWO rows of SEPARATE flower heads, each comfortably centered inside its own invisible square cell with generous 8 percent clear margin on all sides. All six subjects are just the isolated bloom, no stems, leaves, buds, shadows, labels, frames or decoration. Each bloom fully inside its cell, with air gaps, nothing cropped. Botanical watercolor, premium fine art, fresh naturalistic forms and accurate anatomy. Hand-painted transparent pigment on cold press paper with fresh clear colors, warm highlights from upper left, delicate varied edges, fine brush details and soft pigment granulation, abundant difference within each petal, curls and folds. Perfectly legible natural flowers as if floating against true transparency, no backdrop at all, no cutout white outline, and no white paper or black grid.
Top LEFT: big, lush, very ruffled layered blush pink peony in soft rose pink, its uneven outer petals crumpled, its cup angled slightly towards the upper left, tiny glimpse of saffron stamens.
Top MIDDLE: front view single white oxeye daisy, irregular alabaster petals with delicate pale cream and dove-grey shadows, anatomically detailed golden-yellow disk center, realistic hand-painted petal variation, luminous.
Top RIGHT: beautiful peach apricot orange ranunculus, closely overlapping paper thin fluted petals spiraling densely around a lime center, cup opening slightly to the upper right. Subtle peach shadows.
Bottom LEFT: a single pink tulip head, U-shaped and gently open, side view with a rounded base, delicate coral, creamy pink and rose vertical brush marks, no stem.
Bottom MIDDLE: a pale pink stargazer lily blossom tilted to the right, six elegant curving pink-white petals with dark pink speckles, elongated sienna anthers and filaments.
Bottom RIGHT: a single soft round blue hydrangea composed of many intricate four-petalled florets in slightly varying periwinkle, cornflower blue and light ice blue hues, with a few greenish centers. 
All six heads almost fill their own cells but do not touch edges, individually isolated with absolutely no stems, no foliage, no text, no shadow, and perfectly transparent background.
```

</details>

## 3. 枝上叶、丝带和落瓣

上排三种茎叶，下排为丝带和两组花瓣。花茎长度、花色和是否手绑决定出现哪些细节。

原始文件为 `exec-f898a620-5ac7-4c7b-8d5c-c273b77848bc.png`。工作区原稿为 `generated-images/studio-20261229/detail.png`。

[finishing.png](../src/assets/botanical/finishing.png)

<details>
<summary>查看完整生成提示词</summary>

```text
Create a separate transparent PNG texture atlas for a high end interactive watercolor florist. Landscape 3:2 image, STRICT 3 columns x 2 rows equal invisible grid, SIX different completely isolated illustrated watercolor ornaments, each centered inside its equal square cell with at least 12% transparent clear margin. Do not draw the grid or labels. Original full-color realistic delicate botanical watercolor painting on translucent alpha, authentic subtle granulation, wet brush marks with richly pigmented edges, naturalistic light from top left. Soft but precise watercolor with softly irregular contours, no vector shapes. Zero paper background, no cast shadow and no floating particles. Each of the following exactly once:
TOP ROW. LEFT CELL: A tiny curved botanical sprig with 3 sage green elliptical peony leaves, fine pale olive vein and medium green soft shadows, the cut end converges at bottom left of that square pointing diagonally to the top right. CENTER CELL: One single long elegant lance-shaped slightly wavy green flower leaf with a lightly curving central vein, muted olive, blade rises out from the bottom-left towards upper right. RIGHT CELL: A single short red-rose sprig of three dark muted green serrated rose leaves pointing diagonally up to the right, with slight bluish highlights, cut end positioned at lower left. Top three ornaments are leaves ONLY, no flowers!
BOTTOM ROW. LEFT CELL: one hand-tied fine, narrow, flowing dusty pink silk ribbon bow with TWO loose loops and two asymmetrically long trailing ends, soft silk, rose mauve shadows, linen edges, an elegant loose florist knot. No stems. CENTER CELL: a tiny still life vignette of exactly two small loose blush pink peony flower PETALS resting horizontally on a tabletop, one large ruffled the other slightly smaller, delicate, soft peach to pale pink transparent edges, oblique side view. RIGHT CELL: A single soft blush pink flower petal lying still sideways on the table with an upturned bent lip. Side view. 
Make all six detailed isolated sprites separated cleanly in 3x2, all intact, no ties on leaves, no other objects, no lettering, no border, 100% transparent alpha between all.
```

</details>

## 4. 纸张和窗边树影

在画布外作为纸张底纹，按六款纸色调整叠色。导出花卡使用单独绘制的纸纹、边线与角花。

原始文件为 `exec-eaf17c6e-d376-4b42-a3c9-282134f4ace8.png`。工作区原稿为 `generated-images/studio-20261229/paper.png`。

[paper.jpg](../src/assets/paper.jpg)

<details>
<summary>查看完整生成提示词</summary>

```text
Create one square full-bleed background texture for an elegant watercolor florist's stationery app. This texture is a quiet EMPTY area for overlaying the main illustration later. Flat scan from straight above. Luminous warm cream ivory cold press English watercolor paper with a delicate, realistic tactile grain. A very faint irregular wet-on-wet wash of pale shell pink and a hint of peach at the upper left edge and lower right corner, with a few tiny scattered real gold pigment specks. Subtle diffused sunlight and large soft blurry leafy shadows from a branch OUTSIDE THE FRAME at only the upper right and very edge of the lower left, like warm rays coming through a garden window. Suggest the light airy movement of small leaves in natural light. Shadows in muted dusty taupe, rather pale, translucent soft edges. Keep central 75% creamy light ivory and beautifully empty. Refined romantic, sparse, natural daylight. No actual plant, NO flowers or leaves, no visible objects, no vase, no text, no writing or lettering, no border or outlines, no table edge, no horizon. No mockup. The whole square IS the paper.
```

</details>

## 5. 四季花材

银莲花、大丽花、勿忘我和金鱼草。后两种保留完整枝条，按切口测量接茎。

原始文件为 `exec-6f4c00a7-2495-4100-970f-b06f0921c795.png`。工作区原稿为 `generated-images/studio-20261229/season.png`。

[anemone.png](../src/assets/flowers/anemone.png) · [dahlia.png](../src/assets/flowers/dahlia.png) · [forgetMeNot.png](../src/assets/flowers/forgetMeNot.png) · [snapdragon.png](../src/assets/flowers/snapdragon.png)

<details>
<summary>查看完整生成提示词</summary>

```text
A single square, completely transparent PNG texture sheet of FOUR separate delicate fine art watercolor flower specimens, arranged in a strict 2 columns x 2 rows grid with no visible dividing lines. For a professional botanical flower-arranging application. Each occupies its own invisible equal square quadrant, with clear gaps of at least 8% to every edge, no part crossing over. Clinical precision and lyrical grace of a talented botanical watercolorist, brilliant pure but sophisticated colors, soft shadows and warm sunlight from top left, transparent overlapping washes, granulating pigments on cold press paper, very fine edges and authentic botanical detail. All FOUR shapes completely isolated on true alpha transparency, no ground, no shadow, no lettering or backdrop.
TOP LEFT QUADRANT: one ivory-white Anemone coronaria flower head alone, viewed nearly from the front with large gently cupped white silky petals with faintest cool lavender shadows, a very characteristic round velvety midnight inky black center surrounded by a crown of fine dark individual stamens. No stem, no leaf, no buds. Near circular head fills the square.
TOP RIGHT QUADRANT: one romantic lush burgundy wine-red dahlia flower head in three-quarter view. Mulberry and raspberry pink edges and deep plum shadows inside. Many individual sculpted curving petals rolling into tapered points. No stems, no leaves, single head fills the square.
BOTTOM LEFT QUADRANT: an airy branching delicate spray of tiny sky-blue forget-me-not flowers with white rings and tiny golden centers. Natural asymmetrical clusters of many varied five petal blossoms and buds with a few small soft green leaves, airy negative spaces. Must have ONE continuous slender green graceful supporting stem ending at the very bottom center of this quadrant. Spread 65% of the quadrant's width and 88% height.
BOTTOM RIGHT QUADRANT: one tall elegant pink peach snapdragon stalk, many painterly open coral and cream pink two-lipped flowers rising in an upright line, small buds near its top and a few slender green leaves at bottom. Not a bunch. A single slightly curved green supporting stem reaching to the very bottom center of this quadrant. Spread 48% of quadrant width and 88% height.
Upper HALF are two HEADS ONLY with NO stems. Lower HALF are two full cut flower SPRIGS with their own green stems. Center each in own quadrant. Transparent negative space all around. No gradient backdrop or white rim, no extraneous objects.
```

</details>

## 6. 重花的侧面与含苞姿态

牡丹三种姿态、倾斜的白雏菊、洋牡丹侧面与玫瑰花苞。仅在同种花材重复时切换。

原始文件为 `exec-85758b14-106a-4e2f-b13c-5928d8a05e9b.png`。工作区原稿为 `generated-images/studio-20261229/poses.png`。

[poses.png](../src/assets/flowers/poses.png)

<details>
<summary>查看完整生成提示词</summary>

```text
Create a transparent PNG texture atlas for a professional fine-art flower arranger, LANDSCAPE 3:2 canvas. STRICT THREE EQUAL COLUMNS x TWO EQUAL ROWS of distinct, completely separate flower heads in six invisible SQUARE CELLS with 12 percent transparent padding on each of four sides inside EVERY cell. Do not draw outlines around cells, no text. Completely transparent outside and between the flowers. Each organic bloom entirely within its square. These are DIFFERENT POSITIONS and BLOOM STAGES of a classic romantic pink Chinese herbaceous peony and of familiar garden flowers. Luminous delicate botanical watercolor on cold press paper with transparent layered glazes, rich pigment pooling between the petals, tiny highlights, softly dry irregular brush edges, delicate granulation and graceful folds. Natural diffused light falling consistently from upper left. White highlights are opaque paint. Real anatomy, premium botanical watercolor, carefully cut out with alpha, no background, no cast shadows. No colored fringe. NO LONG STEM OR LEAVES. Exactly 6 heads:
Top left, side profile of a BLUSH PINK PEONY only half open, pointing toward the UPPER LEFT, satin rose-pink shadows and pale pink highlights on many tissue-thin ruffled petals. A tiny bit of its unfurling mossy green calyx at the rounded lower edge, no stalk.
Top middle, a DIFFERENT big mature pale shell pink PEONY fully open, large asymmetric flower facing up and right at a low angle, loose ruffled semi-double petals, and a cluster of beautiful bright saffron stamens clearly visible inside. 
Top right, deep rose pink PEONY large round BUD just beginning to open, many folds of pink visible with three curled dark sage pointed sepals hugging the underside. No stalk. 
Bottom left, an angled SIDE VIEW of an oxeye daisy with irregular gracefully-drooping pearly white petals around a very bright golden yellow domed centre, face is tilted to upper right, foreshortened as seen slightly from above, no stalk.
Bottom middle, an apricot orange RANUNCULUS head in a round cupped side profile, tightly curled and layered pale salmon and apricot petals, looking slightly upwards, no stem.
Bottom right: a single deep-crimson velvety red rose BUD about to open, graceful tall wine-red curled petals, with tiny green sepals along its base, no stalk.
No flowers besides the six. Each bloom has to keep clear space around every side, centered in its equal square. All naturalistic, unflattened, dimensional and beautifully painted with varied petal forms. No flower touching the edge, no frame, no leaves, no ground, true transparent alpha.
```

</details>

## 7. 尤加利和黄莺定稿

左右各一枝，分为两张 887 × 887 的透明图。重新定位茎端，依据主花、矮钵和高瓶渲染结果调整展开角度。

原始文件为 `exec-85e8bcb1-cfd6-47d4-83a3-00f559353bf3.png`。工作区原稿为 `generated-images/studio-20261229/foliage.png`。

[silverDollar.png](../src/assets/botanical/silverDollar.png) · [solidago.png](../src/assets/botanical/solidago.png)

<details>
<summary>查看完整生成提示词</summary>

```text
A professional, realistic botanical watercolor atlas, a WIDE landscape 2:1 image, TWO full individual sprigs of greenery SIDE BY SIDE, isolated on actual TRANSPARENT PNG alpha. The left half has ONE cut sprig of silver dollar eucalyptus. The right half has ONE cut spray of yellow solidago goldenrod. Both botanically accurate, hand-painted individual leaves from life, warm slanting natural light from upper left, a skilled contemporary botanical watercolorist's command of brushwork, natural translucent layers, granulation, fine pigment edges, very clear intricate detail. No white matte, no colors outside the subjects. Each specimen fits in its own half with an 8 percent empty margin around every edge of its own half. True negative space throughout the branching canopy. Each of the two sprigs has exactly ONE base cut at the lower center of its own half. Each shape spreads wide like an irregular airy fan, tapering to the bottom centre of its own cell with subbranches reaching far out sideways. At least as wide as high. Absolutely no touching or crossing between specimens. WIDE layout, exactly two equal areas with no drawn lines or labels.
LEFT: One graceful long sprig of silver dollar eucalyptus with a few delicately branching slender muted khaki twig stems, blue-green, silvery sage and celadon round coin-shaped leaves, a few young emerging leaves in dusty copper. Leaves are round with many oblique oval foreshortened views. Interesting asymmetry, some low twigs reach left and one slim twig rises higher on right. Restrained distinctive leaves the size of small coins. Several outer leaves reach horizontally out to the left and right. Luminous fine pale veins and leaf rims, varied washes with rich stippled pigment and a few soft blooms.
RIGHT: one slender branching goldenrod (Solidago) cut flower with upright center and broadly spreading arched flanking sprays. Closely observed delicate little clusters of yellow gold tiny florets painted with crisp bright yellow tips and ochre shadows. Many groups of discrete, small inflorescences, NOT yellow blobs, highly detailed, olive green stems, some distinct long, curved thin leaves in fresh green. Pale amber glints, flower buds in green gold, a graceful upward curve.
No vessel, no labels, no typography, no ties, no other plants or objects, no backdrop, no cast shadows, no off-white paper. Precisely two independent whole intact isolated watercolors resting in separate halves of a 2:1 transparent texture sheet.
```

</details>

## 沿用的项目素材

玻璃罐、粉色圆瓶、青瓷筒瓶、蓝色矮钵、蕨类、迷迭香、向日葵、红玫瑰及其余原有花材均来自已有项目。四款透明玻璃花器的前后轮廓和水面见 [glassArt.ts](../src/components/glassArt.ts)，瓶中枝茎见 [glassStems.ts](../src/components/glassStems.ts)。视觉预览与导出使用同一个[花束绘制模块](../src/components/bouquetScene.ts)。
