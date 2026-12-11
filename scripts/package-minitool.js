const fs = require('fs')
const path = require('path')
const archiver = require('archiver')
const { execFileSync } = require('child_process')

const root = path.resolve(__dirname, '..')
const dist = path.join(root, 'dist')
const outDir = path.join(root, 'release')
const outFile = path.join(outDir, 'watercolor-bouquet-minitool.zip')
const allowed = new Set(['.html', '.css', '.js', '.png', '.jpg', '.jpeg', '.gif', '.webp', '.svg', '.woff', '.woff2', '.json'])

if (!fs.existsSync(path.join(dist, 'index.html'))) {
  console.error('dist/index.html not found. Run npm run build:h5 first.')
  process.exit(1)
}

// Validate before opening the output, so a failed audit preserves the last ZIP.
execFileSync(process.execPath, [path.join(__dirname, 'audit-minitool.cjs')], { stdio: 'inherit' })
const files = fs.readdirSync(dist, { recursive: true }).map(String).filter(file => fs.statSync(path.join(dist, file)).isFile() && !file.endsWith('.LICENSE.txt'))
for (const file of files) {
  if (!allowed.has(path.extname(file).toLowerCase())) throw new Error(`Unsupported file type in dist: ${file}`)
}
fs.mkdirSync(outDir, { recursive: true })
const output = fs.createWriteStream(outFile)
const archive = archiver('zip', { zlib: { level: 9 } })

output.on('close', () => {
  if (archive.pointer() > 10 * 1024 * 1024) {
    fs.unlinkSync(outFile)
    console.error('ZIP exceeds the 10 MiB limit; oversized output removed.')
    process.exitCode = 1
  } else console.log(`${outFile} (${archive.pointer()} bytes)`)
})
archive.on('error', error => { throw error })
archive.pipe(output)
for (const file of files.sort()) archive.file(path.join(dist, file), { name: file.replace(/\\/g, '/') })

archive.finalize()
