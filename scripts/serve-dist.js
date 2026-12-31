const http = require('http')
const fs = require('fs')
const path = require('path')

const root = path.resolve(__dirname, '..', 'dist')
const port = Number(process.env.PORT || 5178)
const types = { '.html': 'text/html; charset=utf-8', '.js': 'application/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png' }

types['.jpg'] = 'image/jpeg'
types['.webp'] = 'image/webp'
http.createServer((request, response) => {
  let pathname = decodeURIComponent((request.url || '/').split('?')[0])
  if (pathname === '/') pathname = '/index.html'
  const file = path.join(root, pathname)
  if (!file.startsWith(root) || !fs.existsSync(file) || !fs.statSync(file).isFile()) {
    response.writeHead(404)
    response.end()
    return
  }
  response.writeHead(200, { 'content-type': types[path.extname(file)] || 'application/octet-stream' })
  fs.createReadStream(file).pipe(response)
}).listen(port, '127.0.0.1', () => console.log(`Serving dist at http://127.0.0.1:${port}/`))
