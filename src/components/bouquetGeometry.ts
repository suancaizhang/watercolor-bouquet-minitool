import type { FlowerId, GreenId, VaseId } from '../types/bouquet'
import { FLOWER_OPTIONS } from '../config/bouquetAssets'
import { slotFor } from './slotCalculator'

// Measured in the bundled 320 × 380 PNGs. Update these with replacement art.
export const VASE_MOUTHS: Record<VaseId, { cx: number; cy: number; rx: number; ry: number }> = {
  none: { cx: 160, cy: 57, rx: 96, ry: 10 },
  pinkRound: { cx: 160, cy: 57, rx: 38, ry: 10 },
  celadon: { cx: 158, cy: 54, rx: 62, ry: 13 },
  glassJar: { cx: 151, cy: 64, rx: 58, ry: 12 },
  blueBowl: { cx: 160, cy: 211, rx: 96, ry: 19 },
  glassCylinder: { cx: 160, cy: 54, rx: 73, ry: 13 },
  glassWaist: { cx: 160, cy: 64, rx: 67, ry: 13 },
  glassFlared: { cx: 160, cy: 74, rx: 112, ry: 19 },
  tallSlender: { cx: 160, cy: 33, rx: 41, ry: 10 }
}

export const SCENE = { head: 184, headOverlap: 24, vaseWidth: 270, vaseHeight: 320, unit: 5 }

export function greenGeometry(id: GreenId) {
  // Native 480×460 images: measured stem roots, not the canvas center.
  // Keep the native aspect ratio so H5 aspectFit and Canvas use identical bounds.
  if (id === 'fern' || id === 'rosemary' || id === 'eucalyptus') {
    const width = id === 'fern' ? 550 : id === 'eucalyptus' ? 570 : 560
    const height = width * 460 / 480
    const pivotX = (id === 'fern' ? 230 : id === 'eucalyptus' ? 249 : 244) / 480 * width
    const pivotY = (id === 'fern' ? 416 : id === 'eucalyptus' ? 422 : 417) / 460 * height
    return { width, height, left: -pivotX, top: -pivotY, pivotX, pivotY, rotate: id === 'fern' ? 3 : id === 'eucalyptus' ? -9 : -3 }
  }
  const layouts: Record<GreenId, [number, number, number, number]> = {
    none: [520, 520, 26, 0],
    dustyMiller: [540, 540, 27, -3], fountainGrass: [590, 590, 29.5, 3],
    solidago: [570, 570, 28.5, -3], leatherleaf: [540, 540, 27, 3],
    gardenia: [540, 540, 27, -4], eucalyptus: [600, 530, 65, -9],
    fern: [610, 490, 62, 8], rosemary: [610, 505, 63, -8]
  }
  const [width, height, belowMouth, rotate] = layouts[id]
  return { width, height, left: -width / 2, top: belowMouth - height, pivotX: width / 2, pivotY: height - belowMouth, rotate }

}

/** Shared by stage and poster: a sprig is one choice, regardless of blossom count. */
export function flowerGeometry(id: FlowerId, index: number, count: number) {
  const slot = slotFor(index, count)
  const option = FLOWER_OPTIONS.find(item => item.id === id)
  const form = option?.form
  const stemRoot = option?.stemRoot
  const [defaultWidth, height] = form === 'line' ? [145, 270] : form === 'airy' ? [226, 238] : form === 'spray' ? [215, 258] : form === 'single' ? [210, 252] : [184, 184]
  const imageScale = height / 624
  const width = stemRoot ? 416 * imageScale : defaultWidth
  const offsetX = stemRoot ? width / 2 - stemRoot[0] * imageScale : 0
  const overlap = stemRoot ? height - stemRoot[1] * imageScale : form ? 12 : SCENE.headOverlap
  const stemHeight = Math.max(80, slot.stemLength * SCENE.unit - (height - SCENE.head) + (form === 'line' ? 20 : form ? -35 : 0))
  return { ...slot, width, height, offsetX, overlap, stemHeight }
}

export function vaseGeometry(id: VaseId) {
  const mouth = VASE_MOUTHS[id]
  const width = SCENE.vaseWidth
  const height = SCENE.vaseHeight
  const front: [number, number][] = [[0, mouth.cy / 380]]
  for (let i = 0; i <= 24; i++) {
    const angle = Math.PI - i * Math.PI / 24
    front.push([(mouth.cx + Math.cos(angle) * mouth.rx) / 320, (mouth.cy + Math.sin(angle) * mouth.ry) / 380])
  }
  front.push([1, mouth.cy / 380], [1, 1], [0, 1])
  return {
    width, height,
    left: -mouth.cx / 320 * width,
    top: -mouth.cy / 380 * height,
    neckRadius: mouth.rx / 320 * width,
    shadow: {
      x: (160 - mouth.cx) / 320 * width,
      y: (({ none: 340, pinkRound: 342, celadon: 338, glassJar: 337, blueBowl: 332, glassCylinder: 337, glassWaist: 342, glassFlared: 331, tallSlender: 339 } as Record<VaseId, number>)[id] - mouth.cy) / 380 * height,
      width: id === 'tallSlender' ? 140 : id === 'glassFlared' ? 150 : 220,
      height: 36
    },
    front,
    clip: `polygon(${front.map(([x, y]) => `${(x * 100).toFixed(3)}% ${(y * 100).toFixed(3)}%`).join(',')})`
  }
}

export const stemBend = (seed: number) => [24, -28, 20, -18, 27, -22][seed % 6]

/** A gently curved stem with a fine highlight, shared by DOM and poster. */
export function paintedStemSvg(height: number, seed: number) {
  const bend = stemBend(seed)
  return `<svg xmlns="http://www.w3.org/2000/svg" width="72" height="${height}" viewBox="0 0 72 ${height}"><defs><linearGradient id="stem"><stop stop-color="#526d43"/><stop offset=".5" stop-color="#a4b184"/><stop offset="1" stop-color="#71865c"/></linearGradient></defs><path d="M36 0 C${36 + bend} ${height * .34},${36 + bend * .35} ${height * .68},36 ${height}" fill="none" stroke="url(#stem)" stroke-width="5" stroke-linecap="round"/><path d="M35 2 C${35 + bend} ${height * .34},${35 + bend * .35} ${height * .68},35 ${height}" fill="none" stroke="#d5d9b2" stroke-width=".8" opacity=".6"/></svg>`
}
