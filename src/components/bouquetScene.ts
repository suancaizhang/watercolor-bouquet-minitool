import bloomPoses from '../assets/flowers/poses.png'
import finishArt from '../assets/botanical/finishing.png'
import { FLOWER_OPTIONS, GREEN_OPTIONS, VASE_OPTIONS } from '../config/bouquetAssets'
import type { Bouquet, FlowerId } from '../types/bouquet'
import { arrangedFlowers, greenGeometry, SCENE, stemBend, vaseGeometry } from './bouquetGeometry'
import { flowerStemJoin, foliageJoins, submergedStemsSvg } from './glassStems'
import { glassBackSvg, glassFrontSvg } from './glassArt'
import { svgDataUri } from './watercolorSvg'

type Ctx = CanvasRenderingContext2D
type Arrangement = ReturnType<typeof arrangedFlowers>
type Branch = Arrangement[number]
export type StillLife = Pick<Bouquet, 'flowers' | 'greenId' | 'vaseId' | 'moodId'>
type Frame = { x: number; y: number; width: number; height: number }
const rad = Math.PI / 180

// Keep a small working set. Dynamic glass paths are short-lived, while the
// decoded flower images are shared between the studio, gallery and export.
const images = new Map<string, Promise<HTMLImageElement>>()
function load(src?: string) {
  if (!src) return Promise.resolve(null)
  const cached = images.get(src)
  if (cached) {
    images.delete(src)
    images.set(src, cached)
    return cached
  }
  const pending = new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image()
    const cleanup = () => { clearTimeout(timer); image.onload = null; image.onerror = null }
    const timer = setTimeout(() => { cleanup(); reject(new Error('花材加载超时，请重试')) }, 10000)
    image.onload = () => { cleanup(); resolve(image) }
    image.onerror = () => { cleanup(); reject(new Error('花材加载失败，请重试')) }
    image.src = src
  })
  if (images.size >= 18) images.delete(images.keys().next().value!)
  images.set(src, pending)
  pending.catch(() => { if (images.get(src) === pending) images.delete(src) })
  return pending
}

// Suppress the translucent rectangular wash between atlas cells when
// compositing the little leaves and ribbon on dark paper. Cache once.
let detailsLayer: HTMLCanvasElement | undefined
function finishingLayer(art: HTMLImageElement) {
  if (detailsLayer) return detailsLayer
  const canvas = document.createElement('canvas')
  canvas.width = 768
  canvas.height = 512
  const ctx = canvas.getContext('2d')
  if (!ctx) return art
  ctx.drawImage(art, 0, 0)
  ctx.globalCompositeOperation = 'destination-in'
  for (let i = 0; i < 3; i++) ctx.drawImage(art, 0, 0)
  detailsLayer = canvas
  return canvas
}

// Fade only the last few painted millimetres of a cut sprig. The new stalk
// continues the centreline underneath, hiding the otherwise exposed cut.
const joined = new WeakMap<HTMLImageElement, HTMLCanvasElement>()
function blendTip(image: HTMLImageElement, root: number) {
  const cached = joined.get(image)
  if (cached) return cached
  const canvas = document.createElement('canvas')
  canvas.width = 416
  canvas.height = 624
  const ctx = canvas.getContext('2d')
  if (!ctx) return image
  ctx.drawImage(image, 0, 0)
  ctx.globalCompositeOperation = 'destination-in'
  const fade = ctx.createLinearGradient(0, root - 8, 0, root + 4)
  fade.addColorStop(0, 'rgba(0,0,0,1)')
  fade.addColorStop(1, 'rgba(0,0,0,0)')
  ctx.fillStyle = fade
  ctx.fillRect(0, 0, 416, 624)
  joined.set(image, canvas)
  return canvas
}

function svgArt(svg?: string) {
  return svg ? svgDataUri(svg.replace('<svg ', '<svg width="640" height="760" ')) : undefined
}

