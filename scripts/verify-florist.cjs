const fs = require('fs'), path = require('path'), assert = require('assert/strict'), ts = require('typescript')
const { createCanvas, loadImage, Image } = require('@napi-rs/canvas')
require.extensions['.ts'] = (module, file) => module._compile(ts.transpileModule(fs.readFileSync(file, 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2017, esModuleInterop: true }
}).outputText, file)
require.extensions['.png'] = (module, file) => { module.exports = file }
global.Image = class extends Image {
  set src(value) { super.src = typeof value === 'string' && value.startsWith('data:image/svg+xml;') ? Buffer.from(decodeURIComponent(value.slice(value.indexOf(',') + 1))) : value }
  get src() { return super.src }
}
global.document = { createElement: () => createCanvas(1080, 1440) }
const { FLOWER_OPTIONS, VASE_OPTIONS, GREEN_OPTIONS } = require('../src/config/bouquetAssets.ts')
const { flowerSvg, vaseSvg, greenSvg } = require('../src/components/watercolorSvg.ts')
const { flowerGeometry, vaseGeometry, greenGeometry, VASE_MOUTHS, SCENE } = require('../src/components/bouquetGeometry.ts')
const { flowerStemJoin } = require('../src/components/glassStems.ts')
const { renderBouquetPoster } = require('../src/components/posterGenerator.ts')
const out = path.resolve(__dirname, '../.tmp/florist-checks')
fs.mkdirSync(out, { recursive: true })
async function main() {
  assert.equal(FLOWER_OPTIONS.length, 22)
  assert.equal(VASE_OPTIONS.length, 8)
  assert.equal(GREEN_OPTIONS.length, 9)
  for (const id of ['fern', 'rosemary', 'eucalyptus']) {
    const g = greenGeometry(id)
    assert(Math.abs(g.width / g.height - 480 / 460) < .00001, `${id}: preserve native aspect ratio`)
    assert.equal(g.left + g.pivotX, 0, `${id}: stem root horizontal anchor`)
    assert.equal(g.top + g.pivotY, 0, `${id}: stem root vertical anchor`)
  }
  const catalog = [...FLOWER_OPTIONS.map(o => ({ ...o, svg: flowerSvg(o.id) })), ...VASE_OPTIONS.map(o => ({ ...o, svg: vaseSvg(o.id) })), ...GREEN_OPTIONS.filter(o => o.id !== 'none').map(o => ({ ...o, svg: greenSvg(o.id) }))]
  const sheet = createCanvas(1440, Math.ceil(catalog.length / 6) * 270), ctx = sheet.getContext('2d')
  ctx.fillStyle = '#f8f5ef'; ctx.fillRect(0, 0, sheet.width, sheet.height)
  for (const [i, option] of catalog.entries()) {
    const image = await loadImage(option.imageUrl || Buffer.from(option.svg))
    assert(image.width > 0 && image.height > 0, `${option.id} cannot decode`)
    const x = i % 6 * 240, y = Math.floor(i / 6) * 270
    ctx.fillStyle = '#fffdf8'; ctx.fillRect(x + 8, y + 8, 224, 254)
    const scale = Math.min(184 / image.width, 200 / image.height)
    ctx.drawImage(image, x + 120 - image.width * scale / 2, y + 16 + (200 - image.height * scale) / 2, image.width * scale, image.height * scale)
    ctx.fillStyle = '#55463d'; ctx.textAlign = 'center'; ctx.font = '19px "Microsoft YaHei"'; ctx.fillText(option.name, x + 120, y + 243)
  }
  fs.writeFileSync(path.join(out, 'catalog.png'), sheet.toBuffer('image/png'))
  for (const flower of FLOWER_OPTIONS) for (const vase of VASE_OPTIONS) for (let i = 0; i < 12; i++) {
    const geometry = flowerGeometry(flower.id, i, 12)
    const join = flowerStemJoin({ flowerId: flower.id, slotIndex: i }, 12)
    const radius = vaseGeometry(vase.id).neckRadius
    const depth = VASE_MOUTHS[vase.id].ry * SCENE.vaseHeight / 380
    const halfWidth = join.width / 2
    const rimX = join.x - join.y * join.slope
    const label = `${flower.id}/${vase.id} slot ${i}`
    assert(Math.abs(rimX) + halfWidth * Math.hypot(1, join.slope) < radius, `${label} crosses rim`)
    assert(join.y >= 0 && ((Math.abs(join.x) + halfWidth) / radius) ** 2 + (join.y / depth) ** 2 < 1, `${label} outside opening`)
    assert(geometry.stemHeight > 0)
  }
  const scenes = [
    ['reference-natural', 'pinkRound', 'eucalyptus', 'blush', ['peony', 'daisy', 'ranunculus']],
    ['everyday', 'glassCylinder', 'fountainGrass', 'cream', ['roseChampagne', 'chamomile', 'delphinium']],
    ['soft-pink', 'glassWaist', 'dustyMiller', 'blush', ['carnationPink', 'lisianthusWhite', 'sprayRoseCandy']],
    ['generous', 'glassFlared', 'gardenia', 'mint', ['hydrangea', 'sprayRoseOrange', 'gypsophila']],
    ['tall-lines', 'tallSlender', 'leatherleaf', 'lavender', ['stock', 'delphinium', 'lisianthusChampagne']],
    ['golden', 'glassCylinder', 'solidago', 'cream', ['carnationRed', 'sunflower', 'roseChampagne']],
    ['twelve-stems', 'glassFlared', 'fountainGrass', 'night', FLOWER_OPTIONS.slice(0, 12).map(o => o.id)]
  ]
  for (const vaseId of ['glassCylinder', 'glassWaist', 'glassFlared', 'tallSlender']) scenes.push([`joined-${vaseId}`, vaseId, 'eucalyptus', 'blush', ['peony', 'daisy', 'ranunculus']])
  for (const option of GREEN_OPTIONS.filter(o => o.id !== 'none')) scenes.push([`green-only-glass-${option.id}`, 'glassCylinder', option.id, 'blush', []])
  for (const option of GREEN_OPTIONS.filter(o => o.id !== 'none')) scenes.push([`green-${option.id}`, 'pinkRound', option.id, 'blush', ['peony', 'daisy', 'ranunculus']])
  for (const [name, vaseId, greenId, moodId, ids] of scenes) {
    const data = await renderBouquetPoster({ id: 'sample123', version: 1, creatorName: '小满', vaseId, greenId, moodId, createdAt: 0, updatedAt: 0,
      flowers: ids.map((flowerId, slotIndex) => ({ id: String(slotIndex), flowerId, slotIndex, contributorName: '小满', blessing: '', createdAt: 0 })) })
    const buffer = Buffer.from(data.split(',')[1], 'base64'), image = await loadImage(buffer)
    assert.equal(image.width, 1080); assert.equal(image.height, 1440)
    fs.writeFileSync(path.join(out, `${name}.png`), buffer)
  }
  console.log(`PASS: ${catalog.length} assets decode; all 22 flowers fit 8 vase mouths across 12 slots; ${scenes.length} mixed-material posters exported to ${out}`)
}
main().catch(error => { console.error(error); process.exitCode = 1 })
