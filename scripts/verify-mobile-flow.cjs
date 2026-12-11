const fs = require('fs')
const Module = require('module')
const ts = require('typescript')
const assert = require('assert/strict')
const { JSDOM } = require('jsdom')
const dom = new JSDOM('<div id="root"></div>', { url: 'http://localhost/' })
global.getComputedStyle = dom.window.getComputedStyle; global.Element = dom.window.Element; global.window = dom.window; global.document = dom.window.document; global.navigator = dom.window.navigator
global.IS_REACT_ACT_ENVIRONMENT = true
const React = require('react')
const { act } = React
const { createRoot } = require('react-dom/client')
for (const ext of ['.ts', '.tsx']) require.extensions[ext] = (m, filename) => m._compile(ts.transpileModule(fs.readFileSync(filename, 'utf8'), {compilerOptions:{module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true,target:ts.ScriptTarget.ES2017}}).outputText, filename)
require.extensions['.scss'] = () => {}
require.extensions['.png'] = (m, f) => { m.exports = f }
const jsx = (tag) => React.forwardRef(({children, onInput, onConfirm, confirmType, maxlength, ...props},ref) => React.createElement(tag, {...props, ref, maxLength:maxlength, onInput: onInput ? e => onInput({detail:{value:e.target.value}}) : undefined},children))
const components = {View:jsx('div'),Text:jsx('span'),Button:jsx('button'),Input:jsx('input'),Textarea:jsx('textarea')}
let saved
const store = { getLatestBouquet:async()=>saved, getBouquetById:async()=>null, createBouquet:async input => (saved={id:'test',version:1,...input,createdAt:1,updatedAt:1,flowers:input.flowerIds.map((flowerId,slotIndex)=>({id:String(slotIndex),flowerId,slotIndex,contributorName:input.creatorName,blessing:'',createdAt:1}))})}
const platform = {getLayoutInsets:async()=>({top:80,bottom:24}),readQueryValue:async()=>null,checkTextSafety:async()=>({safe:true}),buildShareTitle:b=>b.creatorName+'的一束心意'}
const router = {params:{}}
const load = Module._load
Module._load = function(id,parent,...args) {
  if(id==='@tarojs/components') return components
  if(id==='@tarojs/taro') return {__esModule:true,default:{showToast(){},pageScrollTo(){}},useRouter:()=>router}
  if(id.endsWith('/BouquetStage')) return {__esModule:true,default:()=>React.createElement('div',{className:'stage'})}
  if(id.endsWith('/WatercolorArt')) return {FlowerArt:()=>null,GreenArt:()=>null,VaseArt:()=>null}
  if(id.endsWith('/posterGenerator')) return {renderBouquetPoster:async()=>''}
  if(id.endsWith('/bouquetStore')) return store
  if(id.endsWith('/xhsPlatform')) return platform
  return load.call(this,id,parent,...args)
}
const Page = require('../src/pages/index/index.tsx').default
const root=createRoot(document.getElementById('root'))
const click = async el => {assert.ok(el,'target exists');await act(async()=>el.dispatchEvent(new window.MouseEvent('click',{bubbles:true})))}
const byText = text => [...document.querySelectorAll('button,span')].find(e=>e.textContent===text)
;(async()=>{
  await act(async()=>root.render(React.createElement(Page)))
  assert.equal(document.querySelector('.page').style.getPropertyValue('--studio-top'),'88px')
  const sunflower=[...document.querySelectorAll('.asset-tile')].find(e=>e.getAttribute('aria-label').startsWith('向日葵'))
  assert.equal(sunflower.disabled,false)
  await click(sunflower)
  assert.ok(document.querySelector('[role=dialog]'))
  await click(byText('取消'))
  assert.equal(document.querySelector('[role=dialog]'),null)
  assert.equal(document.querySelectorAll('.selected-flower').length,3)
  await click(sunflower)
  await click([...document.querySelectorAll('.replacement-sheet button')].find(e=>e.textContent==='粉色牡丹'))
  assert.equal(document.querySelectorAll('.selected-flower').length,3)
  assert.ok(document.querySelector('.flower-selection__items').textContent.includes('向日葵'))
  assert.ok(!document.querySelector('.flower-selection__items').textContent.includes('粉色牡丹'))
  assert.equal(document.querySelector('.preview-toggle'),null)
  assert.equal(document.querySelector('.preview-dock--compact'),null, 'selection does not collapse preview')
  window.innerWidth=390
  const dock=document.querySelector('.preview-dock')
  let dockTop=-30
  dock.getBoundingClientRect=()=>({top:dockTop})
  await act(async()=>window.dispatchEvent(new window.Event('scroll')))
  assert.ok(document.querySelector('.preview-dock--compact'), 'page scroll collapses')
  const height=()=>parseFloat(document.querySelector('.page').style.getPropertyValue('--preview-height'))
  assert.equal(height(),199.68, 'height clamps to viewport minimum')
  await act(async()=>window.dispatchEvent(new window.Event('scroll')))
  assert.equal(height(),199.68, 'repeated scroll does not oscillate')
  dockTop=40
  await act(async()=>window.dispatchEvent(new window.Event('scroll')))
  assert.equal(height(),252, 'reverse scroll expands progressively')
  dockTop=92
  await act(async()=>document.querySelector('.material-panel').dispatchEvent(new window.Event('scroll')))
  assert.equal(height(),252, 'catalog scroll leaves preview unchanged')
  await act(async()=>window.dispatchEvent(new window.Event('scroll')))
  assert.equal(height(),300)
  assert.equal(document.querySelector('.preview-dock--compact'),null, 'return to top expands')
  await act(async()=>{const input=document.querySelector('input');input.value='张三';input.dispatchEvent(new window.Event('input',{bubbles:true}))})
  await click(document.querySelector('.controls .primary-button'))
  assert.ok(document.querySelector('.view-panel'))
  assert.equal(document.querySelectorAll('.view-panel__secondary button').length,2)
  await click(byText('花束心意 (1)'))
  assert.equal(document.querySelectorAll('.wish-list__item').length,1)
  assert.ok(document.querySelector('.wish-list').textContent.includes('张三 创建了这束花'))
  await act(async()=>root.unmount())
  console.log('PASS: inset offset, full-selection replacement/cancel, stable scroll-driven preview sizing, reverse scroll and catalog isolation, create flow, secondary actions and grouped initial flowers (React/jsdom; no device rendering).')
})().catch(e=>{console.error(e);process.exitCode=1})

