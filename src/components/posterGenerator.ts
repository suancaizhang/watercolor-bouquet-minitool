import { flowerName, MOOD_OPTIONS, FLOWER_OPTIONS, GREEN_OPTIONS, VASE_OPTIONS, moodById } from '../config/bouquetAssets'
import type { Bouquet } from '../types/bouquet'
import { flowerSvg, greenSvg, svgDataUri, vaseSvg } from './watercolorSvg'
import { slotFor } from './slotCalculator'

const WIDTH = 1080
const HEIGHT = 1440

function loadImage(src: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image()
    image.onload = () => resolve(image)
    image.onerror = () => reject(new Error('海报素材加载失败'))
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
  ;[[170, 270, 150], [880, 330, 170], [930, 870, 130], [140, 950, 110], [610, 1180, 90]].forEach(([x, y, r], index) => {
    ctx.globalAlpha = 0.42
    ctx.fillStyle = mood.glow[index % mood.glow.length]
    ctx.beginPath()
    ctx.arc(x, y, r, 0, Math.PI * 2)
    ctx.fill()
  })
  ctx.globalAlpha = 1

  const vaseOption = VASE_OPTIONS.find(item => item.id === bouquet.vaseId)
  const greenOption = GREEN_OPTIONS.find(item => item.id === bouquet.greenId)
  const [vase, green, flowers] = await Promise.all([
    loadImage(resolveAsset(vaseOption?.imageUrl, vaseSvg(bouquet.vaseId))),
    bouquet.greenId === 'none' ? Promise.resolve(null) : loadImage(resolveAsset(greenOption?.imageUrl, greenSvg(bouquet.greenId))),
    Promise.all(bouquet.flowers.map(item => loadImage(resolveAsset(FLOWER_OPTIONS.find(option => option.id === item.flowerId)?.imageUrl, flowerSvg(item.flowerId)))))
  ])

  const mouthX = WIDTH / 2
  const mouthY = 810
  const sceneScale = 1.4
  const unit = 5
  ctx.save()
  ctx.translate(mouthX, mouthY)
  ctx.scale(sceneScale, sceneScale)
  if (green) ctx.drawImage(green, -250, -370, 500, 480)
  bouquet.flowers.forEach((item, index) => {
    const slot = slotFor(item.slotIndex)
    const stemHeight = slot.stemLength * unit
    ctx.save()
    ctx.translate(slot.x * unit, slot.y * unit)
    ctx.rotate((slot.rotate * Math.PI) / 180)
    ctx.scale(slot.scale, slot.scale)
    ctx.strokeStyle = '#819363'
    ctx.lineWidth = 5
    ctx.beginPath()
    ctx.moveTo(0, 0)
    ctx.lineTo(0, -stemHeight)
    ctx.stroke()
    ctx.drawImage(flowers[index], -92, -stemHeight - 164, 184, 184)
    ctx.restore()
  })
  ctx.drawImage(vase, -135, bouquet.vaseId === 'blueBowl' ? -160 : -40, 270, 320)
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
  ctx.fillText(`${bouquet.flowers.length} 朵花 · ${Array.from(new Set(bouquet.flowers.map(item => flowerName(item.flowerId)))).slice(0, 4).join('、')}`, WIDTH / 2, 164)
  ctx.globalAlpha = 1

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
