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

const prefix = 'watercolor-bouquet:'
const indexKey = prefix + 'index'
const design = { creatorName: '小花', flowerIds: ['daisy'], vaseId: 'pinkRound', greenId: 'none', moodId: 'blush' }
const addition = { flowerId: 'rose', contributorName: '朋友', blessing: '开心' }
function memorySdk() {
  const data = new Map()
  const reads = []
  const writes = []
  const methods = {
    getStorage: async ({ key }) => {
      reads.push(key)
      return { errMsg: 'getStorage:ok', data: data.has(key) ? data.get(key) : '' }
    },
    setStorage: async ({ key, data: json }) => {
      writes.push(key)
      data.set(key, json)
      return { errMsg: 'setStorage:ok' }
    }
  }
  sdk(methods)
  return { methods, data, reads, writes, index: () => JSON.parse(data.get(indexKey)) }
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
  await test('Note editor rejects missing acknowledgements, nonzero codes and resolved cancellation', async () => {
    for (const answer of [undefined, {}, { errMsg: 'postNote:ok', errCode: 10001 }]) {
      sdk({ postNote: async () => answer })
      await assert.rejects(api.postBouquetNote(noteBouquet, image), /无法打开/)
    }
    sdk({ postNote: async () => ({ errMsg: 'postNote:fail user cancel' }) })
    await assert.rejects(api.postBouquetNote(noteBouquet, image), /已取消/)
  })
  await test('Old clients omit the optional note page type and ignore stale paths on failed writes', async () => {
    sdk({
      writeTempFile: async () => ({ errMsg: 'writeTempFile:fail', filePath: 'xhsfile://old.png' }),
      postNote: async options => {
        assert(!('pageType' in options))
        assert.equal(options.mediaInfo.image_resources[0].url, image)
        return { errMsg: 'postNote:ok' }
      }
    }, 9429999)
    await api.postBouquetNote(noteBouquet, image)
  })
  await test('Share payloads stay local and card shares carry no undeclared fields', async () => {
    const calls = []
    sdk({ share: async options => { calls.push(options); return { errMsg: 'share:ok' } } }, '9530001')
    await api.shareBouquetCard()
    await api.shareBouquetImage(image)
    await api.shareBouquetImage('xhsfile://poster.png')
    for (const invalid of ['', 'https://example.com/poster.png', 'file:///poster.png', 'data:image/png;base64,?']) {
      await assert.rejects(api.shareBouquetImage(invalid), /格式/)
    }
    assert.deepEqual(calls, [{ type: 'card' }, { type: 'image', image_resource: image }, { type: 'image', image_resource: 'xhsfile://poster.png' }])
    sdk({ share: async () => assert.fail('Unsupported version') }, 9529999)
    await assert.rejects(api.shareBouquetCard(), /9.53/)
  })
  await test('Share exposes both rejected and resolved failures without assuming delivery', async () => {
    for (const code of [15501, 15502, 15503]) {
      sdk({ share: async () => ({ errMsg: 'share:fail', errCode: code }) })
      await assert.rejects(api.shareBouquetImage(image), error => error.code === code)
    }
    for (const result of [undefined, {}, { errMsg: 'share:ok', errCode: 10001 }]) {
      sdk({ share: async () => result })
      await assert.rejects(api.shareBouquetCard(), /无法发起/)
    }
    sdk({ share: async () => ({ errMsg: 'share:cancel' }) })
    await assert.rejects(api.shareBouquetCard(), /取消/)
    sdk({ share: async () => { throw Error('user cancelled') } })
    await assert.rejects(api.shareBouquetImage(image), /取消/)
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
  await test('Album checks the batch first, requires exactly one result, and ignores stale paths', async () => {
    const success = { index: 0, errCode: 0 }
    sdk({
      writeTempFile: async () => ({ errMsg: 'writeTempFile:ok', errCode: 10001, filePath: 'xhsfile://stale' }),
      saveMediaToPhotosAlbum: async ({ items }) => {
        assert.equal(items[0].filePath, image)
        return { errMsg: 'saveMediaToPhotosAlbum:ok', errCode: 20001, results: [success] }
      }
    })
    await assert.rejects(api.saveImageToAlbum(image), error => error.code === 20001 && /相册权限/.test(error.message))
    for (const results of [[null], [success, success], [{ index: 1, errCode: 0 }], [{ index: 0 }]]) {
      sdk({ saveMediaToPhotosAlbum: async () => ({ errMsg: 'saveMediaToPhotosAlbum:ok', results }) })
      await assert.rejects(api.saveImageToAlbum(image), /保存失败/)
    }
    sdk({ saveImageToPhotosAlbum: async () => ({ errMsg: 'saveImageToPhotosAlbum:ok', errCode: 20001 }) }, 9530000)
    await assert.rejects(api.saveImageToAlbum(image), /相册权限/)
    sdk({ saveImageToPhotosAlbum: async () => ({ errMsg: 'saveImageToPhotosAlbum:cancel' }) }, 9530000)
    await assert.rejects(api.saveImageToAlbum(image), /已取消/)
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
  await test('Insets keep fractional logical pixels and reject broken native geometry', async () => {
    const info = { windowHeight: 801.5, safeArea: { top: 24.3, bottom: 781 }, statusBarHeight: 48, menuButtons: {
      capsule: { width: 60, height: 20, bottom: Infinity }, me: { width: 32, height: 30, bottom: 62.25 },
      back: { width: 32, height: 30, bottom: 900 }
    } }
    sdk({ getWindowInfo: async () => info })
    assert.deepEqual(await api.getLayoutInsets(), { top: 62.25, bottom: 20.5 })
    for (const invalid of [
      { errMsg: 'getWindowInfo:fail' }, { errCode: 10001 }, { windowHeight: NaN },
      { safeArea: { top: 60, bottom: 20 } }, { safeArea: { top: 10, bottom: 820 } }
    ]) {
      sdk({ getWindowInfo: async () => ({ ...info, ...invalid }) })
      assert.equal(await api.getLayoutInsets(), undefined)
    }
    sdk({ getWindowInfo: async () => info }, 9489999)
    assert.equal(await api.getLayoutInsets(), undefined)
  })
  await test('Version fallback validates integers, shares one launch read and retries after failure', async () => {
    for (const value of ['9.56', Infinity, '9560e3', true, '0', '09990000', '9007199254740999']) {
      sdk({}, value)
      assert.equal(await api.getClientVersion(), 0)
    }
    let calls = 0
    sdk({ getLaunchOptions: async () => {
      calls++
      return { errMsg: calls === 1 ? 'getLaunchOptions:fail' : 'getLaunchOptions:ok', miniToolEnv: { buildVersion: '9462004' } }
    } }, 'bad')
    window.xhs.launchOptions.query = { bouquetId: 'abcdef' }
    assert.equal(await api.getClientVersion(), 0)
    assert.deepEqual(await Promise.all([api.getClientVersion(), api.getClientVersion(), api.readQueryValue('bouquetId')]), [9462, 9462, 'abcdef'])
    assert.equal(calls, 2)
    window.location = { search: '?bouquetId=search', hash: '#/?bouquetId=hash' }
    assert.equal(await api.readQueryValue('bouquetId', { bouquetId: 'router' }), 'router')
    assert.equal(await api.readQueryValue('bouquetId'), 'search')
    window.location.search = ''
    assert.equal(await api.readQueryValue('bouquetId'), 'hash')
    sdk({ getStorage: async () => assert.fail('Unknown clients do not use the bridge') }, 0)
    await assert.rejects(api.getContainerStorage('a'), /升级/)
  })
  await test('Container storage distinguishes iOS missing keys, unreadable payloads and native errors', async () => {
    for (const data of ['', null]) {
      sdk({ getStorage: async () => ({ errMsg: 'getStorage:ok', data }) })
      assert.equal(await api.getContainerStorage('a'), null)
    }
    for (const response of [
      undefined, {}, { errMsg: 'getStorage:ok' }, { errMsg: 'getStorage:fail', data: null },
      { errMsg: 'getStorage:ok', errCode: 123, data: '"stale"' }
    ]) {
      sdk({ getStorage: async () => response })
      await assert.rejects(api.getContainerStorage('a'), /读取失败/)
    }
    for (const data of ['{bad', {}, false]) {
      sdk({ getStorage: async () => ({ errMsg: 'getStorage:ok', data }) })
      await assert.rejects(api.getContainerStorage('a'), api.StorageFormatError)
    }
    sdk({ getStorage: async () => { throw { errCode: 123, errMsg: 'untrusted message' } } })
    await assert.rejects(api.getContainerStorage('a'), error => error.code === 123 && /读取失败/.test(error.message))
  })
  await test('Invalid keys, non-serializable data and missing write acknowledgements fail safely', async () => {
    const { writes, reads } = memorySdk()
    const circular = {}
    circular.self = circular
    for (const value of [circular, undefined, () => {}]) await assert.rejects(api.setContainerStorage('a', value), /格式/)
    for (const key of ['', ' ', null, 123]) {
      await assert.rejects(api.getContainerStorage(key), /键/)
      await assert.rejects(api.setContainerStorage(key, {}), /键/)
    }
    for (const id of [null, 'index', 'bad?key', ['abcdef'], 123456, 'x'.repeat(33)]) {
      assert.equal(await store.getBouquetById(id), null)
    }
    assert.deepEqual([reads, writes], [[], []])
    for (const result of [undefined, {}, { errMsg: 'setStorage:fail' }, { errMsg: 'setStorage:ok', errCode: 123 }]) {
      sdk({ setStorage: async () => result })
      await assert.rejects(api.setContainerStorage('a', { valid: true }), /保存失败/)
    }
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
  await test('Old v1 cards, no vase and Unicode dedications survive restoration and edits', async () => {
    const { data, writes } = memorySdk()
    const original = {
      version: 1, id: 'legacy01', creatorName: '小花', createdAt: 123, updatedAt: 123,
      vaseId: 'pinkRound', greenId: 'none', moodId: 'blush',
      flowers: [{ id: 'flower01', flowerId: 'daisy', slotIndex: 0, contributorName: '小花', blessing: '', createdAt: 123 }]
    }
    data.set(indexKey, JSON.stringify([original.id]))
    data.set(prefix + original.id, JSON.stringify(original))
    assert.deepEqual(await store.getLatestBouquet(), original)
    assert.deepEqual(writes, [])
    const dedication = '🌸'.repeat(40)
    await assert.rejects(store.createBouquet({ ...design, dedication: dedication + '花' }), /40/)
    await assert.rejects(store.createBouquet({ ...design, dedication: '<花>' }), /尖括号/)
    await assert.rejects(store.createBouquet({ ...design, flowerIds: ['missing'] }), /重新选择/)
    assert.deepEqual(writes, [])
    const card = await store.createBouquet({ ...design, vaseId: 'none', dedication: '  ' + dedication + ' ' })
    assert.equal(card.dedication, dedication)
    assert.equal((await store.addFlowerToBouquet(card.id, addition)).dedication, dedication)
    assert.equal((await store.getBouquetById(card.id)).dedication, dedication)
    assert.equal((await store.addFlowerToBouquet(original.id, addition)).dedication, undefined)
    assert.equal((await store.getLatestBouquet()).id, original.id)
  })
  await test('Concurrent creates keep only the 20 recent IDs, edits promote older cards without deleting old keys', async () => {
    const { index, data, reads } = memorySdk()
    const cards = await Promise.all(Array.from({ length: 22 }, (_, i) => store.createBouquet({ ...design, creatorName: '花' + i })))
    const expected = cards.map(card => card.id).reverse().slice(0, 20)
    assert.deepEqual(index(), expected)
    reads.length = 0
    const [gallery, duplicate, latest] = await Promise.all([store.recentBouquets(), store.recentBouquets(), store.getLatestBouquet()])
    assert.deepEqual(gallery.map(card => card.id), expected)
    assert.deepEqual(duplicate, gallery)
    assert.equal(latest.id, expected[0])
    assert.equal(reads.length, 21)
    assert.equal(new Set(reads).size, 21)
    await store.addFlowerToBouquet(cards[0].id, addition)
    assert.deepEqual(index(), [cards[0].id, ...expected.slice(0, 19)])
    assert.equal((await store.recentBouquets())[0].id, cards[0].id)
    assert(data.has(prefix + cards[1].id))
  })
  await test('Concurrent contributions fill distinct slots and never overwrite or exceed the cap', async () => {
    const { reads } = memorySdk()
    const card = await store.createBouquet(design)
    const results = await Promise.allSettled(Array.from({ length: 14 }, (_, i) =>
      store.addFlowerToBouquet(card.id, { ...addition, contributorName: '朋友' + i })))
    assert.equal(results.filter(item => item.status === 'fulfilled').length, 11)
    assert(results.filter(item => item.status === 'rejected').every(item => /满 12/.test(item.reason.message)))
    reads.length = 0
    const [a, b] = await Promise.all([store.getBouquetById(card.id), store.getBouquetById(card.id)])
    assert.equal(a.flowers.length, 12)
    assert.equal(new Set(a.flowers.map(f => f.slotIndex)).size, 12)
    assert.equal(new Set(a.flowers.map(f => f.contributorName)).size, 12)
    assert.deepEqual(b, a)
    assert.deepEqual(reads, [prefix + card.id])
  })
  await test('Same-millisecond edits remain distinct from creator flowers and sort behind the next creation', async () => {
    memorySdk()
    const now = Date.now
    const tick = now()
    try {
      Date.now = () => tick
      const first = await store.createBouquet(design)
      const edited = await store.addFlowerToBouquet(first.id, { ...addition, contributorName: first.creatorName, blessing: '' })
      const next = await store.createBouquet(design)
      assert(edited.flowers[1].createdAt > first.createdAt)
      assert(next.createdAt > edited.updatedAt)
      assert.equal((await store.getLatestBouquet()).id, next.id)
    } finally { Date.now = now }
  })
  await test('Gallery skips duplicate, missing and damaged cards without overwriting their data', async () => {
    const { reads, writes, data } = memorySdk()
    const card = await store.createBouquet(design)
    const damaged = { ...card, id: 'badone', flowers: [null] }
    data.set(prefix + damaged.id, JSON.stringify(damaged))
    data.set(prefix + 'badtwo', '{broken')
    data.set(indexKey, JSON.stringify(['missing', 'badone', 'badtwo', 'index', {}, null, card.id, card.id]))
    reads.length = writes.length = 0
    let warning = ''
    const found = await store.recentBouquets(message => { warning = message })
    assert.match(warning, /部分花束/)
    assert.deepEqual(found.map(entry => entry.id), [card.id])
    assert.equal(reads.length, 5)
    await assert.rejects(store.getBouquetById('badone'), /格式/)
    await assert.rejects(store.addFlowerToBouquet('badtwo', addition), /格式/)
    assert.equal((await store.getLatestBouquet()).id, card.id)
    assert.deepEqual(writes, [])
    data.set(indexKey, JSON.stringify(['badone', 'badtwo']))
    await assert.rejects(store.recentBouquets(), /格式/)
  })
  await test('Corrupt or unreadable index is never replaced by an empty gallery or partial save', async () => {
    const { methods, data, writes } = memorySdk()
    for (const raw of ['{broken', '{}', '[null]', 'null']) {
      data.set(indexKey, raw)
      await assert.rejects(store.createBouquet(design), /格式/)
      await assert.rejects(store.recentBouquets(), /格式/)
      assert.equal(data.get(indexKey), raw)
    }
    methods.getStorage = async () => ({ errMsg: 'getStorage:fail', data: '' })
    await assert.rejects(store.createBouquet(design), /读取失败/)
    await assert.rejects(store.recentBouquets(), /读取失败/)
    assert.deepEqual(writes, [])
  })
  await test('Device read failure is surfaced, including during a gallery load, and remains retryable', async () => {
    const { methods, writes } = memorySdk()
    const card = await store.createBouquet(design)
    const get = methods.getStorage
    methods.getStorage = async options => options.key === indexKey ? get(options) : { errMsg: 'getStorage:fail', data: null }
    writes.length = 0
    await assert.rejects(store.recentBouquets(), /读取失败/)
    await assert.rejects(store.addFlowerToBouquet(card.id, addition), /读取失败/)
    assert.deepEqual(writes, [])
    methods.getStorage = get
    assert.equal((await store.recentBouquets())[0].id, card.id)
  })
  await test('A failed index write leaves no orphan card, and a failed card write restores the old index', async () => {
    const { methods, data, index } = memorySdk()
    const first = await store.createBouquet(design)
    const second = await store.createBouquet(design)
    const before = new Map(data)
    const save = methods.setStorage
    methods.setStorage = async options => options.key === indexKey ? { errMsg: 'setStorage:fail', errCode: 123 } : save(options)
    await assert.rejects(store.createBouquet(design), error => error.code === 123)
    await assert.rejects(store.addFlowerToBouquet(first.id, addition), error => error.code === 123)
    assert.deepEqual(data, before)
    methods.setStorage = async options => options.key === indexKey ? save(options) : { errMsg: 'setStorage:fail' }
    await assert.rejects(store.createBouquet(design), /保存失败/)
    await assert.rejects(store.addFlowerToBouquet(first.id, addition), /保存失败/)
    assert.deepEqual(data, before)
    methods.setStorage = save
    assert.equal((await store.addFlowerToBouquet(first.id, addition)).flowers.length, 2)
    assert.deepEqual(index(), [first.id, second.id])
  })
  await test('A lost acknowledgement is reconciled once, without duplicating flowers or hiding uncertainty', async () => {
    const { methods, index, writes } = memorySdk()
    const save = methods.setStorage
    methods.setStorage = async options => { await save(options); throw Error('reply lost') }
    const card = await store.createBouquet(design)
    await store.addFlowerToBouquet(card.id, addition)
    assert.equal((await store.getLatestBouquet()).flowers.length, 2)
    assert.deepEqual(index(), [card.id])
    assert.deepEqual(writes, [indexKey, prefix + card.id, prefix + card.id])
    methods.setStorage = async () => {
      methods.getStorage = async () => ({ errMsg: 'getStorage:fail' })
      throw Error('unknown state')
    }
    await assert.rejects(store.addFlowerToBouquet(card.id, addition), /未能确认/)
  })
  console.log(`${checks} platform contract checks passed (mock SDK; not simulator/device verification).`)
}
main().catch(error => { console.error(error); process.exitCode = 1 })
