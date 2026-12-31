// Non-browser regression checks: real Canvas output and the Taro/CSS cascade.
const fs = require('fs')
const path = require('path')
const assert = require('assert/strict')
const ts = require('typescript')
const { JSDOM } = require('jsdom')
const postcss = require('postcss')
const { createCanvas, Image, loadImage } = require('@napi-rs/canvas')

require.extensions['.ts'] = (module, file) => module._compile(ts.transpileModule(fs.readFileSync(file, 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2017, esModuleInterop: true }
}).outputText, file)
require.extensions['.png'] = (module, file) => { module.exports = file }
global.Image = class CanvasImage extends Image {
  set src(value) {
    // Browsers decode escaped SVG data URIs; native Canvas expects SVG bytes.
    super.src = typeof value === 'string' && value.startsWith('data:image/svg+xml;charset=utf-8,')
      ? Buffer.from(decodeURIComponent(value.slice(value.indexOf(',') + 1))) : value
  }
  get src() { return super.src }
}
global.document = { createElement: name => { assert.equal(name, 'canvas'); return createCanvas(1080, 1440) } }

const root = path.resolve(__dirname, '..')
const { renderBouquetPoster } = require('../src/components/posterGenerator.ts')
const { vaseGeometry } = require('../src/components/bouquetGeometry.ts')
const { slotFor } = require('../src/components/slotCalculator.ts')
const { MOOD_OPTIONS, VASE_OPTIONS, FLOWER_OPTIONS } = require('../src/config/bouquetAssets.ts')
const out = path.join(root, '.tmp', 'visual-checks')
fs.mkdirSync(out, { recursive: true })

function luminance(rgb) {
  return rgb.map(v => { v /= 255; return v <= .04045 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4) })
    .reduce((sum, v, i) => sum + v * [.2126, .7152, .0722][i], 0)
}
function rgb(value) {
  if (value.startsWith('#')) {
    let hex = value.slice(1)
    if (hex.length === 3) hex = hex.split('').map(v => v + v).join('')
    return hex.match(/../g).slice(0, 3).map(v => parseInt(v, 16))
  }
  return value.match(/[\d.]+/g).slice(0, 3).map(Number)
}

