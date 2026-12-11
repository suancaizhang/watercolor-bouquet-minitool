// Contract regression tests using an injected SDK, not device acceptance tests.
const assert = require('assert/strict')
const fs = require('fs')
const ts = require('typescript')
require.extensions['.ts'] = (module, file) => module._compile(ts.transpileModule(fs.readFileSync(file, 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2017, esModuleInterop: true }
}).outputText, file)
require.extensions['.png'] = (module, file) => { module.exports = file }
const api = require('../src/services/xhsPlatform.ts')
const store = require('../src/services/bouquetStore.ts')
const image = 'data:image/png;base64,aGVsbG8='
let checks = 0
async function test(name, run) { await run(); checks++; console.log(`PASS ${name}`) }
function sdk(methods, version = 9560000) {
  global.window = { xhs: { launchOptions: { miniToolEnv: { buildVersion: version } }, miniTool: methods } }
}
async function main() {
  const noteBouquet = { creatorName: '很长的昵称🌸'.repeat(8), flowers: [{ flowerId: 'daisy' }] }
  await test('Post note carries local poster, bounded title and editable text', async () => {
    sdk({ writeTempFile: async () => ({ filePath: 'xhsfile://note.png' }), postNote: async options => {
      assert.equal(options.pageType, 'photo_publish')
      assert.deepEqual(options.mediaInfo, { image_resources: [{ url: 'xhsfile://note.png' }] })
      assert.equal(Array.from(options.title).length, 20)
      assert(Array.from(options.content).length <= 1000)
      assert(options.content.includes('白雏菊'))
      return { errMsg: 'postNote:ok' }
    } })
    await api.postBouquetNote(noteBouquet, image)
  })
  await test('Post note falls back to Data URI without temporary file support', async () => {
    sdk({ writeTempFile: async () => { throw Error('unavailable') }, postNote: async options => {
      assert.equal(options.mediaInfo.image_resources[0].url, image)
      return { errMsg: 'postNote:ok' }
    } })
    await api.postBouquetNote(noteBouquet, image)
  })
  await test('Post note rejects unsupported runtime and invalid media', async () => {
    sdk({})
    await assert.rejects(api.postBouquetNote(noteBouquet, image), /不支持发笔记/)
    sdk({ postNote: async () => assert.fail('Invalid media must not reach bridge') })
    await assert.rejects(api.postBouquetNote(noteBouquet, 'https://example.com/a.png'), /格式/)
  })
  await test('Post note handles cancellation and resolved failure without claiming published', async () => {
    sdk({ postNote: async () => { throw { errMsg: 'postNote:fail cancel' } } })
    await assert.rejects(api.postBouquetNote(noteBouquet, image), /已取消/)
    sdk({ postNote: async () => ({ errMsg: 'postNote:fail' }) })
    await assert.rejects(api.postBouquetNote(noteBouquet, image), /无法打开/)
  })
  await test('Unified media: item success and native temporary path', async () => {
    sdk({
      writeTempFile: async () => ({ filePath: 'xhsfile://poster.png' }),
      saveMediaToPhotosAlbum: async options => {
        assert.deepEqual(options, { items: [{ type: 'image', filePath: 'xhsfile://poster.png' }] })
        return { errMsg: 'saveMediaToPhotosAlbum:ok', results: [{ index: 0, errCode: 0 }] }
      },
      saveImageToPhotosAlbum: async () => assert.fail('Must prefer unified API')
    })
    await api.saveImageToAlbum(image)
  })
  await test('Unified media: resolved batch with failed item is rejected, no duplicate fallback save', async () => {
    sdk({ saveMediaToPhotosAlbum: async () => ({ errMsg: 'saveMediaToPhotosAlbum:ok', results: [{ index: 0, errCode: 15101 }] }),
      saveImageToPhotosAlbum: async () => assert.fail('Must not repeat a failed save') })
    await assert.rejects(api.saveImageToAlbum(image), error => error.code === 15101)
  })
  await test('Unified media: missing results must not report success', async () => {
    sdk({ saveMediaToPhotosAlbum: async () => ({ errMsg: 'saveMediaToPhotosAlbum:ok' }) })
    await assert.rejects(api.saveImageToAlbum(image), /保存失败/)
  })
  await test('Album denial has actionable message', async () => {
    sdk({ saveMediaToPhotosAlbum: async () => { throw { errCode: 20001 } } })
    await assert.rejects(api.saveImageToAlbum(image), /相册权限/)
  })
  await test('Legacy version: Data URI fallback after temporary file failure', async () => {
    sdk({ writeTempFile: async () => { throw Error('temporary file unavailable') },
      saveMediaToPhotosAlbum: async () => assert.fail('Too old for unified API'),
      saveImageToPhotosAlbum: async options => { assert.equal(options.filePath, image); return { errMsg: 'saveImageToPhotosAlbum:ok' } }
    }, 9530000)
    await api.saveImageToAlbum(image)
  })
  await test('Reject invalid image and unsupported/unknown client', async () => {
    await assert.rejects(api.saveImageToAlbum('https://example.com/photo.png'), /格式/)
    sdk({}, 0)
    await assert.rejects(api.saveImageToAlbum(image), /小红书 App/)
    await assert.rejects(api.setContainerStorage('test', {}), /升级/)
  })
  await test('Safe area uses capsule; hidden and obsolete buttons ignored', async () => {
    sdk({ getWindowInfo: async () => ({ windowHeight: 800, safeArea: { top: 24, bottom: 780 }, menuButtons: {
      capsule: { width: 100, height: 32, bottom: 64 }, back: { width: 30, height: 30, bottom: 90 },
      share: { width: 0, height: 0, bottom: 900 }
    } }) })
    assert.deepEqual(await api.getLayoutInsets(), { top: 64, bottom: 20 })
    sdk({ getWindowInfo: async () => ({ windowHeight: 800, safeArea: { top: 24, bottom: 800 }, menuButtons: {
      capsule: null, back: { width: 30, height: 30, bottom: 60 }, share: { width: 0, height: 0, bottom: 900 }
    } }) })
    assert.deepEqual(await api.getLayoutInsets(), { top: 60, bottom: 0 })
  })
  await test('Native storage creates/restores/contributes up to 12 flowers', async () => {
    const data = new Map()
    sdk({ setStorage: async options => { data.set(options.key, options.data); return { errMsg: 'setStorage:ok' } },
      getStorage: async options => ({ errMsg: 'getStorage:ok', data: data.get(options.key) || null }) })
    const bouquet = await store.createBouquet({ creatorName: '小花', flowerIds: ['daisy'], vaseId: 'pinkRound', greenId: 'none', moodId: 'blush' })
    assert.equal((await store.getLatestBouquet()).id, bouquet.id)
    for (let i = 1; i < 12; i++) await store.addFlowerToBouquet(bouquet.id, { flowerId: 'rose', contributorName: '朋友', blessing: '开心' })
    const result = await store.getBouquetById(bouquet.id)
    assert.equal(result.flowers.length, 12)
    assert.equal(new Set(result.flowers.map(item => item.slotIndex)).size, 12)
    await assert.rejects(store.addFlowerToBouquet(bouquet.id, { flowerId: 'rose', contributorName: '朋友', blessing: '' }), /满 12/)
  })
  console.log(`${checks} platform contract checks passed (mock SDK; not simulator/device verification).`)
}
main().catch(error => { console.error(error); process.exitCode = 1 })
