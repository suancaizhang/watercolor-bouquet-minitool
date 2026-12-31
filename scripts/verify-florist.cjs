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
const { flowerGeometry, vaseGeometry, greenGeometry, VASE_MOUTHS, SCENE, arrangedFlowers } = require('../src/components/bouquetGeometry.ts')
const { foliageAnchors } = require('../src/components/floristSvg.ts')
const { paintBouquet } = require('../src/components/bouquetScene.ts')
const { flowerStemJoin } = require('../src/components/glassStems.ts')
const { renderBouquetPoster } = require('../src/components/posterGenerator.ts')
const out = path.resolve(__dirname, '../.tmp/florist-checks')
fs.mkdirSync(out, { recursive: true })
async function main() {
  assert.equal(FLOWER_OPTIONS.length, 26)
  assert.equal(new Set(FLOWER_OPTIONS.map(o => o.id)).size, FLOWER_OPTIONS.length)
  assert.equal(VASE_OPTIONS.length, 8)
  assert.equal(GREEN_OPTIONS.length, 9)
  for (const { id } of GREEN_OPTIONS.filter(o => o.id !== 'none')) {
    const g = greenGeometry(id)
    const ratio = ['fern','rosemary'].includes(id) ? 480/460 : id === 'eucalyptus' ? 615/492 : undefined
    if (ratio) assert(Math.abs(g.width / g.height - ratio) < .00001, `${id}: match painted spread`)
    assert(g.width >= 500 && g.width < 660 && g.height >= 400 && g.height < 520)
    assert.equal(g.left + g.pivotX, 0, `${id}: stem root horizontal anchor`)
    assert.equal(g.top + g.pivotY, 0, `${id}: stem root vertical anchor`)
  }
  const catalog = [...FLOWER_OPTIONS.map(o => ({ ...o, svg: flowerSvg(o.id) })), ...VASE_OPTIONS.map(o => ({ ...o, svg: vaseSvg(o.id) })), ...GREEN_OPTIONS.filter(o => o.id !== 'none').map(o => ({ ...o, svg: greenSvg(o.id) }))]
  const sheet = createCanvas(1440, Math.ceil(catalog.length / 6) * 270), ctx = sheet.getContext('2d')
  ctx.fillStyle = '#f8f5ef'; ctx.fillRect(0, 0, sheet.width, sheet.height)
  for (const [i, option] of catalog.entries()) {
    const image = await loadImage(option.imageUrl || Buffer.from(option.svg))
    assert(image.width > 0 && image.height > 0, `${option.id} cannot decode`)
    const anchor = foliageAnchors[option.id]
    const root = option.stemRoot || (anchor && [anchor.x, anchor.y])
    if (root) {
      assert.equal(image.width, anchor ? anchor.w : 416)
      assert.equal(image.height, anchor ? anchor.h : 624)
      const sample = createCanvas(5, 5).getContext('2d')
      sample.drawImage(image, 2 - root[0], 2 - root[1])
      const pixel = sample.getImageData(0, 0, 5, 5).data
      assert(pixel.filter((v,i) => i % 4 === 3 && v > 90).length >= 5, `${option.id}: disconnected at stem anchor`)
    }
    const x = i % 6 * 240, y = Math.floor(i / 6) * 270
    ctx.fillStyle = '#fffdf8'; ctx.fillRect(x + 8, y + 8, 224, 254)
    const scale = Math.min(184 / image.width, 200 / image.height)
    ctx.drawImage(image, x + 120 - image.width * scale / 2, y + 16 + (200 - image.height * scale) / 2, image.width * scale, image.height * scale)
    ctx.fillStyle = '#55463d'; ctx.textAlign = 'center'; ctx.font = '19px "Microsoft YaHei"'; ctx.fillText(option.name, x + 120, y + 243)
  }
  fs.writeFileSync(path.join(out, 'catalog.png'), sheet.toBuffer('image/png'))
  let intersections = 0
  for (const flower of FLOWER_OPTIONS) for (const vase of VASE_OPTIONS) for (let count = 1; count <= 12; count++) for (let i = 0; i < count; i++) {
    const shape = flower.form === 'line' ? 'line' : i >= 3 && flower.form ? 'fill' : 'main'
    const geometry = flowerGeometry(flower.id, i, count, i, vase.id, shape, i)
    const join = flowerStemJoin({ flowerId: flower.id, slotIndex: i }, count, geometry)
    intersections++
    const radius = vaseGeometry(vase.id).neckRadius
    const depth = VASE_MOUTHS[vase.id].ry * SCENE.vaseHeight / 380
    const halfWidth = join.width / 2
    const rimX = join.x - join.y * join.slope
    const label = `${flower.id}/${vase.id} slot ${i}/${count}`
    assert(Math.abs(rimX) + halfWidth * Math.hypot(1, join.slope) < radius, `${label} crosses rim`)
    assert(join.y >= 0 && ((Math.abs(join.x) + halfWidth) / radius) ** 2 + (join.y / depth) ** 2 < 1, `${label} outside opening`)
    assert(geometry.stemHeight > 0)
  }
  // Use the real reordering and the same drawing path as the mobile view.
  // Each item must have a visible tap point on screen even at maximum density.
  const sample = createCanvas(416, 360), paper = sample.getContext('2d')
  for (let count = 1; count <= 12; count++) {
    const flowers = Array.from({ length: count }, (_, i) => ({
      id: String(i), flowerId: FLOWER_OPTIONS[(i * 7 + count) % FLOWER_OPTIONS.length].id, slotIndex: i
    }))
    const arranged = arrangedFlowers(flowers, VASE_OPTIONS[count % 8].id)
    assert.equal(new Set(arranged.map(o => o.slot.rotate)).size, count)
    paper.clearRect(0, 0, sample.width, sample.height)
    const points = await paintBouquet(paper, { flowers, vaseId: VASE_OPTIONS[count % 8].id, greenId: GREEN_OPTIONS[count % 9].id, moodId: 'night' },
      { x: 16, y: 16, width: 384, height: 328 })
    assert.equal(new Set(points.map(p => p.id)).size, count)
    assert(points.every(p => p.x > 16 && p.y > 16 && p.x < 400 && p.y < 344 && p.size > 0))
    for (const [x, y, w, h] of [[0,0,416,1],[0,359,416,1],[0,0,1,360],[415,0,1,360]]) {
      assert(!paper.getImageData(x,y,w,h).data.some((v,i) => i % 4 === 3 && v > 120), 'Unexpected clipping at count ' + count)
    }
  }
  const scenes = [
    ['jar', 'glassJar', 'gardenia', 'cream', ['dahlia', 'forgetMeNot', 'anemone']],
    ['cottage', 'glassCylinder', 'eucalyptus', 'mint', ['snapdragon', 'peony', 'daisy']],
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
  console.log(`PASS: ${catalog.length} assets decode; ${intersections} stem/rim tests across 1–12 flowers; ${scenes.length} mixed-material posters exported to ${out}`)
}
main().catch(error => { console.error(error); process.exitCode = 1 })
