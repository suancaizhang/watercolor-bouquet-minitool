// Deterministic checks for this offline artifact; manual API/CSS review remains necessary.
const fs = require('fs')
const path = require('path')
const assert = require('assert/strict')
const acorn = require('acorn')
const postcss = require('postcss')
const { JSDOM } = require('jsdom')
const root = path.resolve(__dirname, '../dist')
const allowed = new Set(['.html', '.css', '.js', '.png', '.jpg', '.jpeg', '.gif', '.webp', '.svg', '.woff', '.woff2', '.json'])
const files = fs.readdirSync(root, { recursive: true }).map(String).filter(file => fs.statSync(path.join(root, file)).isFile() && !file.endsWith('.LICENSE.txt'))
const included = new Set(files.map(file => file.replace(/\\/g, '/')))
assert.deepEqual(files.filter(file => path.extname(file) === '.html'), ['index.html'])
for (const file of files) assert(allowed.has(path.extname(file)), `Unsupported artifact: ${file}`)
function resource(ref, owner) {
  if (ref.startsWith('data:image/') || ref.startsWith('#')) return
  assert(!/^(?:[a-z]+:|\/)/i.test(ref), `Non-local resource ${ref} in ${owner}`)
  const resolved = path.posix.normalize(path.posix.join(path.posix.dirname(owner), ref.split(/[?#]/)[0]))
  assert(included.has(resolved), `Missing resource ${resolved} from ${owner}`)
}
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8')
const doc = new JSDOM(html).window.document
assert(/<!doctype html>/i.test(html))
assert(doc.querySelector('meta[name="viewport"]').content.includes('viewport-fit=cover'))
assert(!doc.querySelector('base, iframe, object, meta[http-equiv="Content-Security-Policy"], a[download], [target="_blank"]'))
for (const script of doc.querySelectorAll('script')) {
  assert(script.src && !script.textContent.trim(), 'Inline script')
  assert(!script.type || script.type === 'text/javascript', 'Non-classic script')
}
for (const el of doc.querySelectorAll('*')) for (const attr of el.attributes) {
  assert(!/^on/i.test(attr.name), `Inline handler ${attr.name}`)
  assert(!/^javascript:/i.test(attr.value), 'JavaScript URL')
  if (['src', 'href'].includes(attr.name)) resource(attr.value, 'index.html')
}
assert(doc.querySelector('.boot').textContent.includes('重新打开'), 'Missing static startup fallback')
const blocked = new Set(['localStorage', 'sessionStorage', 'indexedDB', 'XMLHttpRequest', 'WebSocket', 'EventSource',
  'RTCPeerConnection', 'WebAssembly', 'SharedWorker', 'Worker', 'serviceWorker', 'geolocation', 'clipboard'])
let assetReferences = 0
function walk(node) {
  if (!node || typeof node !== 'object') return
  if (node.type === 'Identifier') assert(!blocked.has(node.name), `Prohibited API residue ${node.name}`)
  if ((node.type === 'CallExpression' || node.type === 'NewExpression') && node.callee.type === 'Identifier') {
    assert(!['fetch', 'eval', 'Function'].includes(node.callee.name), `Prohibited call ${node.callee.name}`)
  }
  if (node.type === 'Literal' && typeof node.value === 'string' && /^(?:\.\/)?static\//.test(node.value)) {
    resource(node.value, 'index.html'); assetReferences++
  }
  for (const value of Object.values(node)) {
    if (Array.isArray(value)) value.forEach(walk)
    else if (value && typeof value === 'object') walk(value)
  }
}
for (const file of files.filter(file => file.endsWith('.js'))) {
  const source = fs.readFileSync(path.join(root, file), 'utf8')
  walk(acorn.parse(source, { ecmaVersion: 2017, sourceType: 'script' }))
  assert(!/document\.cookie|navigator\.(?:bluetooth|usb|hid|serial|credentials|locks|getBattery)|window\.(?:open|prompt)\s*\(/.test(source), `Prohibited residue in ${file}`)
}
assert(assetReferences >= 15, 'Expected all bundled flower, vase and green images')
for (const file of files.filter(file => file.endsWith('.css'))) {
  const css = fs.readFileSync(path.join(root, file), 'utf8')
  const sheet = postcss.parse(css)
  sheet.walkAtRules('import', () => assert.fail('CSS imports require separate audit'))
  sheet.walkDecls(decl => {
    assert(!['inset', 'gap', 'row-gap', 'column-gap', 'aspect-ratio'].includes(decl.prop), `Modern CSS needs baseline review: ${decl.prop}`)
    for (const match of decl.value.matchAll(/url\(\s*['"]?([^'"\)]+)['"]?\s*\)/g)) resource(match[1], file.replace(/\\/g, '/'))
  })
}
for (const file of files.filter(file => /\.(?:html|css|js|json)$/.test(file))) {
  const source = fs.readFileSync(path.join(root, file), 'utf8')
  for (const match of source.matchAll(/data:[^\s'"<>]*?;base64,([A-Za-z0-9+/=]+)/g)) {
    assert(Buffer.from(match[1], 'base64').length <= 1024 * 1024, `Oversized base64 in ${file}`)
  }
}
console.log(`PASS: ${files.length} files; root entry, local resources, classic ES2017, API residue, CSS baseline and base64 checks. ${assetReferences} bundled image references.`)
