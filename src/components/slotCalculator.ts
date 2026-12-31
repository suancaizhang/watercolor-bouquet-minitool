import type { FlowerEntry, FlowerSlot, VaseId } from '../types/bouquet'

// Reach is measured upward from the lip. The first three cuts are the
// original arrangement. Further flowers occupy its gaps, keeping their
// neighbours on the same side of the bouquet as it grows.
type Target = [number, number, number]
const core: Target[] = [[-149, 279, 1.1], [-17, 400, .96], [145, 325, 1.05]]
const full: Target[] = [
  ...core, [29, 217, .96], [-248, 182, .72], [240, 231, .86],
  [-153, 433, .8], [126, 465, .74], [-86, 154, .75],
  [242, 380, .69], [-268, 324, .63], [139, 133, .66]
]
// Tall sprays describe three loose, unequal arcs with open paper between them.
const spires: Target[] = [
  [-163, 298, .86], [-39, 437, .96], [156, 351, .86],
  [-224, 224, .72], [75, 307, .75], [-81, 248, .68],
  [252, 299, .61], [9, 395, .81], [-207, 380, .69],
  [187, 224, .57], [-10, 185, .54], [-113, 336, .6]
]
// A later wispy stem can rise behind the existing flowers without pushing
// a focal bloom out of the crown. Positions correspond to the same slots.
const fill: Target[] = [
  ...core, [89, 432, .86], [-245, 230, .83], [245, 271, .86],
  [-138, 425, .91], [183, 406, .76], [-84, 244, .77],
  [282, 355, .71], [-269, 361, .78], [139, 202, .68]
]
const one: Target[] = [[-15, 330, 1.14]]
const two: Target[] = [[-93, 286, 1.08], [86, 360, 1]]

export function placement(index: number, count: number, vessel: VaseId = 'pinkRound', shape: 'main' | 'fill' | 'line' = 'main'): FlowerSlot {
  const targets = count === 1 ? one : count === 2 ? two : shape === 'line' ? spires : shape === 'fill' ? fill : full
  let [x, reach, scale] = targets[index] || full[index] || full[0]
  const fullness = Math.max(0, Math.min(1, (count - 3) / 6))
  if (index < 3) {
    scale *= 1 - fullness * (shape === 'line' ? .22 : .14)
    reach += [29, 33, 2][index] * fullness
    x += [0, -19, 1][index] * fullness
  }
  // Low and spreading for a bowl; narrower and rising for a bud vase.
  if (vessel === 'blueBowl') {
    x *= 1.12
    reach = reach * .71 + 5
    if (index === 1) x += 32
  } else if (vessel === 'tallSlender') {
    x *= .88
    reach *= 1.09
  } else if (vessel === 'none') {
    x *= .91
    reach *= .93
  } else if (vessel === 'glassFlared') {
    x *= 1.08
    reach *= .95
  } else if (vessel === 'glassJar') {
    x = x * .98 + 9
    reach *= .94
  } else if (vessel === 'glassWaist') {
    x += index === 1 ? -22 : -6
    reach += index === 0 ? 19 : 0
  }
  const spread = vessel === 'blueBowl' ? .15 : vessel === 'glassFlared' ? .112 : .047
  const origin = x * spread + [-2, 1, 3, -3, 2, 0][index % 6]
  const rise = reach + 3
  return {
    x: origin / 5, y: .6, scale,
    rotate: Math.atan2(x - origin, rise) * 180 / Math.PI,
    stemLength: Math.hypot(x - origin, rise) / scale / 5
  }
}

export const BOUQUET_SLOTS: FlowerSlot[] = full.map((_, index) => placement(index, full.length))

export function nextFreeSlot(flowers: Pick<FlowerEntry, 'slotIndex'>[]) {
  const used = new Set(flowers.map(item => item.slotIndex))
  return BOUQUET_SLOTS.findIndex((_, index) => !used.has(index))
}

export function slotFor(index: number, count = 3) {
  return placement(index, count)
}

