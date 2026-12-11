import type { MoodOption } from '../config/bouquetAssets'

// Relative positions leave the center, caption and footer clear.
export const MOOD_CIRCLES = [
  { x: 9, y: 27, size: 12, color: 0, opacity: .32 },
  { x: 81, y: 22, size: 7, color: 2, opacity: .4 },
  { x: 87, y: 56, size: 15, color: 1, opacity: .27 },
  { x: 12, y: 68, size: 6, color: 2, opacity: .45 },
  { x: 25, y: 83, size: 9, color: 1, opacity: .32 },
  { x: 75, y: 81, size: 5, color: 0, opacity: .46 },
  { x: 21, y: 43, size: 3, color: 0, opacity: .55 }
]
export const MOOD_PETALS = [
  { x: 18, y: 22, size: 1.9, rotate: -32 },
  { x: 74, y: 17, size: 1.3, rotate: 52 },
  { x: 89, y: 37, size: 2.1, rotate: 27 },
  { x: 7, y: 49, size: 1.5, rotate: -70 },
  { x: 80, y: 67, size: 1.7, rotate: 110 },
  { x: 18, y: 79, size: 1.6, rotate: -25 },
  { x: 62, y: 88, size: 1.4, rotate: 61 },
  { x: 92, y: 83, size: 1.2, rotate: 145 },
  { x: 32, y: 19, size: 1.1, rotate: 75 },
  { x: 9, y: 87, size: 1.2, rotate: -100 }
]
export const PETAL_PATH = 'M19 2C17 11 24 16 17 25C11 33 1 29 3 20C4 12 15 11 19 2Z'
export function petalSvg(color: string) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 32"><path d="${PETAL_PATH}" fill="${color}"/><path d="M6 24Q10 17 16 11" stroke="#fff8fa" stroke-width="1" opacity=".45" fill="none"/></svg>`
}

export function paintMoodDecorations(ctx: CanvasRenderingContext2D, mood: MoodOption, width: number, height: number) {
  ctx.save()
  for (const dot of MOOD_CIRCLES) {
    ctx.globalAlpha = dot.opacity
    ctx.fillStyle = mood.glow[dot.color]
    ctx.beginPath()
    ctx.arc(dot.x / 100 * width, dot.y / 100 * height, dot.size / 200 * width, 0, Math.PI * 2)
    ctx.fill()
  }
  for (const petal of MOOD_PETALS) {
    ctx.save()
    ctx.globalAlpha = .62
    ctx.translate(petal.x / 100 * width, petal.y / 100 * height)
    ctx.rotate(petal.rotate * Math.PI / 180)
    ctx.scale(petal.size / 100 * width / 24, petal.size / 100 * width / 24)
    ctx.translate(-12, -16)
    ctx.fillStyle = mood.petal
    ctx.beginPath()
    ctx.moveTo(19, 2)
    ctx.bezierCurveTo(17, 11, 24, 16, 17, 25)
    ctx.bezierCurveTo(11, 33, 1, 29, 3, 20)
    ctx.bezierCurveTo(4, 12, 15, 11, 19, 2)
    ctx.closePath()
    ctx.fill()
    ctx.strokeStyle = '#fff8fa'
    ctx.globalAlpha = .28
    ctx.lineWidth = 1
    ctx.beginPath(); ctx.moveTo(6, 24); ctx.quadraticCurveTo(10, 17, 16, 11); ctx.stroke()
    ctx.restore()
  }
  ctx.restore()
}
