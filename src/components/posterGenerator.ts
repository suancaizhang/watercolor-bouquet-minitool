import { flowerName, moodById } from '../config/bouquetAssets'
import type { Bouquet } from '../types/bouquet'
import { paintBouquet } from './bouquetScene'
import { finishPaper, paintWash } from './artNouveauPoster'

const WIDTH = 1080
const HEIGHT = 1440
const TEXT_WIDTH = 812
const EMOJI = '"Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji"'
const TITLE = '"Songti SC", STSong, SimSun, "Noto Serif CJK SC", ' + EMOJI + ', serif'
const LETTER = '"Kaiti SC", STKaiti, KaiTi, ' + TITLE
const FINE = '"PingFang SC", "Microsoft YaHei", ' + EMOJI + ', sans-serif'

type Paper = CanvasRenderingContext2D

function centeredText(ctx: Paper, text: string, y: number, size: number, face: string, tracking = 0) {
  // Keep native shaping for scripts that depend on ligatures, kerning or joiners.
  if (!/^[\u3400-\u9fff]+$/.test(text)) tracking = 0
  const maxWidth = face === TITLE ? 780 : TEXT_WIDTH
  const letters = Array.from(text)
  const spacing = (letters.length - 1) * tracking
  ctx.font = size + 'px ' + face
  const width = ctx.measureText(text).width + spacing
  if (width > maxWidth) {
    size *= maxWidth / width
    tracking *= maxWidth / width
    ctx.font = size + 'px ' + face
  }
  if (!tracking) {
    // A Chinese full stop carries half an em of empty space on its right.
    const metrics = ctx.measureText(text)
    const shift = (metrics.actualBoundingBoxLeft - metrics.actualBoundingBoxRight) / 2 || 0
    return ctx.fillText(text, WIDTH / 2 + Math.max(-size * .4, Math.min(size * .4, shift)), y, maxWidth)
  }
  const advance = ctx.measureText(text).width / letters.length + tracking
  letters.forEach((letter, i) => ctx.fillText(letter, WIDTH / 2 + (i - (letters.length - 1) / 2) * advance, y))
}

// Prefer complete words. Keep closing Chinese punctuation with the preceding
// character, and never break a surrogate pair, variation selector or ZWJ sequence.
function wrap(ctx: Paper, text: string): string[] {
  if (ctx.measureText(text).width <= TEXT_WIDTH) return [text]
  const words: string[] = []
  for (const ch of Array.from(text)) {
    const last = words[words.length - 1]
    const code = ch.codePointAt(0)!
    const group = last && (
      (last.length < 8 && /[，。；：！？、,.!?;:）】》」”’…]/.test(ch)) ||
      /[\u0300-\u036f\ufe00-\ufe0f\u200d]/.test(ch) || /[（【《「“‘\u200d]$/.test(last) ||
      (code >= 0x1f3fb && code <= 0x1f3ff) ||
      (/[a-z0-9\-']$/i.test(last) && /[a-z0-9\-']/i.test(ch) && last.length < 18)
    )
    if (group) words[words.length - 1] += ch
    else words.push(ch)
  }
  // The optimum breaks minimise ragged lines, including one-character tails.
  const prefix = [0]
  words.forEach(word => prefix.push(prefix[prefix.length - 1] + ctx.measureText(word).width))
  const costs = [0]
  const previous: number[] = []
  for (let i = 1; i <= words.length; i++) {
    costs[i] = Infinity
    for (let j = i - 1; j >= 0; j--) {
      const width = prefix[i] - prefix[j]
      if (width > TEXT_WIDTH && j < i - 1) break
      const penalty = /[。！？,，、.?!]$/.test(words[j - 1] || '') ? 0 : 17000
      const cost = costs[j] + (TEXT_WIDTH - width) ** 2 + penalty
      if (cost < costs[i]) {
        costs[i] = cost
        previous[i] = j
      }
    }
  }
  const lines: string[] = []
  for (let end = words.length; end > 0; end = previous[end]) {
    lines.unshift(words.slice(previous[end], end).join('').trim())
  }
  return lines.filter(Boolean)
}

