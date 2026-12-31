// Local browser playground; does not alter the audited mini-tool artifact.
const http = require('http')
const fs = require('fs')
const path = require('path')
const withPreview = require('./preview-markup.cjs')
const root = path.resolve(__dirname, '../dist')
const port = Number(process.env.PORT || 5178)
const types = { '.html': 'text/html; charset=utf-8', '.js': 'application/javascript; charset=utf-8', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml' }
types['.jpg'] = 'image/jpeg'
types['.webp'] = 'image/webp'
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
    return res.end(withPreview(fs.readFileSync(file, 'utf8'), '<script src="/__preview/sdk.js"></script>'))
  }
  fs.createReadStream(file).pipe(res)
}).listen(port, '127.0.0.1', () => console.log(`H5 playground: http://127.0.0.1:${port}/ (mock SDK, not device verification)`))