function ellipse(ctx: Ctx, x: number, y: number, rx: number, ry: number, color: string, angle = 0) {
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(angle)
  ctx.scale(rx, ry)
  const shade = ctx.createRadialGradient(0, 0, 0, 0, 0, 1)
  shade.addColorStop(0, color)
  shade.addColorStop(1, 'rgba(86,55,50,0)')
  ctx.fillStyle = shade
  ctx.fillRect(-1, -1, 2, 2)
  ctx.restore()
}

function ground(ctx: Ctx, design: StillLife, y: number, width: number) {
  const night = design.moodId === 'night'
  const shade = night ? 'rgba(9,14,30,.60)' : 'rgba(107,73,60,.17)'
  // Light high on the left, a low contact shadow and a soft cast to the right.
  ellipse(ctx, 57, y - 8, width * .86, 26, shade, -.064)
  ellipse(ctx, 8, y - 3, width * .58, 14, night ? shade : 'rgba(97,63,61,.22)')
  ellipse(ctx, 1, y - 4, width * .39, 8, night ? shade : 'rgba(99,57,36,.25)')
}

function fallenPetals(ctx: Ctx, details: CanvasImageSource, y: number, design: StillLife) {
  const colors = design.flowers.map(entry => entry.flowerId).join(' ')
  // Only scatter pink petals when the arrangement contains a matching flower.
  if (!/peony|Pink|tulip|lily|Candy/.test(colors)) return
  const dark = design.moodId === 'night'
  const variant = colors.indexOf('peony') < 0
  const low = design.vaseId === 'blueBowl'
  const left = (low ? -124 : -144) + (variant ? 18 : 0)
  const right = low ? 105 : 140
  ellipse(ctx, left + 5, y + 6, 41, 5, dark ? 'rgba(5,14,24,.82)' : 'rgba(113,62,49,.29)', -.06)
  ctx.save()
  ctx.globalAlpha = dark ? .86 : .97
  ctx.translate(left, y - 1)
  ctx.rotate(-.08)
  ctx.drawImage(details, variant ? 512 : 256, 256, 256, 256, -42, -24, 84, 45)
  ctx.restore()
  if (variant && !colors.includes('Pink')) return
  ellipse(ctx, right + 4, y + 1, 31, 4, dark ? 'rgba(5,14,24,.82)' : 'rgba(113,62,49,.27)')
  ctx.save()
  ctx.translate(right, y - 5)
  ctx.rotate(.08)
  ctx.drawImage(details, variant ? 256 : 512, 256, 256, 256, -30, -19, 60, 36)
  ctx.restore()
}

function paintLeaf(ctx: Ctx, details: CanvasImageSource, x: number, y: number, side: number, seed: number, id: FlowerId) {
  const rose = /^rose/.test(id), blade = id === 'tulip'
  const cell = rose ? 2 : blade || seed % 3 === 1 ? 1 : 0
  const w = blade ? 172 : (cell === 1 ? 109 : 94) + (seed % 4) * 7
  const root = [[73, 473], [41, 473], [101, 479]][cell]
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(side, 1)
  ctx.rotate((blade ? -.32 : -.16) + .145 * (seed % 5))
  ctx.drawImage(details, cell * 256, 0, 256, 256, -root[0] / 512 * w, -root[1] / 512 * w, w, w)
  ctx.restore()
}

