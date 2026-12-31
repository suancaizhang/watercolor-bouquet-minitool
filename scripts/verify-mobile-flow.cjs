// React state and accessibility checks. Rendering/geometry lives in verify-studio.
const fs = require('node:fs')
const Module = require('node:module')
const ts = require('typescript')
const assert = require('node:assert/strict')
const { JSDOM } = require('jsdom')
const dom = new JSDOM('<div id="root"></div>', { url: 'http://localhost/' })
global.window = dom.window
global.document = window.document
global.Element = window.Element
global.getComputedStyle = window.getComputedStyle
global.IS_REACT_ACT_ENVIRONMENT = true
const React = require('react')
const { act } = React
const { createRoot } = require('react-dom/client')
window.innerWidth = 390
window.innerHeight = 844
const values = new Map()
window.xhs = {
  launchOptions: { miniToolEnv: { buildVersion: 9560000 } },
  miniTool: {
    getStorage: async opt => ({ errMsg: 'getStorage:ok', data: values.get(opt.key) || null }),
    setStorage: async opt => { values.set(opt.key, opt.data); return { errMsg: 'setStorage:ok' } },
    getWindowInfo: async () => ({
      windowHeight: 844, safeArea: { top: 47, bottom: 820 },
      menuButtons: { capsule: { height: 28, width: 105, bottom: 80 } }
    })
  }
}
for (const ext of ['.ts', '.tsx']) require.extensions[ext] = (m, file) => m._compile(ts.transpileModule(fs.readFileSync(file, 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true, target: ts.ScriptTarget.ES2017 }
}).outputText, file)
require.extensions['.scss'] = () => {}
require.extensions['.png'] = require.extensions['.jpg'] = (m, f) => { m.exports = f }
const load = Module._load
Module._load = function (id, parent, ...args) {
  if (id === '@tarojs/taro') return { useRouter: () => ({ params: {} }) }
  if (id.endsWith('/BouquetStage')) return { __esModule: true, default: ({ onUndo, onInspire, design, line }) =>
    React.createElement('div', { className: 'stage', 'data-count': design.flowers.length },
      line, onUndo && React.createElement('button', { onClick: onUndo }, '撤销上次搭配'),
      onInspire && React.createElement('button', { onClick: onInspire }, '换一束')) }
  return load.call(this, id, parent, ...args)
}
const Page = require('../src/pages/index/index.tsx').default
const root = createRoot(document.querySelector('#root'))
const $ = s => document.querySelector(s)
const all = s => [...document.querySelectorAll(s)]
const button = text => all('button').find(e => e.textContent === text || e.getAttribute('aria-label') === text)
async function click(target) {
  const el = typeof target === 'string' ? button(target) : target
  assert.ok(el, 'Control missing: ' + target)
  assert(!el.disabled)
  await act(async () => el.click())
}
async function type(value, tag = 'input') {
  const field = $(tag)
  const set = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(field), 'value').set
  await act(async () => {
    set.call(field, value)
    field.dispatchEvent(new window.Event('input', { bubbles: true }))
  })
}
;(async () => {
  await act(async () => root.render(React.createElement(Page)))
  assert.equal($('.page').style.getPropertyValue('--safe-top'), '80px')
  assert.equal($('.page').style.getPropertyValue('--safe-bottom'), '24px')
  const sunflower = button('向日葵')
  sunflower.focus()
  await click(sunflower)
  assert.ok($('[role=dialog]'))
  assert.ok($('.page__scroll').hasAttribute('inert'))
  await click('取消')
  assert.equal($('[role=dialog]'), null)
  assert.equal(document.activeElement, sunflower)
  assert.equal(all('.selected-flower').length, 3)
  await click(sunflower)
  await click(all('.replacement-sheet button').find(e => e.textContent === '粉色牡丹'))
  assert.equal(all('.selected-flower').length, 3)
  assert.ok($('.flower-selection__items').textContent.includes('向日葵'))
  assert(!$('.flower-selection__items').textContent.includes('粉色牡丹'))
  await click('撤销上次搭配')
  assert.equal(button('粉色牡丹').getAttribute('aria-pressed'), 'true')
  const dock = $('.preview-dock')
  for (const node of [window, $('.material-panel'), $('.page__scroll')]) {
    await act(async () => node.dispatchEvent(new window.Event('scroll')))
    assert.equal($('.preview-dock'), dock)
    assert.equal($('.stage').dataset.count, '3')
  }
  await click('下一页花材')
  await click('大丽花')
  await click($('.replace-options button'))
  await click('上一页花材')
  await click('配花')
  await click($('.mobile-count'))
  await click($('.chosen-sheet [aria-label="移除大丽花"]'))
  await click('继续选花')
  await click('勿忘我')
  assert.equal($('.stage').dataset.count, '3')
  await click('制作我的花束')
  assert.equal(document.activeElement, $('input'))
  await type('张三')
  await click('写祝福')
  await type('愿你不负春光。', 'textarea')
  await click('写好了')
  await click('制作我的花束')
  assert.ok($('.view-panel'))
  assert.equal(all('.view-panel__secondary button').length, 2)
  await click($('.view-panel__links button'))
  assert.equal(all('.wish-list__item').length, 1)
  assert.match($('.wish-list').textContent, /张三.*愿你不负春光/)
  await click('关闭')
  await click('继续添花')
  await click('线条')
  await click('金鱼草')
  await type('明月')
  await click('写祝福')
  await type('每一天都快乐。', 'textarea')
  await click('写好了')
  await click($('.submit-line .primary-button'))
  assert.equal($('.stage').dataset.count, '4')
  await click($('.view-panel__links button'))
  assert.equal(all('.wish-list__item').length, 2)
  assert.match($('.wish-list').textContent, /明月.*每一天都快乐/)
  await click('关闭')
  await click('重新做一束')
  await click('换一束')
  await type('草稿')
  await click('我的花束')
  await click($('.card-thumb'))
  await click('返回搭配')
  assert.equal($('input').value, '草稿')
  assert.equal(button('向日葵').getAttribute('aria-pressed'), 'true')
  console.log('PASS: container insets, replacement/cancel/focus, undo, scroll isolation, paging, cross-category selection, signature validation, creator and contributor wishes, gallery draft restoration (React/jsdom).')
})().catch(e => { console.error(e); process.exitCode = 1 }).finally(async () => {
  await act(async () => root.unmount())
  window.close()
})