// jsdom 21 applies stylesheet order without selector specificity. Resolve the
// simple selectors used by these button rules explicitly, using real matches().
function cascade(element, styles) {
  const properties = {}, scores = {}
  let order = 0
  postcss.parse(styles).walkRules(rule => {
    if (rule.parent.type !== 'root') return
    for (const selector of rule.selectors) {
      if (!element.matches(selector)) continue
      const plain = selector.replace(/:not\(([^)]+)\)/g, '$1')
      const ids = (plain.match(/#[\w-]+/g) || []).length
      const classes = (plain.match(/\.[\w-]+|\[[^\]]+\]|:(?!:)[\w-]+/g) || []).length
      const elements = (plain.replace(/#[\w-]+|\.[\w-]+|\[[^\]]+\]|:{1,2}[\w-]+/g, '').match(/[a-z][\w-]*/gi) || []).length
      rule.walkDecls(decl => {
        const score = (decl.important ? 1e12 : 0) + ids * 1e9 + classes * 1e6 + elements * 1e3 + order++
        const key = decl.prop === 'background' ? 'background-color' : decl.prop
        if (!(key in scores) || score >= scores[key]) { scores[key] = score; properties[key] = decl.value }
      })
    }
  })
  return properties
}

async function main() {
  const css = fs.readFileSync(path.join(root, 'dist/css/app.css'), 'utf8')
  const taroCss = fs.readFileSync(path.join(root, 'node_modules/@tarojs/components/dist/collection/components/button/style/index.css'), 'utf8')
  const report = { buttons: [], posters: [] }
  // Regression: late Taro button CSS previously stretched each selected chip to 100%.
  const chipDom = new JSDOM('<div class="page"><button class="selected-flower">香槟玫瑰 ×</button><taro-button-core class="selected-flower">洋甘菊 ×</taro-button-core><taro-button-core class="asset-tile asset-tile--small"><span class="option-caption">细长高瓶</span></taro-button-core></div>')
  for (const chip of chipDom.window.document.querySelectorAll('.selected-flower')) {
    const style = cascade(chip, css + '\n' + taroCss)
    assert.equal(style.width, 'auto', 'Selected flower must not inherit full-width Taro buttons')
    assert.equal(style.flex, '0 0 auto')
    assert.equal(style['min-height'].toLowerCase(), '44px')
  }
  const caption = cascade(chipDom.window.document.querySelector('.option-caption'), css + '\n' + taroCss)
  assert.equal(caption['font-size'].toLowerCase(), '13px', 'Catalog labels retain a readable size on small screens')
  chipDom.window.close()
  const tabDom = new JSDOM('<div class="page"><button class="material-tab">花材</button><taro-button-core class="material-tab is-active">花瓶</taro-button-core></div>')
  for (const tab of tabDom.window.document.querySelectorAll('.material-tab')) {
    const style = cascade(tab, css + '\n' + taroCss)
    assert.equal(style.display, 'flex')
    assert.equal(style['align-items'], 'center', 'Material tab text must be vertically centered')
    assert.equal(style['justify-content'], 'center')
    assert.equal(style['box-sizing'], 'border-box')
  }
  tabDom.window.close()
  assert.match(css, /\.stage__canvas canvas[,{]/, 'Native canvas sizing must survive H5 compilation')
  assert.match(css, /\.signature input[,{]/, 'Native input sizing must survive H5 compilation')
  for (const tag of ['button', 'taro-button-core']) for (const kind of ['primary', 'secondary']) {
    for (const state of ['normal', 'disabled', 'pressed']) {
      const disabled = state === 'disabled'
      // Load the framework stylesheet last, matching late custom-element injection.
      const dom = new JSDOM(`<div class="page"><${tag} class="${kind}-button ${state === 'pressed' ? 'is-pressed' : ''}" ${disabled ? 'disabled' : ''}><span class="action-label">保存图片</span></${tag}></div>`)
      const button = dom.window.document.querySelector(tag)
      const styles = (css + '\n' + taroCss).replace(/:active/g, '.is-pressed')
      const style = cascade(button, styles)
      const label = cascade(button.firstElementChild, styles)
      const a = luminance(rgb(label.color || style.color)), b = luminance(rgb(style['background-color']))
      const contrast = (Math.max(a, b) + .05) / (Math.min(a, b) + .05)
      assert.ok(contrast >= 4.5, `${kind}, disabled=${disabled}: contrast ${contrast}`)
      assert.equal(style.display, 'flex')
      assert.equal(style.height, 'auto')
      report.buttons.push({ tag, kind, state, color: label.color || style.color, background: style['background-color'], contrast: +contrast.toFixed(2) })
      dom.window.close()
    }
  }
  for (const vase of VASE_OPTIONS) {
    const g = vaseGeometry(vase.id)
    for (let i = 0; i < 12; i++) assert.ok(Math.abs(slotFor(i, 12).x * 5) < g.neckRadius - 3, `${vase.id}: stem ${i} outside neck`)
  }
  for (const [vaseId, moodId, count] of [
    ['none', 'blush', 3], ['pinkRound', 'blush', 3], ['celadon', 'mint', 1], ['glassJar', 'cream', 6],
    ['blueBowl', 'night', 12], ['pinkRound', 'lavender', 12], ['pinkRound', 'coral', 3]
  ]) {
    const bouquet = { id: 'test123', version: 1, creatorName: count === 12 ? '愿每个平凡的日子都开满温柔的花朵' : '小满', vaseId, greenId: 'eucalyptus', moodId, createdAt: 0, updatedAt: 0,
      flowers: Array.from({ length: count }, (_, i) => ({ id: `flower${i}`, flowerId: FLOWER_OPTIONS[i % 8].id, slotIndex: i, contributorName: '小满', blessing: count > 3 ? '愿你被温柔的事包围，日日有花，岁岁欢喜。' : '', createdAt: 0 })) }
    const data = await renderBouquetPoster(bouquet)
    const filename = `${vaseId}-${moodId}-${count}.png`
    fs.writeFileSync(path.join(out, filename), Buffer.from(data.split(',')[1], 'base64'))
    const image = await loadImage(Buffer.from(data.split(',')[1], 'base64'))
    assert.equal(image.width, 1080); assert.equal(image.height, 1440)
    const canvas = createCanvas(1080, 1440), ctx = canvas.getContext('2d'); ctx.drawImage(image, 0, 0)
    const pixels = ctx.getImageData(80, 60, 920, 120).data
    const mood = MOOD_OPTIONS.find(m => m.id === moodId)
    const ink = mood.ink.match(/[a-f0-9]{2}/gi).map(v => parseInt(v, 16))
    let inkPixels = 0
    for (let i = 0; i < pixels.length; i += 4) if (ink.every((c, j) => Math.abs(pixels[i + j] - c) < 30)) inkPixels++
    assert.ok(inkPixels > 300, `${filename}: header text not painted`)
    report.posters.push({ filename, width: image.width, height: image.height, inkPixels })
  }
  fs.writeFileSync(path.join(out, 'report.json'), JSON.stringify(report, null, 2))
  console.log(JSON.stringify(report, null, 2))
}
main().catch(error => { console.error(error); process.exitCode = 1 })