function stem(ctx: Ctx, branch: Branch, details: CanvasImageSource) {
  const { entry, slot } = branch
  const { stemHeight: height } = slot
  const seed = entry.slotIndex
  const bend = stemBend(seed, height)
  // Let the bloom nod outward, then return softly toward the mouth. Keep
  // the first tangent identical to glassStems' submerged continuation.
  const lateral = Math.sin(slot.rotate * rad)
  const [slope, width, color] = slot.joint || [0, 5, '#485d3c']
  const tip = slope * (slot.mirror ? -1 : 1)
  const extension = slot.joint ? 9 * slot.height / 624 : 0
  const upper = slot.layer === 3
    ? (lateral * 82 + bend * .46) * Math.min(1, (height - 42) / 170)
    : tip * Math.min(height * .34, 45)
  const broad = entry.flowerId === 'sunflower' || entry.flowerId === 'hydrangea'
  const baseWidth = broad ? 6.6 : 5.1
  const topWidth = slot.joint ? Math.max(width * slot.height / 624, 2.1) : baseWidth * .91
  const line = (x: number, color: string | CanvasGradient, width: number) => {
    const w = width / 2, top = topWidth * w / baseWidth
    const start = x - extension * tip
    ctx.beginPath()
    ctx.moveTo(start - top, -height - extension)
    ctx.bezierCurveTo(x + upper - top, -height * .66, x + bend * .35 - w, -height * .32, x - w, 0)
    ctx.lineTo(x + w, 0)
    ctx.bezierCurveTo(x + bend * .35 + w, -height * .32, x + upper + top, -height * .66, start + top, -height - extension)
    ctx.closePath()
    ctx.fillStyle = color
    ctx.fill()
  }
  const pigment = ctx.createLinearGradient(0, -height, 0, 0)
  pigment.addColorStop(0, color)
  pigment.addColorStop(.26, ['#73884c', '#819057', '#6f8248'][seed % 3])
  pigment.addColorStop(.56, '#8b9855')
  pigment.addColorStop(.91, '#627348')
  pigment.addColorStop(1, '#4b5634')
  ctx.globalAlpha = .95
  line(0, pigment, baseWidth)
  ctx.globalAlpha = slot.joint ? .48 : .92
  line(-.8, 'rgba(208,209,142,.49)', broad ? 3.4 : 2.3)
  line(-1.6, 'rgba(247,243,183,.54)', .8)
  line(1.45, 'rgba(69,88,46,.43)', 1.25)
  ctx.globalAlpha = 1
  if (slot.layer === 3 && height > 122) {
    const phase = (seed + entry.flowerId.charCodeAt(0) + entry.flowerId.length) % 5
    const t = .25 + phase * .033
    const anchor = (u: number) => ({
      x: 3 * u * (1 - u) * ((1 - u) * bend * .35 + u * upper),
      y: -height * u * (u * u + 3 * (1 - u) * (.32 * (1 - u) + .66 * u))
    })
    const lower = anchor(t)
    const side = slot.rotate < 0 ? -1 : 1
    paintLeaf(ctx, details, lower.x, lower.y, side, phase, entry.flowerId)
    if (height > 218 && entry.flowerId !== 'daisy' && (phase !== 3 || entry.flowerId === 'tulip')) {
      const higher = anchor(t + .21)
      paintLeaf(ctx, details, higher.x, higher.y, -side, phase + 2, entry.flowerId)
    }
  }
}

// A hand-tied alternative to the eight vessels. Leave the cut stems visible.
function tie(ctx: Ctx, branches: Arrangement, green: boolean, details: CanvasImageSource) {
  const ends = branches.map(({ slot }) => slot.x * SCENE.unit)
  if (green) ends.push(0)
  ends.forEach((x, i) => {
    const dx = -x * 2.7 + 7 * ((i % 3) - 1), h = 107 + i * 23 % 56
    for (const [offset, color] of [[0, '#687a4a'], [-1, '#a4ac6d']] as const) {
      ctx.strokeStyle = color
      ctx.lineWidth = offset ? 2 : 5
      ctx.beginPath()
      ctx.moveTo(x + offset, 0)
      ctx.quadraticCurveTo(offset, 19, dx + offset, h)
      ctx.stroke()
    }
  })
  ctx.save()
  ctx.translate(0, 9)
  ctx.rotate(-.14)
  ctx.drawImage(details, 0, 256, 256, 256, -94, -52, 188, 188)
  ctx.restore()
}