function note(ctx: Paper, text: string, maxSize: number) {
  const clean = text.trim().replace(/[ \t]+/g, ' ')
  const length = Array.from(clean).length
  const size = Math.min(maxSize, length > 60 ? 31 : length > 32 ? 37 : length > 17 ? 42 : 47)
  ctx.font = size + 'px ' + LETTER
  // Preserve deliberate short line breaks, collapse blank lines in long messages.
  const paragraphs = clean.split(/[\r\n]+/).filter(Boolean)
  const lines = paragraphs.length <= 3
    ? paragraphs.reduce<string[]>((all, paragraph) => all.concat(wrap(ctx, paragraph)), [])
    : wrap(ctx, paragraphs.join(' '))
  const step = Math.round(size * 1.45)
  return { size, lines, step, height: lines.length * step }
}

function ornament(ctx: Paper, y: number, gold: string) {
  ctx.save()
  ctx.translate(WIDTH / 2, y)
  ctx.lineWidth = 1.75
  ctx.lineCap = 'round'
  ctx.strokeStyle = gold
  ctx.fillStyle = gold
  ctx.globalAlpha = .9
  for (let i = 0; i < 2; i++) {
    ctx.scale(-1, 1)
    ctx.beginPath()
    ctx.moveTo(83, 0)
    ctx.quadraticCurveTo(26, -3, 0, 8)
    ctx.bezierCurveTo(7, -4, 15, -7, 28, -7)
    ctx.quadraticCurveTo(22, 1, 11, 4)
    ctx.stroke()
  }
  ctx.beginPath()
  ctx.moveTo(0, 8)
  ctx.bezierCurveTo(-9, -3, -4, -8, 0, -14)
  ctx.bezierCurveTo(4, -8, 9, -3, 0, 8)
  ctx.fill()
  ctx.restore()
}

export async function renderBouquetPoster(bouquet: Bouquet) {
  if (typeof document === 'undefined') throw new Error('当前环境不支持海报生成')
  const canvas = document.createElement('canvas')
  canvas.width = WIDTH
  canvas.height = HEIGHT
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('当前环境不支持 Canvas 2D')
  const mood = moodById(bouquet.moodId)
  paintWash(ctx, mood)

  // Reserve space before painting so the full dedication and most recent
  // signed wish are never cropped, including on twelve-stem arrangements.
  const last = bouquet.flowers.filter(item => item.blessing && item.blessing.trim()).pop()
  const fromCreator = bouquet.dedication?.trim()
  const heading = fromCreator || (!last ? mood.verse : '')
  const primary = heading ? note(ctx, heading, last ? 42 : 47) : undefined
  const additional = last && note(ctx, last.blessing, primary ? 40 : 44)
  const both = !!primary && !!additional
  const separator = both ? 39 : 0
  const noteHeight = (primary?.height || 0) + (additional ? additional.height + 51 : 0) + separator
  let y = (noteHeight > 150 ? 1342 : 1314) - noteHeight

  // Spend the vertical whitespace before shrinking the painting. On a
  // two-message card the ornament moves between the two handwritten lines.
  const artTop = noteHeight > 150 ? 224 : 252
  const artBottom = y - (both ? 13 : 72)
  await paintBouquet(ctx, bouquet, { x: 88, y: artTop, width: 904, height: artBottom - artTop })
  const gold = finishPaper(ctx, mood)

  const flowers = Array.from(new Set(bouquet.flowers.map(item => flowerName(item.flowerId))))
  const description = flowers.length > 3
    ? flowers.slice(0, 2).join('  ·  ') + ' 等 ' + flowers.length + ' 种花材'
    : flowers.join('  ·  ')
  ctx.fillStyle = mood.ink
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  centeredText(ctx, bouquet.creatorName.trim() + '的花束', 133, 64, TITLE, 5)
  ctx.globalAlpha = .85
  centeredText(ctx, description, noteHeight > 150 ? 192 : 201, 30, FINE)
  ctx.globalAlpha = 1

  if (!both) ornament(ctx, y - 36, gold)
  const write = (message: ReturnType<typeof note>) => {
    message.lines.forEach(line => {
      centeredText(ctx, line, y + message.step / 2, message.size, LETTER)
      y += message.step
    })
  }
  if (primary) write(primary)
  if (additional && last) {
    if (primary) {
      ornament(ctx, y + separator / 2, gold)
      y += separator
    }
    write(additional)
    ctx.globalAlpha = .9
    centeredText(ctx, '—  ' + last.contributorName.trim(), y + 26, 31, FINE)
  }
  return canvas.toDataURL('image/png')
}
