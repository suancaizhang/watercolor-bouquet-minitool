import { spawn } from 'node:child_process'
import { writeFileSync } from 'node:fs'
import { resolve } from 'node:path'

const chrome = process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe'
const url = process.argv[2] || 'http://127.0.0.1:5178/'
const out = process.argv[3] || '.tmp/shot.png'
const actions = process.argv[4] || ''
const port = 9333 + Math.floor(Math.random() * 400)
const proc = spawn(chrome, ['--headless=new', '--disable-gpu', `--remote-debugging-port=${port}`, `--user-data-dir=${resolve('.tmp/cdp-profile-' + port)}`, 'about:blank'], { stdio: 'ignore' })
const sleep = ms => new Promise(r => setTimeout(r, ms))

let target
for (let i = 0; i < 50 && !target; i++) {
  await sleep(200)
  try { target = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find(t => t.type === 'page') } catch {}
}
const ws = new WebSocket(target.webSocketDebuggerUrl)
await new Promise(r => ws.addEventListener('open', r))
let id = 0
const pending = new Map()
ws.addEventListener('message', e => { const m = JSON.parse(e.data); if (pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id) } })
const send = (method, params = {}) => new Promise(r => { const n = ++id; pending.set(n, r); ws.send(JSON.stringify({ id: n, method, params })) })
const evaluate = async expression => {
  const response = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true })
  if (response.error || response.result?.exceptionDetails) console.log('EVAL ERROR', JSON.stringify(response.error || response.result.exceptionDetails).slice(0, 800))
  return response.result?.result || {}
}

await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true })
await send('Page.enable')
await send('Runtime.enable')
await send('Page.addScriptToEvaluateOnNewDocument', { source: `
  (function(){
    var store = JSON.parse(sessionStorage.getItem('__mockStore') || '{}');
    var persist = function(){ sessionStorage.setItem('__mockStore', JSON.stringify(store)) };
    window.__shared = [];
    window.xhs = { launchOptions: { miniToolEnv: { buildVersion: '9560001' } }, miniTool: {
      setStorage: function(o){ store[o.key] = o.data; persist(); return Promise.resolve({ errMsg: 'setStorage:ok' }) },
      getStorage: function(o){ return Promise.resolve({ errMsg: 'getStorage:ok', data: Object.prototype.hasOwnProperty.call(store, o.key) ? store[o.key] : null }) },
      share: function(o){ window.__shared.push(o); return Promise.resolve({ errMsg: 'share:ok' }) },
      writeTempFile: function(o){ window.__poster = o.data; return Promise.resolve({ errMsg: 'writeTempFile:ok', filePath: 'xhsfile://tmp/poster.png' }) },
      saveImageToPhotosAlbum: function(o){ window.__saved = o.filePath; return Promise.resolve({ errMsg: 'saveImageToPhotosAlbum:ok' }) }
    } };
  })();` })
await send('Page.navigate', { url })
await sleep(2500)
if (actions) {
  const result = await evaluate(`(async () => { ${actions} })()`)
  console.log(JSON.stringify(result.value ?? result.description ?? result))
  await sleep(1200)
}
const metrics = await evaluate(`JSON.stringify({ inner: innerWidth, scroll: document.documentElement.scrollWidth, rootFont: getComputedStyle(document.documentElement).fontSize, wide: Array.from(document.querySelectorAll('body *')).filter(e => e.getBoundingClientRect().right > innerWidth + 1 && !e.closest('.stage')).slice(0, 8).map(e => e.className + ':' + Math.round(e.getBoundingClientRect().right)) })`)
console.log(metrics.value)
const height = (await evaluate(`Math.max(document.documentElement.scrollHeight, ...Array.from(document.querySelectorAll('.page, .taro_page, .taro_router, #app')).map(e => e.scrollHeight))`)).value || 844
await send('Emulation.setDeviceMetricsOverride', { width: 390, height: Math.min(height + 20, 2600), deviceScaleFactor: 2, mobile: true })
await sleep(400)
const shot = await send('Page.captureScreenshot', { format: 'png' })
writeFileSync(out, Buffer.from(shot.result.data, 'base64'))
console.log('saved', out, height)
ws.close()
proc.kill()
process.exit(0)
