// Local browser playground; does not alter the audited mini-tool artifact.
const http = require('http')
const fs = require('fs')
const path = require('path')
const root = path.resolve(__dirname, '../dist')
const port = Number(process.env.PORT || 5178)
const types = { '.html': 'text/html; charset=utf-8', '.js': 'application/javascript; charset=utf-8', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml' }
http.createServer((req, res) => {
  res.setHeader('Cache-Control', 'no-store')
  let pathname
  try { pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname) }
  catch { res.writeHead(400); return res.end('Invalid path') }
  if (pathname === '/__preview/sdk.js') {
    res.setHeader('Content-Type', types['.js'])
    return res.end(fs.readFileSync(path.join(__dirname, 'preview-browser-sdk.js')))
  }
  const file = path.resolve(root, '.' + (pathname === '/' ? '/index.html' : pathname))
  if (!file.startsWith(root + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) {
    res.writeHead(404); return res.end('Not found')
  }
  res.setHeader('Content-Type', types[path.extname(file)] || 'application/octet-stream')
  if (file === path.join(root, 'index.html')) {
    const banner = '<div style="padding:8px 12px;background:#f6e9dc;color:#704052;text-align:center;font:12px/1.5 sans-serif">H5 试玩版 · 数据存在本浏览器 · 保存会下载 PNG · 分享仅预览</div>'
    return res.end(fs.readFileSync(file, 'utf8').replace('<head>', '<head><script src="/__preview/sdk.js"></script>').replace('<body>', '<body>' + banner))
  }
  fs.createReadStream(file).pipe(res)
}).listen(port, '127.0.0.1', () => console.log(`H5 playground: http://127.0.0.1:${port}/ (mock SDK, not device verification)`))
