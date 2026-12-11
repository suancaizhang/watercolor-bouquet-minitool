import type { VaseId } from '../types/bouquet'

// Measured in the bundled 320 × 380 PNGs. Update these with replacement art.
export const VASE_MOUTHS: Record<VaseId, { cx: number; cy: number; rx: number; ry: number }> = {
  pinkRound: { cx: 160, cy: 57, rx: 38, ry: 10 },
  celadon: { cx: 158, cy: 54, rx: 62, ry: 13 },
  glassJar: { cx: 151, cy: 64, rx: 58, ry: 12 },
  blueBowl: { cx: 160, cy: 211, rx: 96, ry: 19 }
}

export const SCENE = { head: 184, headOverlap: 24, vaseWidth: 270, vaseHeight: 320, unit: 5 }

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
    front,
    clip: `polygon(${front.map(([x, y]) => `${(x * 100).toFixed(3)}% ${(y * 100).toFixed(3)}%`).join(',')})`
  }
}

/** A gently curved stem with a fine highlight, shared by DOM and poster. */
export function paintedStemSvg(height: number, seed: number) {
  const bend = seed % 2 ? 7 : -6
  return `<svg xmlns="http://www.w3.org/2000/svg" width="28" height="${height}" viewBox="0 0 28 ${height}"><defs><linearGradient id="stem"><stop stop-color="#526d43"/><stop offset=".5" stop-color="#a4b184"/><stop offset="1" stop-color="#71865c"/></linearGradient></defs><path d="M14 0 C${14 + bend} ${height * .34},${14 - bend} ${height * .68},14 ${height}" fill="none" stroke="url(#stem)" stroke-width="5" stroke-linecap="round"/><path d="M13 2 C${13 + bend} ${height * .34},${13 - bend} ${height * .68},13 ${height}" fill="none" stroke="#d5d9b2" stroke-width=".8" opacity=".6"/></svg>`
}