// Compute the visible envelope in artwork space, independent of Taro rem sizing,
// screen aspect, and the extra transparent padding in plant sprites.
function composition(design: StillLife, branches: Arrangement, frame: Frame) {
  const green = greenGeometry(design.greenId, design.vaseId)
  const vase = vaseGeometry(design.vaseId)
  let top = -160, radius = 212
  const bottom = design.vaseId === 'none' ? 173 : vase.shadow.y + 33
  function include(x: number, y: number, angle: number, extra: number) {
    const s = Math.sin(angle * rad), c = Math.cos(angle * rad)
    radius = Math.max(radius, Math.abs(x * c - y * s) + extra)
    top = Math.min(top, x * s + y * c - extra)
  }
  if (design.greenId !== 'none') {
    for (const [x, y] of [[0, .18], [.15, .025], [.85, .025], [1, .18], [.5, 0]]) {
      include(green.left + x * green.width, green.top + y * green.height, green.rotate, 3)
    }
  }
  const heads = branches.map(({ slot, entry }) => {
    const { scale, stemHeight, overlap, width, height, rotate, offsetX } = slot
    const dx = slot.x * SCENE.unit
    const dy = slot.y * SCENE.unit
    const headY = -stemHeight - height + overlap
    const localY = headY + height * (slot.layer === 3 ? .5 : .27)
    const size = width * scale
    const s = Math.sin(rotate * rad), c = Math.cos(rotate * rad)
    const center = slot.mirror ? -offsetX : offsetX
    const x = dx + (center * c - localY * s) * scale
    const y = dy + (center * s + localY * c) * scale
    if (slot.layer === 3) {
      top = Math.min(top, y - size * .52)
      radius = Math.max(radius, Math.abs(x) + size * .52)
    } else {
      for (const [u, v] of [[-.15, 0], [.15, 0], [-.5, .14], [.5, .14], [-.5, .59], [.5, .59]]) {
        include((center + width * u) * scale, (headY + height * v) * scale, rotate, Math.abs(dx) + 3)
      }
    }
    return { id: entry.id, x, y, size }
  })
  const zoom = Math.min(frame.width / (radius * 2), frame.height / (bottom - top))
  const cx = frame.x + frame.width * .5
  const cy = frame.y + frame.height * .5 - (bottom + top) / 2 * zoom
  return {
    vase, green, zoom, cx, cy,
    hits: heads.map(head => ({ id: head.id, x: cx + head.x * zoom, y: cy + head.y * zoom, size: head.size * zoom }))
  }
}

