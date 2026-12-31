const fs = require('fs')
const path = require('path')
const archiver = require('archiver')
const { execFileSync } = require('child_process')
const { createHash } = require('node:crypto')
const { pipeline } = require('node:stream/promises')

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
const skill = path.join(root, '.codex/minitool-zip-builder')
function audit(target) {
  const log = execFileSync(process.execPath, [path.join(skill, 'scripts/audit_artifact.mjs'), target], { encoding: 'utf8' })
  process.stdout.write(log)
  return (log.match(/^WARN:/gm) || []).length
}

async function pack() {
  const stamp = process.pid + '-' + Date.now()
  const staged = path.join(outDir, '.bouquet-' + stamp + '.zip')
  const summary = path.join(outDir, '.summary-' + stamp + '.json')
  const version = fs.readFileSync(path.join(skill, 'SKILL.md'), 'utf8').match(/version:\s*"([^"]+)"/)
  let warnings = audit(dist)
  let uncompressedBytes = 0
  try {
    const archive = archiver('zip', { zlib: { level: 9 } })
    const finish = pipeline(archive, fs.createWriteStream(staged, { flags: 'wx' }))
    for (const file of files.sort()) {
      const content = fs.readFileSync(path.join(dist, file))
      uncompressedBytes += content.length
      archive.append(content, { name: file.replace(/\\/g, '/'), date: fs.statSync(path.join(dist, file)).mtime })
    }
    await Promise.all([finish, archive.finalize()])
    warnings += audit(staged)
    const bytes = fs.readFileSync(staged)
    if (bytes.length !== archive.pointer()) throw new Error('Incomplete ZIP write')
    const details = {
      zip: path.relative(root, outFile).replace(/\\/g, '/'),
      bytes: bytes.length, sha256: createHash('sha256').update(bytes).digest('hex'),
      files: files.length, uncompressedBytes, skillVersion: version?.[1], auditWarnings: warnings
    }
    fs.writeFileSync(summary, JSON.stringify(details, null, 2) + '\n', { flag: 'wx' })
    fs.renameSync(staged, outFile)
    fs.renameSync(summary, path.join(outDir, 'packaging-summary.json'))
    console.log(outFile + ' (' + bytes.length + ' bytes), SHA-256 ' + details.sha256)
  } finally {
    for (const file of [summary, staged]) if (fs.existsSync(file)) fs.unlinkSync(file)
  }
}

pack().catch(error => { console.error(error); process.exitCode = 1 })
