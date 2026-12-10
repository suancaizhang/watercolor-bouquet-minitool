const fs = require('fs')
const path = require('path')
const archiver = require('archiver')

const root = path.resolve(__dirname, '..')
const dist = path.join(root, 'dist')
const outDir = path.join(root, 'release')
const outFile = path.join(outDir, 'watercolor-bouquet-minitool.zip')
const allowed = new Set(['.html', '.css', '.js', '.png', '.jpg', '.jpeg', '.gif', '.webp', '.svg', '.woff', '.woff2', '.json'])

if (!fs.existsSync(path.join(dist, 'index.html'))) {
  console.error('dist/index.html not found. Run npm run build:h5 first.')
  process.exit(1)
}

fs.mkdirSync(outDir, { recursive: true })
const output = fs.createWriteStream(outFile)
const archive = archiver('zip', { zlib: { level: 9 } })

output.on('close', () => console.log(`${outFile} (${archive.pointer()} bytes)`))
archive.on('error', error => { throw error })
archive.pipe(output)
archive.glob('**/*', {
  cwd: dist,
  nodir: true,
  ignore: ['**/*.map', '**/*.LICENSE.txt', '**/.DS_Store']
}, {})

for (const file of fs.readdirSync(dist, { recursive: true })) {
  const full = path.join(dist, String(file))
  if (fs.statSync(full).isFile() && !String(file).endsWith('.LICENSE.txt') && !allowed.has(path.extname(full).toLowerCase())) {
    console.error(`Unsupported file type in dist: ${file}`)
    process.exit(1)
  }
}

archive.finalize()
