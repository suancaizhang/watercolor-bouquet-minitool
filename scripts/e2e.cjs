const { spawn } = require('node:child_process')
const { resolve } = require('node:path')
const fs = require('node:fs')

const chrome = process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe'
const port = 9470 + Math.floor(Math.random() * 100)
const profile = resolve('.tmp/e2e-profile-' + port)
const server = spawn(process.execPath, ['scripts/preview-h5.cjs'], { stdio: 'ignore' })
const sleep = ms => new Promise(r => setTimeout(r, ms))
let browser
;(async () => {
try {
  await sleep(1200)
  browser = spawn(chrome, ['--headless=new', '--disable-gpu', '--no-sandbox', `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, 'about:blank'], { stdio: 'ignore' })
  let target
  for (let i = 0; i < 60 && !target; i++) {
    await sleep(200)
    try { target = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find(t => t.type === 'page') } catch {}
  }
  if (!target) throw new Error('Chrome CDP 未启动，请设置 CHROME 环境变量')
  const ws = new WebSocket(target.webSocketDebuggerUrl)
  await new Promise(r => ws.addEventListener('open', r))
  let id = 0; const pending = new Map()
  ws.addEventListener('message', e => { const m = JSON.parse(e.data); if (pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id) } })
  const send = (method, params = {}) => new Promise(r => { const n = ++id; pending.set(n, r); ws.send(JSON.stringify({ id: n, method, params })) })
  const evaluate = async expression => {
    const result = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true })
    if (result.result?.exceptionDetails) throw new Error(result.result.exceptionDetails.text || '页面执行失败')
    return result.result?.result?.value
  }
  await send('Page.enable'); await send('Runtime.enable')
  await send('Page.addScriptToEvaluateOnNewDocument', { source: `
    (() => { const store = {}; window.__shared=[]; window.__saved=[]; window.__notes=[];
      window.xhs={launchOptions:{miniToolEnv:{buildVersion:'9560000'}},miniTool:{
        setStorage: async o => (store[o.key]=o.data,{errMsg:'setStorage:ok'}),
        getStorage: async o => ({errMsg:'getStorage:ok',data:Object.prototype.hasOwnProperty.call(store,o.key)?store[o.key]:null}),
        writeTempFile: async o => { window.__poster=o.data; return {filePath:'xhsfile://e2e/poster.png'} },
        saveMediaToPhotosAlbum: async o => { window.__saved.push(o); return {errMsg:'saveMediaToPhotosAlbum:ok',results:[{index:0,errCode:0}]} },
        saveImageToPhotosAlbum: async o => { window.__saved.push(o); return {errMsg:'saveImageToPhotosAlbum:ok'} },
        share: async o => { window.__shared.push(o); return {errMsg:'share:ok'} },
        postNote: async o => { window.__notes.push(o); return {errMsg:'postNote:ok'} }
      }} })();` })
  await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true })
  await send('Page.navigate', { url: 'http://127.0.0.1:5178/' }); await sleep(2200)
  const step = async (name, expression) => { const ok = await evaluate(expression); if (!ok) throw new Error(`E2E失败：${name}`); console.log(`PASS ${name}`) }
  await step('首页显示制作按钮', `document.body.innerText.includes('制作我的花束')`)
  await step('输入框存在', `!!document.querySelector('input[aria-label="为这束花署名"]')`)
  await evaluate(`document.querySelector('input[aria-label="为这束花署名"]').focus()`)
  await send('Input.insertText', { text: '小红' })
  await step('输入署名', `document.querySelector('input[aria-label="为这束花署名"]').value==='小红'`)
  await step('创建花束', `(()=>{const b=[...document.querySelectorAll('button')].find(e=>e.innerText.includes('制作我的花束')); b.click(); return true})()`)
  await sleep(900)
  await step('进入完成页', `(() => { const title = document.querySelector('.result-title'); return document.body.innerText.includes('花束完成啦') && !!title && title.innerText.includes('小红') && title.innerText.includes('的花束') })()`)
  await step('保存按钮可用', `![...document.querySelectorAll('button')].find(e=>e.innerText.includes('保存图片')).disabled`)
  await step('重新制作回到首页', `(()=>{const e=[...document.querySelectorAll('*')].find(e=>e.innerText==='重新做一束'); if(!e)return false;e.click();return true})()`)
  await sleep(300)
  await step('重新制作状态清空', `document.body.innerText.includes('制作我的花束') && !document.body.innerText.includes('花束完成啦')`)
  ws.close()
} finally {
  if (browser) browser.kill(); if (server) server.kill();
  try { fs.rmSync(profile, { recursive: true, force: true }) } catch {}
}
})().catch(error => { console.error(error.stack || error); process.exitCode = 1 })
