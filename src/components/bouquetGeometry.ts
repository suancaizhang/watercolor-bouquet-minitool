import type { FlowerEntry, FlowerId, GreenId, VaseId } from '../types/bouquet'
import { FLOWER_OPTIONS } from '../config/bouquetAssets'
import { foliageAnchors } from './floristSvg'
import { placement } from './slotCalculator'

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

// Branches keep their painted cut point at the origin. The airy, broad sprays
// spread further sideways than the upright conifer and fern.
export function greenGeometry(id: GreenId, vessel: VaseId = 'pinkRound') {
  const item = foliageAnchors[id === 'none' ? 'eucalyptus' : id]
  const { x, y, w, h } = item
  const layouts: Record<GreenId, [number, number, number]> = {
    none: [0, 0, 0], dustyMiller: [580, 436, -7], fountainGrass: [637, 455, 5],
    solidago: [615, 444, -5], leatherleaf: [594, 445, 3], gardenia: [559, 422, -9],
    eucalyptus: [615, 492, 9], fern: [512, 512 * 460 / 480, 4], rosemary: [528, 528 * 460 / 480, -4]
  }
  const [baseWidth, baseHeight, rotate] = layouts[id]
  const width = baseWidth * (vessel === 'blueBowl' ? 1.09 : vessel === 'tallSlender' ? .86 : vessel === 'none' ? .93 : 1)
  const height = baseHeight * (vessel === 'blueBowl' ? .72 : vessel === 'none' ? .9 : 1)
  const pivotX = x * width / w, pivotY = y * height / h
  return { width, height, left: -pivotX, top: -pivotY, pivotX, pivotY, rotate }
}

const diameters: Partial<Record<FlowerId, number>> = {
  peony: 219, ranunculus: 211, lily: 231, hydrangea: 233, tulip: 164,
  daisy: 196, sunflower: 214, rose: 190,
  anemone: 193, dahlia: 222,
  rosePink: 227, roseChampagne: 227, carnationPink: 212, carnationChampagne: 213, carnationRed: 205
}

// Side views, half-open blooms and buds in a compact alternate-pose atlas.
// The first occurrence retains the flower from the catalogue.
const poses: Partial<Record<FlowerId, number[]>> = {
  peony: [-1, 1, 0, -1, 2, 1, 0, 2, 1, -1, 1, 0],
  rose: [-1, 5, -1, -1, 5], daisy: [-1, 3, -1, 3, 3], ranunculus: [-1, 4, 4, -1]
}

export function flowerGeometry(id: FlowerId, index: number, count: number, position = index,
  vessel: VaseId = 'pinkRound', shape: 'main' | 'line' | 'fill' = 'main', repeat = 0) {
  const slot = placement(position, count, vessel, shape)
  const option = FLOWER_OPTIONS.find(item => item.id === id)
  const form = option?.form
  const stemRoot = option?.stemRoot
  const line = form === 'line'
  const length = slot.stemLength * SCENE.unit
  const rotate = stemRoot ? slot.rotate * (line && shape !== 'line' ? .85 : .97) : slot.rotate
  const layer = line ? 0 : form === 'airy' ? 1 : stemRoot ? 2 : 3
  const choices = poses[id]
  const pose = choices ? choices[repeat % choices.length] : -1
  let height = diameters[id] || 202
  if (pose >= 0) height *= [.94, 1.01, .76, .94, .95, .8][pose]
  if (stemRoot) height = Math.min(line ? 576 : 470, length * (line ? 1.29 : 1.12))
  const width = stemRoot ? height * 416 / 624 : height
  const offsetX = stemRoot ? width / 2 - stemRoot[0] * height / 624 : 0
  const overlap = stemRoot ? height * (1 - stemRoot[1] / 624) : height * (id === 'tulip' || pose === 5 ? .21 : .37)
  const rise = vessel === 'blueBowl' ? .7 : 1
  const stemHeight = stemRoot ? Math.max(36, length + (line ? 156 : 110) * rise - height + overlap)
    : Math.max(42, length - height / 2 + overlap)
  const mirror = repeat > 0 && (rotate > 0 ? pose !== 3 : repeat % 2 === 0)
  return { ...slot, rotate, width, height, offsetX, overlap, stemHeight, layer,
    joint: option?.joint, rootY: stemRoot?.[1], pose, mirror, repeat }
}

export function arrangedFlowers(flowers: FlowerEntry[], vessel: VaseId = 'pinkRound') {
  const count = flowers.length
  const form = (entry: FlowerEntry) => FLOWER_OPTIONS.find(item => item.id === entry.flowerId)?.form
  // Only the creator's first flowers compete for the high seat. Later
  // contributions never reorder earlier blooms, even when a spire is added.
  const first = flowers.slice(0, 3).filter(f => f.createdAt === flowers[0].createdAt)
  const positions = first.map((_, i) => i)
  const high = positions.slice().sort((a, b) => {
    const reach = (i: number) => {
      const s = placement(i, count, vessel)
      return s.stemLength * s.scale * Math.cos(s.rotate * Math.PI / 180)
    }
    return reach(b) - reach(a)
  })
  const assigned = new Map<FlowerEntry, number>()
  for (const kind of ['line', 'airy', 'spray']) {
    for (const entry of first) {
      if (form(entry) !== kind) continue
      const pos = high.shift()!
      positions.splice(positions.indexOf(pos), 1)
      assigned.set(entry, pos)
    }
  }
  const allLines = flowers.every(f => form(f) === 'line')
  const seen = new Map<FlowerId, number>()
  return flowers.map((entry, i) => {
    const pos = assigned.get(entry) ?? (i >= first.length ? i : positions.shift()!)
    const shape = allLines ? 'line' : i >= 3 && form(entry) ? 'fill' : 'main'
    const repeat = seen.get(entry.flowerId) || 0
    seen.set(entry.flowerId, repeat + 1)
    return { entry, slot: flowerGeometry(entry.flowerId, entry.slotIndex, count, pos, vessel, shape, repeat) }
  }).sort((a, b) => a.slot.layer - b.slot.layer || b.slot.stemLength * b.slot.scale - a.slot.stemLength * a.slot.scale)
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

export const stemBend = (seed: number, height: number) =>
  [24, -28, 20, -18, 27, -22][seed % 6] * Math.min(1, height / 270)
