import { flowerName, MOOD_OPTIONS, FLOWER_OPTIONS, GREEN_OPTIONS, VASE_OPTIONS, moodById } from '../config/bouquetAssets'
import type { Bouquet } from '../types/bouquet'
import { flowerSvg, greenSvg, svgDataUri, vaseSvg } from './watercolorSvg'
import { flowerGeometry, greenGeometry, paintedStemSvg, vaseGeometry } from './bouquetGeometry'
import { submergedStemsSvg } from './glassStems'

import { paintMoodDecorations } from './moodDecorations'

const WIDTH = 1080
const HEIGHT = 1440

function loadImage(src: string) {
  // Give SVG sprites enough pixels when Canvas decodes them before drawing at poster size.
  if (src.startsWith('data:image/svg+xml;charset=utf-8,')) {
    const source = decodeURIComponent(src.slice(src.indexOf(',') + 1))
    const view = source.match(/viewBox="0 0 ([\d.]+) ([\d.]+)"/)
    if (view && !/<svg[^>]*\swidth=/.test(source)) src = svgDataUri(source.replace('<svg ', `<svg width="${Number(view[1]) * 3}" height="${Number(view[2]) * 3}" `))
  }
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image()
    const cleanup = () => { clearTimeout(timer); image.onload = null; image.onerror = null }
    const timer = setTimeout(() => { cleanup(); reject(new Error('海报素材加载超时，请重试')) }, 10000)
    image.onload = () => { cleanup(); resolve(image) }
    image.onerror = () => { cleanup(); reject(new Error('海报素材加载失败')) }
    image.src = src
  })
}

function resolveAsset(imageUrl: string | undefined, fallbackSvg: string) {
  return imageUrl || svgDataUri(fallbackSvg)
}

function wrapText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number) {
  const lines: string[] = []
  let line = ''
  for (const char of Array.from(text)) {
    if (ctx.measureText(line + char).width > maxWidth && line) {
      lines.push(line)
      line = char
    } else {
      line += char
    }
  }
  if (line) lines.push(line)
  return lines
}

