import type { MoodId } from '../types/bouquet'

/** Local Canvas ornament: no remote fonts, images or runtime network requests. */
export function paintArtNouveauFrame(ctx: CanvasRenderingContext2D, moodId: MoodId) {
  const night = moodId === 'night'
  const accents: Record<MoodId, string> = {
    blush: '#ead5cd', cream: '#e9dfbf', lavender: '#ded5e3',
    mint: '#d2dfd3', coral: '#e8cdc0', night: '#38475a'
  }
  const paper = night ? '#202c3c' : '#faf3e5'
  const gold = night ? '#c9b57b' : '#a68b52'
  ctx.fillStyle = paper
  ctx.fillRect(0, 0, 1080, 1440)
  const wash = ctx.createRadialGradient(540, 690, 60, 540, 690, 650)
  wash.addColorStop(0, accents[moodId])
  wash.addColorStop(1, paper)
  ctx.fillStyle = wash
  ctx.fillRect(40, 40, 1000, 1360)
  // Deterministic paper grain remains quiet behind the text and illustration.
  ctx.fillStyle = night ? 'rgba(237,220,177,.035)' : 'rgba(112,88,48,.045)'
  for (let i = 0; i < 5600; i++) {
    const x = (i * 137.531) % 1080, y = (i * 251.713) % 1440
    ctx.fillRect(x, y, i % 3 === 0 ? 1.4 : .7, .7)
  }
  ctx.strokeStyle = gold
  ctx.lineWidth = 1.4
  ctx.strokeRect(38, 38, 1004, 1364)
  ctx.strokeRect(48, 48, 984, 1344)
  // Long whiplash stems and lancet leaves are characteristic of Art Nouveau.
  for (const mirrored of [false, true]) {
    ctx.save()
    if (mirrored) { ctx.translate(1080, 0); ctx.scale(-1, 1) }
    ctx.beginPath()
    ctx.moveTo(540, 260)
    ctx.bezierCurveTo(285, 230, 86, 286, 86, 470)
    ctx.bezierCurveTo(86, 680, 143, 963, 80, 1210)
    ctx.bezierCurveTo(58, 1320, 180, 1360, 325, 1358)
    ctx.stroke()
    ctx.beginPath()
    ctx.moveTo(533, 270)
    ctx.bezierCurveTo(290, 250, 99, 300, 99, 474)
    ctx.bezierCurveTo(99, 720, 158, 950, 92, 1215)
    ctx.stroke()
    for (let i = 0; i < 11; i++) {
      const y = 340 + i * 79
      const x = 88 + Math.sin(i * .34) * 23
      ctx.save()
      ctx.translate(x, y)
      ctx.rotate((i % 2 ? -1 : 1) * .45)
      ctx.beginPath()
      ctx.moveTo(0, 0)
      ctx.bezierCurveTo(-35, -9, -39, -40, -24, -57)
      ctx.bezierCurveTo(-5, -43, 3, -17, 0, 0)
      ctx.fillStyle = night ? 'rgba(151,172,139,.18)' : 'rgba(132,150,112,.16)'
      ctx.fill(); ctx.stroke()
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(-22, -25, -24, -57); ctx.stroke()
      ctx.restore()
    }
    ctx.restore()
  }
  // Small fan-shaped floral finials above and below the bouquet.
  for (const y of [63, 1365]) {
    ctx.save(); ctx.translate(540, y)
    if (y > 1000) ctx.rotate(Math.PI)
    for (let i = -2; i <= 2; i++) {
      ctx.save(); ctx.rotate(i * .42)
      ctx.beginPath(); ctx.moveTo(0, 0)
      ctx.bezierCurveTo(-10, 14, -8, 26, 0, 32)
      ctx.bezierCurveTo(8, 26, 10, 14, 0, 0)
      ctx.stroke(); ctx.restore()
    }
    ctx.restore()
  }
  ctx.fillStyle = gold
  ctx.textAlign = 'center'
  ctx.font = '18px Georgia, "Times New Roman", serif'
  ctx.fillText('L’ATELIER DES FLEURS', 540, 111)
  return { paper, gold }
}
