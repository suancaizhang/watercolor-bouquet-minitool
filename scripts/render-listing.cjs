// Render the listing directly from the shipped composition engine and its source artwork.
// The browser build, generated art and the owner's previous covers remain independent.
const path = require('node:path')
const fs = require('node:fs')
const ts = require('typescript')
const { createCanvas, Image, loadImage } = require('@napi-rs/canvas')
const root = path.resolve(__dirname, '..')
const out = path.join(root, 'release', 'listing')
const art = path.join(root, 'src', 'assets')
require.extensions['.ts'] = (module, file) => module._compile(ts.transpileModule(fs.readFileSync(file, 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2017, esModuleInterop: true }
}).outputText, file)
require.extensions['.png'] = (module, file) => { module.exports = file }
global.document = { createElement: () => createCanvas(64, 64) }
global.Image = class extends Image {
  set src(v) { super.src = v.startsWith('data:image/svg') ? Buffer.from(decodeURIComponent(v.slice(v.indexOf(',') + 1))) : v }
  get src() { return super.src }
}
const { paintBouquet } = require('../src/components/bouquetScene.ts')
const { moodById } = require('../src/config/bouquetAssets.ts')
const { finishPaper } = require('../src/components/artNouveauPoster.ts')
const paint = async (ctx, names, box, greenId = 'eucalyptus') => {
  const flowers = names.map((flowerId, slotIndex) => ({
    id: String(slotIndex), flowerId, slotIndex, createdAt: slotIndex < 3 ? 0 : slotIndex
  }))
  await paintBouquet(ctx, { flowers, greenId, vaseId: 'pinkRound', moodId: 'blush' }, box)
}
function letter(ctx, label, y, size, family, spacing, ink, stroke) {
  ctx.textBaseline = 'middle'
  ctx.textAlign = 'center'
  ctx.font = size + 'px ' + family
  ctx.fillStyle = ink
  ctx.strokeStyle = ink
  ctx.lineWidth = stroke
  const chars = Array.from(label)
  const total = (size + spacing) * (chars.length - 1)
  chars.forEach((letter, i) => {
    const x = 540 - total / 2 + i * (size + spacing)
    if (stroke) ctx.strokeText(letter, x, y)
    ctx.fillText(letter, x, y)
  })
}
function stock(ctx, image, height) {
  ctx.fillStyle = '#f8e7dc'
  ctx.fillRect(0,0,1080,height)
  ctx.globalAlpha = .83
  ctx.drawImage(image,0,0,1080,height)
  ctx.globalAlpha = 1
  const pool = ctx.createRadialGradient(555, height * .36, 48, 555, height * .36, 880)
  pool.addColorStop(0, 'rgba(255,253,244,.78)')
  pool.addColorStop(1, 'rgba(255,234,210,0)')
  ctx.fillStyle = pool
  ctx.fillRect(0,0,1080,height)
}
const first = ['peony', 'daisy', 'ranunculus']
async function render() {
  fs.mkdirSync(out, { recursive: true })
  const texture = await loadImage(path.join(art, 'paper.jpg'))
  const cover = createCanvas(1080,1440), poster = cover.getContext('2d')
  stock(poster, texture, 1440)
  await paint(poster, [...first, 'forgetMeNot'], {x: 94, y: 330, width: 892, height: 1015})
  finishPaper(poster, moodById('blush'))
  letter(poster, '花间小笺', 175, 139, '"SimSun",serif', 20, '#863e48', 1.8)
  letter(poster, '把心意，慢慢插成花', 289, 46, '"KaiTi",serif', 8, '#764331', 0)
  fs.writeFileSync(path.join(out, 'cover-v4.png'), cover.toBuffer('image/png'))

  const icon = createCanvas(1080,1080), ctx = icon.getContext('2d')
  stock(ctx, texture, 1080)
  await paint(ctx, first, {x: 15,y: 41,width: 1050,height: 1030})
  fs.writeFileSync(path.join(out, 'icon-v4.png'), icon.toBuffer('image/png'))
}
render().catch(error => { console.error(error); process.exitCode = 1 })
