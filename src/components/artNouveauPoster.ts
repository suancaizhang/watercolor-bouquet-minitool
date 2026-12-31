import type { MoodOption } from '../config/bouquetAssets'

type Paper = CanvasRenderingContext2D

// One small, reusable relief texture. Deterministic so preview, save and share
// all produce the same sheet, down to the direction of its individual fibres.
let grain: HTMLCanvasElement | undefined

function randomStream() {
  let seed = 7319
  return () => {
    seed = (seed * 16807) % 2147483647
    return seed / 2147483647
  }
}

function paperGrain() {
  if (grain) return grain
  const tile = document.createElement('canvas')
  const side = 320
  tile.width = tile.height = side
  const ctx = tile.getContext('2d')
  if (!ctx) return
  const rand = randomStream()
  const relief = ctx.createImageData(side, side)
  const noise = new Float32Array(side * side)
  for (let p = 0; p < noise.length; p++) noise[p] = rand() - .5
  for (let p = 0; p < noise.length; p++) {
    const value = noise[p] * .5 + noise[(p + 1) % noise.length] * .4 -
      noise[(p + side) % noise.length] * .4 - noise[(p + side + 1) % noise.length] * .5
    const offset = p * 4
    const light = value > 0
    for (let channel = 0; channel < 3; channel++) relief.data[offset + channel] = light ? 255 : 28
    relief.data[offset + 3] = Math.floor(Math.abs(value) * 2.36) * 6
  }
  ctx.putImageData(relief, 0, 0)
  ctx.lineCap = 'round'
  for (let i = 0; i < 746; i++) {
    const x = rand() * side, y = rand() * side
    ctx.strokeStyle = rand() < .4 ? '#83633e' : '#ffffff'
    ctx.globalAlpha = .025 + .066 * rand()
    ctx.lineWidth = .4 + rand()
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.lineTo(x + (rand() - .5) * 8, y + (rand() - .5) * 6)
    ctx.stroke()
  }
  grain = tile
  return tile
}

// Several irregular wet-on-wet edges, each receding from the previous tide line.
function pigment(ctx: Paper, tint: string, x: number, y: number, w: number, h: number, strength: number, rand: () => number) {
  ctx.save()
  ctx.translate(x, y)
  ctx.fillStyle = tint
  const phase = rand() * Math.PI * 2
  for (let pass = 0; pass < 13; pass++) {
    ctx.globalAlpha = strength * (.04 + pass * .011)
    ctx.beginPath()
    for (let i = 0; i < 210; i++) {
      const a = i * Math.PI / 105
      const r = 1 - pass * .056 + Math.sin(5 * a + phase) * .09 +
        Math.sin(12 * a + pass * .32) * .045 + Math.cos(27 * a + phase) * .025 + rand() * .022
      ctx.lineTo(w * r * Math.cos(a), h * r * Math.sin(a))
    }
    ctx.closePath()
    ctx.fill()
  }
  ctx.restore()
}

function sprig(ctx: Paper, ink: string) {
  ctx.save()
  ctx.strokeStyle = ctx.fillStyle = ink
  ctx.lineWidth = 2
  ctx.lineCap = 'round'
  ctx.beginPath()
  ctx.moveTo(52, 238)
  ctx.bezierCurveTo(52, 117, 104, 52, 226, 52)
  ctx.stroke()
  // Sample the same cubic to anchor each petiole precisely to the stem.
  for (const [t, angle, scale] of [
    [.14, -.23, 1.22], [.26, .97, .83], [.35, -.43, .94],
    [.49, .2, 1], [.55, 1.61, 1.13], [.71, .74, .86], [.84, 1.8, .73]
  ]) {
    const u = 1 - t
    const x = 52 * u * u * (u + 3 * t) + 312 * t * t * u + 226 * t ** 3
    const y = 238 * u ** 3 + 351 * u * u * t + 52 * t * t * (t + 3 * u)
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(angle)
    ctx.scale(scale, scale)
    ctx.beginPath()
    ctx.moveTo(0, 0)
    ctx.bezierCurveTo(-10, -9, -8, -22, 3, -39)
    ctx.bezierCurveTo(8, -23, 8, -10, 0, 0)
    ctx.closePath()
    ctx.globalAlpha = .16
    ctx.fill()
    ctx.globalAlpha = .76
    ctx.lineWidth = 1.52
    ctx.stroke()
    ctx.beginPath()
    ctx.moveTo(0, 0)
    ctx.quadraticCurveTo(-2, -11, 2, -30)
    ctx.stroke()
    ctx.restore()
  }
  // Letterpress berries, deliberately spaced more closely near the tip.
  ctx.beginPath()
  ctx.moveTo(55, 191)
  ctx.quadraticCurveTo(68, 166, 88, 168)
  ctx.moveTo(72, 172)
  ctx.quadraticCurveTo(83, 166, 90, 156)
  ctx.moveTo(112, 83)
  ctx.quadraticCurveTo(117, 60, 133, 46)
  ctx.stroke()
  for (const [x, y, r] of [[91, 168, 4], [91, 154, 3.3], [134, 45, 3.5]]) {
    ctx.beginPath()
    ctx.arc(x, y, r, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.restore()
}

function frame(ctx: Paper, night: boolean) {
  const foil = night ? '#e4ca91' : '#a58152'
  ctx.save()
  ctx.strokeStyle = ctx.fillStyle = foil
  ctx.globalAlpha = .68
  ctx.lineWidth = 2
  for (let i = 0; i < 2; i++) {
    ctx.beginPath()
    ctx.moveTo(52, 238)
    ctx.lineTo(52, 1352)
    ctx.quadraticCurveTo(87, 1352, 87, 1388)
    ctx.lineTo(854, 1388)
    ctx.stroke()
    ctx.beginPath()
    ctx.arc(67, 1373, 4.3, 0, Math.PI * 2)
    ctx.fill()
    sprig(ctx, foil)
    ctx.translate(1080, 1440)
    ctx.rotate(Math.PI)
  }
  ctx.restore()
  return foil
}

export function paintWash(ctx: Paper, mood: MoodOption) {
  const night = mood.id === 'night'
  const sheet = ctx.createLinearGradient(0, 0, 0, 1440)
  sheet.addColorStop(0, mood.top)
  sheet.addColorStop(1, mood.bottom)
  ctx.fillStyle = sheet
  ctx.fillRect(0, 0, 1080, 1440)
  const rand = randomStream()
  pigment(ctx, mood.glow[0], 0, 200, 540, 650, .35, rand)
  pigment(ctx, mood.glow[1], 1080, 540, 380, 640, .3, rand)
  pigment(ctx, mood.glow[0], 1020, 1440, 580, 560, .31, rand)
  pigment(ctx, night ? mood.glow[0] : '#fffefa', 375, 840, 760, 810, .36, rand)
}

export function finishPaper(ctx: Paper, mood: MoodOption) {
  // The illustration shares the paper's grain. Type and foil are printed last.
  const tile = paperGrain()
  const texture = tile && ctx.createPattern(tile, 'repeat')
  if (texture) {
    ctx.fillStyle = texture
    ctx.fillRect(0, 0, 1080, 1440)
  }
  return frame(ctx, mood.id === 'night')
}