export async function renderBouquetPoster(bouquet: Bouquet) {
  if (typeof document === 'undefined') throw new Error('当前环境不支持海报生成')
  const canvas = document.createElement('canvas')
  canvas.width = WIDTH
  canvas.height = HEIGHT
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('当前环境不支持 Canvas 2D')
  const mood = moodById(bouquet.moodId) || MOOD_OPTIONS[0]
  const background = ctx.createLinearGradient(0, 0, 0, HEIGHT)
  background.addColorStop(0, mood.top)
  background.addColorStop(1, mood.bottom)
  ctx.fillStyle = background
  ctx.fillRect(0, 0, WIDTH, HEIGHT)
  paintMoodDecorations(ctx, mood, WIDTH, HEIGHT)
  ctx.strokeStyle = bouquet.moodId === 'night' ? '#697397' : '#ddc8c9'
  ctx.lineWidth = 1.5
  ctx.strokeRect(40, 40, WIDTH - 80, HEIGHT - 80)

  const vaseOption = VASE_OPTIONS.find(item => item.id === bouquet.vaseId)
  const greenOption = GREEN_OPTIONS.find(item => item.id === bouquet.greenId)
  const submergedSvg = submergedStemsSvg(bouquet.vaseId, bouquet.flowers, bouquet.greenId)
  const [vase, green, flowers, stems, submerged] = await Promise.all([
    bouquet.vaseId === 'none' ? Promise.resolve(null) : loadImage(resolveAsset(vaseOption?.imageUrl, vaseSvg(bouquet.vaseId))),
    bouquet.greenId === 'none' ? Promise.resolve(null) : loadImage(resolveAsset(greenOption?.imageUrl, greenSvg(bouquet.greenId))),
    Promise.all(bouquet.flowers.map(item => loadImage(resolveAsset(FLOWER_OPTIONS.find(option => option.id === item.flowerId)?.imageUrl, flowerSvg(item.flowerId))))),
    Promise.all(bouquet.flowers.map(item => loadImage(svgDataUri(paintedStemSvg(flowerGeometry(item.flowerId, item.slotIndex, bouquet.flowers.length).stemHeight, item.slotIndex))))),
    submergedSvg ? loadImage(svgDataUri(submergedSvg)) : Promise.resolve(null)
  ])

  const mouthX = WIDTH / 2
  const mouthY = 840
  const sceneScale = 1.25
  const unit = 5
  ctx.save()
  ctx.translate(mouthX, mouthY)
  ctx.scale(sceneScale, sceneScale)
  const geometry = vaseGeometry(bouquet.vaseId)
  if (vase) {
    const shadow = geometry.shadow
    ctx.save()
    ctx.translate(shadow.x, shadow.y)
    ctx.scale(shadow.width / 2, shadow.height / 2)
    const shade = ctx.createRadialGradient(0, 0, 0, 0, 0, 1)
    shade.addColorStop(0, 'rgba(91,68,61,.27)')
    shade.addColorStop(.32, 'rgba(110,85,76,.16)')
    shade.addColorStop(.55, 'rgba(125,100,89,.07)')
    shade.addColorStop(.74, 'rgba(125,100,89,0)')
    ctx.fillStyle = shade
    ctx.fillRect(-1, -1, 2, 2)
    ctx.restore()
  }
  const drawVase = () => { if (vase) ctx.drawImage(vase, geometry.left, geometry.top, geometry.width, geometry.height) }
  drawVase()
  const greenLayout = greenGeometry(bouquet.greenId)
  if (green) {
    ctx.save()
    ctx.rotate(greenLayout.rotate * Math.PI / 180)
    ctx.drawImage(green, greenLayout.left, greenLayout.top, greenLayout.width, greenLayout.height)
    ctx.restore()
  }
  bouquet.flowers.forEach((item, index) => {
    const slot = flowerGeometry(item.flowerId, item.slotIndex, bouquet.flowers.length)
    const stemHeight = slot.stemHeight
    ctx.save()
    ctx.translate(slot.x * unit, slot.y * unit)
    ctx.rotate((slot.rotate * Math.PI) / 180)
    ctx.scale(slot.scale, slot.scale)
    ctx.drawImage(stems[index], -36, -stemHeight, 72, stemHeight)
    ctx.drawImage(flowers[index], -slot.width / 2, -stemHeight - slot.height + slot.overlap, slot.width, slot.height)
    ctx.restore()
  })
  if (submerged) ctx.drawImage(submerged, geometry.left, geometry.top, geometry.width, geometry.height)
  ctx.save()
  ctx.beginPath()
  geometry.front.forEach(([x, y], index) => {
    const pointX = geometry.left + x * geometry.width
    const pointY = geometry.top + y * geometry.height
    if (index === 0) ctx.moveTo(pointX, pointY)
    else ctx.lineTo(pointX, pointY)
  })
  ctx.closePath()
  ctx.clip()
  drawVase()
  ctx.restore()
  ctx.restore()

  ctx.fillStyle = mood.ink
  ctx.textAlign = 'center'
  ctx.font = '700 58px "PingFang SC", "Microsoft YaHei", sans-serif'
  const title = `${bouquet.creatorName} 的水彩花束`
  let titleSize = 58
  while (ctx.measureText(title).width > 940 && titleSize > 24) {
    titleSize -= 2
    ctx.font = `700 ${titleSize}px "PingFang SC", "Microsoft YaHei", sans-serif`
  }
  ctx.fillText(title, WIDTH / 2, 112)
  ctx.font = '32px "PingFang SC", "Microsoft YaHei", sans-serif'
  ctx.globalAlpha = 0.72
  const subtitle = `${bouquet.flowers.length} 枝花材 · ${Array.from(new Set(bouquet.flowers.map(item => flowerName(item.flowerId)))).slice(0, 4).join('、')}`
  let subtitleSize = 32
  while (ctx.measureText(subtitle).width > 940 && subtitleSize > 22) {
    subtitleSize -= 2
    ctx.font = `${subtitleSize}px "PingFang SC", "Microsoft YaHei", sans-serif`
  }
  ctx.fillText(subtitle, WIDTH / 2, 164)
  ctx.globalAlpha = 1
  if (!bouquet.flowers.some(item => item.blessing)) {
    ctx.font = '36px "PingFang SC", "Microsoft YaHei", sans-serif'
    ctx.fillText('把日常的小小心意，装进一束花里。', WIDTH / 2, 1302)
  }

  const wishes = bouquet.flowers.filter(item => item.blessing).slice(-3)
  if (wishes.length) {
    const boxY = 1238
    ctx.fillStyle = 'rgba(255,255,255,0.78)'
    ctx.beginPath()
    ctx.moveTo(110, boxY)
    ctx.arcTo(970, boxY, 970, 1390, 34)
    ctx.arcTo(970, 1390, 110, 1390, 34)
    ctx.arcTo(110, 1390, 110, boxY, 34)
    ctx.arcTo(110, boxY, 970, boxY, 34)
    ctx.fill()
    ctx.fillStyle = '#5a2741'
    ctx.textAlign = 'left'
    ctx.font = '28px "PingFang SC", "Microsoft YaHei", sans-serif'
    let y = boxY + 48
    wishes.forEach(item => {
      const lines = wrapText(ctx, `${item.contributorName}：${item.blessing}`, 770)
      const line = lines[0] + (lines.length > 1 ? '…' : '')
      ctx.fillText(line, 140, y)
      y += 42
    })
  }
  return canvas.toDataURL('image/png')
}