export async function paintBouquet(ctx: Ctx, design: StillLife, frame: Frame) {
  const { vaseId, greenId, flowers } = design
  const branches = arrangedFlowers(flowers, vaseId)
  const { vase, green, zoom, cx, cy, hits } = composition(design, branches, frame)
  const glass = glassBackSvg(vaseId)
  const [back, front, water, leaves, ornaments, poses, art] = await Promise.all([
    load(svgArt(glass) || VASE_OPTIONS.find(item => item.id === vaseId)?.imageUrl),
    load(svgArt(glassFrontSvg(vaseId))),
    load(svgArt(submergedStemsSvg(vaseId, flowers, greenId, branches))),
    load(GREEN_OPTIONS.find(item => item.id === greenId)?.imageUrl),
    load(finishArt),
    load(branches.some(b => b.slot.pose >= 0) ? bloomPoses : undefined),
    Promise.all(branches.map(({ entry }) => load(FLOWER_OPTIONS.find(item => item.id === entry.flowerId)?.imageUrl)))
  ])
  ctx.save()
  const details = ornaments && finishingLayer(ornaments)
  ctx.imageSmoothingEnabled = true
  ctx.imageSmoothingQuality = 'high'
  ctx.translate(cx, cy)
  ctx.scale(zoom, zoom)
  const drawVase = (artwork: HTMLImageElement | null) => {
    if (artwork) ctx.drawImage(artwork, vase.left, vase.top, vase.width, vase.height)
  }
  if (back) {
    ground(ctx, design, vase.shadow.y, vase.shadow.width)
    drawVase(back)
    if (details) fallenPetals(ctx, details, vase.shadow.y, design)
  }
  if (leaves) {
    ctx.save()
    ctx.rotate(green.rotate * rad)
    ctx.drawImage(leaves, green.left, green.top, green.width, green.height)
    ctx.restore()
  }
  const orient = (branch: Branch) => {
    const { slot } = branch
    ctx.save()
    ctx.translate(slot.x * SCENE.unit, slot.y * SCENE.unit)
    ctx.rotate(slot.rotate * rad)
    ctx.scale(slot.scale, slot.scale)
  }
  branches.forEach(branch => {
    orient(branch)
    stem(ctx, branch, details!)
    ctx.restore()
  })
  branches.forEach((branch, i) => {
    const image = art[i]
    if (!image) return
    const { offsetX, stemHeight, width, height, overlap, layer } = branch.slot
    orient(branch)
    if (layer === 3) {
      // Small, broad shadow under each corolla, never on the glass.
      ellipse(ctx, 6, -stemHeight - height * .5 + overlap + 13, width * .44, height * .45, 'rgba(78,39,19,.16)')
    }
    const { mirror, repeat, pose, rootY } = branch.slot
    if (mirror) ctx.scale(-1, 1)
    if (layer === 3 && repeat) {
      const seed = branch.entry.slotIndex
      const y = -stemHeight - height * .5 + overlap
      ctx.translate(0, y)
      ctx.rotate(pose === 0 ? .37 : pose === 5 ? .04 : [-.19, .21, -.05, .28, -.26][seed % 5])
      ctx.scale(1, .91 + (seed % 3) * .04)
      ctx.translate(0, -y)
    }
    const left = offsetX - width / 2, top = -stemHeight - height + overlap
    if (pose >= 0 && poses) ctx.drawImage(poses, pose % 3 * 320, Math.floor(pose / 3) * 320, 320, 320, left, top, width, height)
    else ctx.drawImage(rootY ? blendTip(image, rootY) : image, left, top, width, height)
    ctx.restore()
  })
  if (front) {
    drawVase(water)
    drawVase(front)
  } else if (back && vaseId === 'glassJar') {
    drawVase(water)
    ctx.save()
    ctx.translate(vase.left, vase.top)
    ctx.scale(vase.width / 320, vase.height / 380)
    ctx.beginPath()
    ctx.moveTo(83, 64)
    ctx.bezierCurveTo(96, 81, 209, 81, 221, 64)
    ctx.lineTo(224, 118)
    ctx.quadraticCurveTo(182, 133, 85, 116)
    ctx.closePath()
    ctx.clip()
    ctx.drawImage(back, 0, 0, 320, 380)
    ctx.restore()
  } else if (back) {
    // A ceramic rim is opaque. Continue the stems below its front edge so
    // even a wide, shallow bowl never shows a blunt cut floating in its mouth.
    const joins = branches.map(({ entry, slot }) => flowerStemJoin(entry, flowers.length, slot))
    for (const join of [...foliageJoins(greenId, vaseId), ...joins]) {
      ctx.beginPath()
      ctx.moveTo(join.x, join.y - .5)
      ctx.lineTo(join.x + join.slope * 18, join.y + 18)
      ctx.lineWidth = join.width
      ctx.strokeStyle = '#505b3b'
      ctx.stroke()
    }
    ctx.save()
    ctx.beginPath()
    vase.front.forEach(([u, v], i) => {
      const x = vase.left + u * vase.width, y = vase.top + v * vase.height
      if (i === 0) ctx.moveTo(x, y)
      else ctx.lineTo(x, y)
    })
    ctx.closePath()
    ctx.clip()
    drawVase(back)
    ctx.restore()
  } else if (leaves || branches.length) {
    tie(ctx, branches, !!leaves, details!)
  }
  ctx.restore()
  return hits
}

