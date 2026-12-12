import type { FlowerEntry, GreenId, VaseId } from '../types/bouquet'
import { GLASS_BOTTLES, foliageStemRoots } from './floristSvg'
import { flowerGeometry, greenGeometry, SCENE, stemBend } from './bouquetGeometry'

/** Exact endpoints and tangent of each painted stem, in the shared scene coordinates. */
export function flowerStemJoin(entry: FlowerEntry, count: number) {
  const slot = flowerGeometry(entry.flowerId, entry.slotIndex, count)
  const angle = slot.rotate * Math.PI / 180
  const dx = -stemBend(entry.slotIndex, slot.stemHeight) * .35
  const dy = slot.stemHeight * .32
  return { x: slot.x * SCENE.unit, y: slot.y * SCENE.unit,
    slope: (dx * Math.cos(angle) - dy * Math.sin(angle)) / (dx * Math.sin(angle) + dy * Math.cos(angle)),
    width: 5 * slot.scale }
}

export function submergedStemsSvg(id: VaseId, flowers: FlowerEntry[], greenId: GreenId = 'none') {
  const bottle = GLASS_BOTTLES[id]
  if (!bottle) return undefined
  const sx = SCENE.vaseWidth / 320, sy = SCENE.vaseHeight / 380
  const joins = flowers.map(entry => flowerStemJoin(entry, flowers.length))
  const green = greenGeometry(greenId)
  const angle = green.rotate * Math.PI / 180
  const c = Math.cos(angle), s = Math.sin(angle)
  for (const root of foliageStemRoots(greenId)) {
    const gx = green.left + root.x / root.sourceWidth * green.width
    const gy = green.top + root.y / root.sourceHeight * green.height
    const slope = root.slope * (green.width/root.sourceWidth) / (green.height/root.sourceHeight)
    joins.unshift({ x: gx*c-gy*s, y: gx*s+gy*c, slope: (slope*c-s)/(slope*s+c), width: root.width * green.width / root.sourceWidth })
  }
  if (!joins.length) return undefined
  const paths = joins.map((join, i) => {
    const x = bottle.cx + join.x / sx, y = bottle.cy + join.y / sy
    const slope = join.slope * sy / sx
    const endY = bottle.bottom - 9 - i % 3 * 7
    const endX = Math.max(bottle.cx - 32, Math.min(bottle.cx + 32, x + slope * (endY-y) * .5))
    // A tiny overlap hides raster seams; the initial tangent is continuous with the outside stem.
    return `<path d="M${x-slope*2} ${y-2}C${x+slope*30} ${y+30} ${endX-slope*18} ${endY-48} ${endX} ${endY}" fill="none" stroke="url(#immersed-stem)" stroke-width="${join.width/sx}" stroke-linecap="round"/>`
  }).join('')
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 380"><defs><clipPath id="stem-inside"><path d="${bottle.body}"/></clipPath><linearGradient id="immersed-stem" gradientUnits="userSpaceOnUse" x1="0" y1="${bottle.cy}" x2="0" y2="${bottle.bottom}"><stop stop-color="#71865c"/><stop offset="${(bottle.water-bottle.cy)/(bottle.bottom-bottle.cy)}" stop-color="#71865c" stop-opacity=".86"/><stop offset="1" stop-color="#839a78" stop-opacity=".68"/></linearGradient></defs><g clip-path="url(#stem-inside)">${paths}</g></svg>`
}
