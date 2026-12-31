// Headless H5 acceptance checks using the browser's native canvas, hit testing,
// keyboard, downloads and compiled Taro output. No server and no real posts.
const fs = require('node:fs')
const path = require('node:path')
const { pathToFileURL } = require('node:url')
const assert = require('node:assert/strict')
const { createHash } = require('node:crypto')
const { homedir } = require('node:os')
function getDriver() {
  const locations = [process.env.PLAYWRIGHT_PATH, 'playwright',
    path.join(homedir(), '.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright')]
  for (const name of locations.filter(Boolean)) {
    try { return require(name) } catch (_) {}
  }
  throw Error('Install Playwright or set PLAYWRIGHT_PATH to its package directory.')
}
const { chromium } = getDriver()
const root = path.resolve(__dirname, '..')
const build = path.resolve(process.env.STUDIO_DIST || path.join(root, 'dist'))
const out = path.resolve(process.env.STUDIO_SHOTS || path.join(root, '.tmp', 'studio-checks'))
const preview = pathToFileURL(path.join(root, 'release', '花间小笺-离线试玩.html')).href
const host = 'http://studio.test'
const hash = buffer => createHash('sha256').update(buffer).digest('hex')
const report = { viewports: [], cards: {}, errors: [], warnings: [], events: [],
  dpr: Number(process.env.STUDIO_DPR || 1), slowTaps: [] }
fs.mkdirSync(out, { recursive: true })
async function setup(browser, standalone = false) {
  const p = await browser.newPage({
    viewport: { width: 390, height: 844 }, deviceScaleFactor: standalone ? 1 : Number(process.env.STUDIO_DPR || 1),
    locale: 'zh-CN', isMobile: true, hasTouch: true, acceptDownloads: true, reducedMotion: 'reduce'
  })
  p.setDefaultTimeout(Number(process.env.STUDIO_TIMEOUT || 30000))
  p.on('pageerror', e => report.errors.push(e.message))
  p.on('console', msg => {
    const t = msg.text().slice(0, 250)
    if (msg.type() === 'error') report.errors.push(t)
    if (msg.type() === 'warning' && /aria-hidden|passive|Failed|Uncaught/i.test(t)) report.warnings.push(t)
  })
  await p.route('**/*', async route => {
    const url = new URL(route.request().url())
    if (url.protocol === 'data:') return route.continue()
    if (standalone && url.protocol === 'file:' && url.href === preview) return route.continue()
    if (standalone || url.origin !== host) {
      report.errors.push('Unexpected request to ' + url.href.slice(0, 120))
      return route.abort()
    }
    const file = path.resolve(build, '.' + (url.pathname === '/' ? '/index.html' : url.pathname))
    if (!file.startsWith(build + path.sep) || !fs.existsSync(file)) {
      report.errors.push('Missing or invalid asset ' + file)
      return route.fulfill({ status: 404 })
    }
    return route.fulfill({ path: file })
  })
  if (!standalone) {
    await p.addInitScript({ path: path.join(__dirname, 'preview-browser-sdk.js') })
  }
  await p.goto(standalone ? preview : host)
  const by = label => p.getByRole('button', { name: label, exact: true }).first()
  const pause = (n = 90) => p.waitForTimeout(n)
  const click = async label => {
    const start = Date.now()
    await by(label).tap()
    const elapsed = Date.now() - start
    if (elapsed > 1000) report.slowTaps.push({ label, ms: elapsed })
    await pause(40)
  }
  const el = s => p.locator(s).first()
  const shot = async name => {
    await pause(130)
    await p.screenshot({ path: path.join(out, name + '.png'), animations: 'disabled' })
  }
  const main = () => p.waitForSelector('.preview-dock canvas')
  const field = value => el('input[aria-label]').fill(value)
  const write = async text => {
    await el('.write').tap()
    await el('textarea').fill(text)
    await click('写好了')
    await p.waitForSelector('[role=dialog]', { state: 'hidden' })
  }
  const getCard = async (name, testDownload = false) => {
    await click('预览花卡')
    await el('.poster-img').waitFor()
    await p.waitForFunction(() => document.querySelector('.poster-img')?.naturalWidth === 1080)
    const png = Buffer.from((await el('.poster-img').getAttribute('src')).split(',')[1], 'base64')
    assert.equal(png.readUInt32BE(16), 1080)
    assert.equal(png.readUInt32BE(20), 1440)
    fs.writeFileSync(path.join(out, name + '.png'), png)
    report.cards[name] = { bytes: png.length, sha256: hash(png) }
    await shot(name + '-view')
    if (testDownload) {
      const download = p.waitForEvent('download')
      await el('.poster .primary-button').tap()
      const data = fs.readFileSync(await (await download).path())
      assert(data.equals(png), 'Saved bytes differ from preview')
      report.cards[name].downloadMatches = true
      await p.waitForFunction(() => !document.querySelector('.poster .primary-button')?.disabled)
    }
    await click('关闭')
    return png
  }
  await main()
  await by('制作我的花束').waitFor()
  return { p, pause, by, click, shot, el, field, write, getCard, main }
}
async function measure(ui, w, h, top, bottom, name, take = true) {
  const { p, pause, shot } = ui
  await p.setViewportSize({ width: w, height: h })
  await p.evaluate(([top, bottom]) => {
    window.xhs.miniTool.getWindowInfo = async () => ({
      windowHeight: innerHeight,
      safeArea: { top: Math.min(top, 42), bottom: innerHeight - bottom },
      menuButtons: { capsule: { width: 115, height: 28, bottom: top } }
    })
    window.dispatchEvent(new Event('resize'))
  }, [top, bottom])
  await pause(175)
  await p.waitForFunction(() => {
    const c = document.querySelector('.preview-dock canvas')
    return c && Math.abs(c.width / c.height - c.clientWidth / c.clientHeight) < .02
  })
  const measurements = await p.evaluate(() => {
    const shell = document.querySelector('.page__scroll')
    const get = s => document.querySelector(s).getBoundingClientRect()
    const r = get('.studio .primary-button')
    const head = get('.page__header')
    const art = get('.preview-dock canvas')
    const canvas = document.querySelector('.preview-dock canvas')
    const minTouch = [...document.querySelectorAll('.studio button')].map(n => n.getBoundingClientRect()).filter(b => b.width > 0)
    const clipped = [...document.querySelectorAll('.studio button,.option-caption,.signature')].filter(n => {
      const b = n.getBoundingClientRect()
      return b.width && (b.right > innerWidth + .5 || b.left < -.5 || (n.classList.contains('option-caption') && (n.scrollWidth > n.clientWidth + 2 || b.width > n.parentElement.offsetWidth - 2)))
    }).map(n => n.getAttribute('aria-label') || n.innerText)
    const alpha = canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height).data
    let painted = 0
    for (let i = 3; i < alpha.length; i += 4) if (alpha[i] > 100) painted++
    return {
      top: Math.round(head.top), bottom: Math.round(innerHeight - r.bottom),
      scroll: shell.scrollHeight - shell.clientHeight, overflow: shell.scrollWidth - shell.clientWidth,
      artwork: [Math.round(art.width), Math.round(art.height)], painted,
      smallestHeight: Math.min(...minTouch.map(b => b.height)), clipped
    }
  })
  const info = { w, h, topInset: top, bottomInset: bottom, name, ...measurements }
  report.viewports.push(info)
  if (take) await shot(name)
  if (measurements.overflow || measurements.clipped.length || measurements.top < top || measurements.painted < 300 ||
      measurements.smallestHeight < 43.9) report.errors.push('Layout: ' + JSON.stringify(info))
  if (measurements.scroll > 1 || measurements.bottom < bottom) {
    const group = h - top - bottom < 535 || (w >= 960 && h < 665) ? 'warnings' : 'errors'
    report[group].push('Scroll: ' + JSON.stringify(info))
  }
}
async function checks(browser) {
  const ui = await setup(browser)
  const { p, pause, by, click, shot, el, field, write, getCard } = ui
  for (const v of [
    [320,568,0,0,'mini'], [360,640,44,12,'compact'], [375,667,64,18,'inset-small'],
    [390,844,88,34,'inset'], [430,932,89,34,'large'], [768,1024,0,0,'tablet'],
    [365,720,0,0,'slim'], [344,688,48,20,'small'], [844,390,0,0,'landscape'],
    [960,790,0,0,'narrow'], [1024,768,0,0,'notebook'], [1280,720,0,0,'short-wide'],
    [1440,960,0,0,'desktop'], [390,844,0,0,'home']
  ]) await measure(ui, ...v)
  // Test how a real horizontal gesture interacts with the browser's native
  // scroll handling, the underlying button click and React's event handlers.
  const cdp = await p.context().newCDPSession(p)
  async function swipe(from, to, gap = 180, interval = 18) {
    const r = await el('.catalog').boundingBox()
    for (let n = 0; n <= 8; n++) {
      if (n && interval) await pause(interval)
      await cdp.send('Input.dispatchTouchEvent', {
        type: n === 0 ? 'touchStart' : 'touchMove',
        touchPoints: [{ x: r.x + r.width * (from + (to - from) * n / 8), y: r.y + r.height * .38 }]
      })
    }
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
    await pause(gap)
  }
  // A fast return swipe previously consumed the very next tap. Each pass
  // must open the album on the FIRST tap, including on a dense high-DPI grid.
  const timings = process.env.STUDIO_STRESS
    ? [[80,0],[180,0],[400,0],[80,18],[180,18],[500,18]].flatMap(t => Array(4).fill(t))
    : [[80,0],[180,18]]
  for (const [gap, interval] of timings) {
    await swipe(.85, .19, 140, interval)
    assert.equal(await el('.pager span').innerText(), '2 / 2')
    await swipe(.14, .86, gap, interval)
    assert.equal(await el('.pager span').innerText(), '1 / 2')
    assert.equal(await p.locator('.catalog .is-selected').count(), 3)
    await click('我的花束')
    await by('去选花').waitFor()
    if (gap === 180) await shot('empty-gallery')
    await click('去选花')
  }
  report.events.push(timings.length + ' two-way touch swipes then immediate gallery tap, selection unchanged')
  await cdp.detach()
  await click('制作我的花束')
  await el('.inline-error').waitFor()
  assert(await p.evaluate(() => document.activeElement.tagName === 'INPUT'))
  // Model a browser which reduces its viewport while editing. We do not
  // pretend that a headless Chromium test exercises a phone's actual IME.
  await p.setViewportSize({ width: 390, height: 415 })
  await field('🌷'.repeat(21))
  assert.equal(await el('.signature input').inputValue(), '🌷'.repeat(20))
  await field('小满')
  await el('.signature input').scrollIntoViewIfNeeded()
  await shot('typing')
  await el('.write').tap()
  await el('textarea').fill('花🌷'.repeat(21))
  assert.equal(await el('textarea').inputValue(), '花🌷'.repeat(20))
  assert.match(await el('.write-count').innerText(), /40 \/ 40/)
  await el('textarea').fill('听花开的声音。')
  await shot('typing-wish')
  assert(await el('textarea').evaluate(n => n.getBoundingClientRect().top >= 0 && n.getBoundingClientRect().bottom <= innerHeight))
  await p.keyboard.press('Escape')
  await p.waitForSelector('.sheet', { state: 'hidden' })
  await p.setViewportSize({ width: 390, height: 844 })
  await pause(200)
  assert.equal(await el('input').inputValue(), '小满')
  await click('向日葵')
  await shot('replace')
  await p.keyboard.press('Escape')
  await p.waitForSelector('.sheet', { state: 'hidden' })
  assert.equal(await p.locator('.catalog .is-selected').count(), 3)
  await click('向日葵')
  await el('.replace-options button').tap()
  assert.equal(await by('向日葵').getAttribute('aria-pressed'), 'true')
  await click('撤销上次搭配')
  assert.equal(await by('粉色牡丹').getAttribute('aria-pressed'), 'true')
  await click('下一页花材')
  await shot('more')
  await click('上一页花材')
  for (const [label,name] of [['配花','filler'], ['线条','line'], ['花瓶','vases'], ['配叶','greenery'], ['氛围','tones']]) {
    await click(label)
    await shot(name)
    assert(await el('.catalog').evaluate(node => [...node.querySelectorAll('img')].every(im => im.naturalWidth > 0)))
  }
  for (const [label, count, slug] of [['花瓶', 8, 'vase'], ['配叶', 8, 'leaf'], ['氛围', 6, 'mood']]) {
    await click(label)
    const tiles = p.locator('.catalog .asset-tile')
    assert.equal(await tiles.count(), count)
    for (let i = 0; i < count; i++) {
      const tile = tiles.nth(i)
      if (await tile.getAttribute('aria-pressed') !== 'true') {
        const prior = await el('.preview-dock canvas').elementHandle()
        await tile.tap()
        await p.waitForFunction(old => !old.isConnected, prior)
        await prior.dispose()
      }
      assert.equal(await tile.getAttribute('aria-pressed'), 'true')
      assert.equal(await p.locator('.catalog .is-selected').count(), 1)
      await shot(slug + '-' + (i + 1))
    }
    if (label !== '氛围') {
      await el('.no-material').tap()
      assert.equal(await p.locator('.catalog .is-selected').count(), 0)
      await shot(slug + '-none')
      await tiles.first().tap()
    }
  }
  report.events.push('All 8 vases, 8 leaf sprays, 6 paper colours, hand-tie and leafless modes painted')
  await click('花材')
  await click('主花')
  for (const name of ['summer','lavender','night','tied','bowl','jar','peach','spring']) {
    await click('换一束')
    await pause(170)
    await shot('preset-' + name)
  }
  await el('.mobile-count').tap()
  await shot('selection')
  await click('关闭')
  await click('花瓶')
  await click('透明收腰')
  await write('愿岁月悠长，花开如常。')
  await click('制作我的花束')
  await el('.print-thumb[src]').waitFor()
  await shot('made')
  const saved = await getCard('card', true)
  await click('分享图片')
  await shot('share')
  for (const [label, name] of [['私信图片预览','share'], ['小红书笔记预览','post']]) {
    if (name === 'post') await click('发小红书笔记')
    const dialog = p.getByRole('dialog', { name: label })
    await dialog.waitFor()
    const data = await dialog.locator('img').getAttribute('src')
    assert(Buffer.from(data.split(',')[1], 'base64').equals(saved), name + ' uses wrong PNG')
    await shot(name)
    await click('返回花束')
  }
  report.events.push('Rendered, downloaded, private-message preview and post preview share identical bytes')
  await click('继续添花')
  await click('配花')
  await click('勿忘我')
  await field('清禾')
  await write('愿你的每个清晨，都有一小朵蓝。')
  await shot('adding')
  await click('添入花束')
  await el('.print-thumb[src]').waitFor()
  await shot('added')
  assert.match(await el('.stage__verse').innerText(), /一小朵蓝/)
  const revised = await getCard('card-friend', true)
  assert(!saved.equals(revised))
  await by('查看小满的粉色牡丹').tap()
  await shot('bubble')
  assert.equal(await p.locator('.blessing-bubble').count(), 1)
  await el('.view-panel__links button').tap()
  assert.equal(await p.locator('.blessing-bubble').count(), 0)
  assert.equal(await p.locator('.wish-list__item').count(), 2)
  await shot('wishes')
  await click('关闭')
  await click('放大花束')
  await shot('expanded')
  await click('关闭')
  await click('重新做一束')
  await click('换一束')
  await field('草稿')
  await write('明天也去看向日葵。')
  await click('我的花束')
  await el('.card-thumb canvas').waitFor()
  await el('.card-thumb').tap()
  await click('返回搭配')
  assert.equal(await el('input[aria-label]').inputValue(), '草稿')
  assert.match(await el('.stage__verse').innerText(), /明天也去/)
  report.events.push('Tap flower, close detail, full preview, resume draft and message')
  // Dense bouquet with real repeated taps. Maximal text and all 12 slots.
  await click('换一束')
  await click('换一束')
  await field('知夏')
  await write('晚安，做一个有花的梦。')
  await click('制作我的花束')
  await getCard('card-night')
  await click('重新做一束')
  await field('花园里收集四季与清晨的二十个字的长名字呀')
  await write('愿我们在每一次云开日出的时候相逢，也在每一个平常的午后记得停下脚步，听见花开。')
  await click('制作我的花束')
  await el('.stage__target').waitFor()
  const additions = ['粉色牡丹', '白雏菊', '向日葵', '蓝绣球', '郁金香', '粉玫瑰', '橘色洋牡丹', '百合', '粉色牡丹']
  for (const [i, name] of additions.entries()) {
    await click('继续添花')
    await click(name)
    await field(i === 8 ? '远处寄来一小朵花和整整二十个字的长署名呀' : '好友' + (i + 1))
    if (i === 8) await write('愿你眼前有花，心里有光，身边有可以安心说话的人。'.repeat(5).slice(0, 100))
    await click('添入花束')
    await el('.view-panel').waitFor()
    await p.waitForFunction(n => document.querySelectorAll('.stage__target').length === n, i + 4)
    if ([6,9,12].includes(i + 4)) await shot('count-' + (i + 4))
  }
  assert.equal(await by('继续添花').count(), 0)
  for (const [width,height] of [[320,568],[960,790],[390,844]]) {
    await p.setViewportSize({ width, height })
    await pause(240)
    await shot('long-' + width)
    assert(await el('.result-intro').evaluate(box => {
      const title = box.querySelector('h2')
      return box.scrollWidth <= box.clientWidth + 1 && title.offsetHeight < parseFloat(getComputedStyle(title).lineHeight) + 2
    }), 'Name or flower title overflows at ' + width)
  }
  await getCard('card-full', true)
  await el('.view-panel__links button').tap()
  assert.equal(await p.locator('.wish-list__item').count(), 10)
  await click('关闭')
  await p.reload()
  await click('我的花束')
  await p.waitForFunction(() => document.querySelectorAll('.card-thumb canvas').length === 3)
  await shot('gallery')
  await el('.card-thumb').tap()
  await p.waitForFunction(() => document.querySelectorAll('.stage__target').length === 12)
  report.events.push('Reload from browser mock, 12 flowers, 10 wishes, 3 cards, maximum-length texts')
  await p.close()

  // Separate mock records for the extreme bouquets a creator would need
  // many contributions to build. The normal twelve-stem flow above is real.
  const dense = await setup(browser)
  const d = dense.p
  await d.evaluate(async () => {
    const specimens = ['peony', 'delphinium', 'gypsophila', 'snapdragon']
    const keys = specimens.map((_, i) => 'studio' + i)
    const put = (id, data) => window.xhs.miniTool.setStorage({
      key: 'watercolor-bouquet:' + id, data: JSON.stringify(data)
    })
    for (const [i, flowerId] of specimens.entries()) {
      const id = keys[i]
      const flowers = Array.from({ length: 12 }, (_, slotIndex) => ({
        id: id + slotIndex, flowerId, slotIndex, createdAt: slotIndex + 2,
        contributorName: '来信' + slotIndex, blessing: '第' + slotIndex + '枝，愿你有花可赏。'
      }))
      await put(id, { id, creatorName: '花信', version: 1, flowers, createdAt: 1, updatedAt: 13,
        vaseId: ['blueBowl', 'glassCylinder', 'glassJar', 'none'][i], greenId: 'eucalyptus', moodId: 'blush' })
    }
    await put('index', keys)
  })
  let checked = 0
  for (const [width, height] of [[320,568], [390,844]]) {
    await d.setViewportSize({ width, height })
    for (let i = 0; i < 4; i++) {
      await dense.click('我的花束')
      await d.locator('.card-thumb').nth(i).tap()
      await d.waitForFunction(() => document.querySelectorAll('.preview-dock .stage__target').length === 12)
      await dense.pause(220)
      await dense.shot('dense-' + width + '-' + i)
      const targets = d.locator('.preview-dock .stage__target')
      for (let idx = 0; idx < 12; idx++) {
        const btn = targets.nth(idx)
        const expected = (await btn.getAttribute('aria-label')).match(/来信(\d+)/)[1]
        const b = await btn.boundingBox()
        await d.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2)
        const msg = await dense.el('.blessing-bubble').innerText()
        assert(msg.includes('第' + expected + '枝'), 'Wrong flower at ' + [width, i, idx] + ' expected ' + expected + ' saw ' + msg)
        checked++
        if (!idx) await dense.pause(190)
      }
    }
  }
  report.events.push(checked + ' centre taps matched the individual notes on four dense arrangements at two screen widths')
  await d.close()

  const standalone = await setup(browser, true)
  await standalone.shot('local')
  await standalone.field('春晓')
  await standalone.click('制作我的花束')
  await standalone.el('.print-thumb[src]').waitFor()
  await standalone.getCard('card-local', true)
  await standalone.p.reload()
  await standalone.click('我的花束')
  await standalone.el('.card-thumb canvas').waitFor()
  report.events.push('Standalone file:// works offline with no other requests, saves PNG and restores previous creation')
  await standalone.p.close()
}
;(async () => {
  const browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : { channel: 'chrome' })
  try {
    report.chrome = browser.version()
    await checks(browser)
  } catch (error) {
    report.errors.push(error.stack.slice(0, 1000))
    const tab = browser.contexts().flatMap(c => c.pages()).pop()
    if (tab) await tab.screenshot({ path: path.join(out, 'error.png') }).catch(() => {})
  } finally {
    fs.writeFileSync(path.join(out, 'report.json'), JSON.stringify(report, null, 2))
    await browser.close()
  }
  const count = Object.keys(report.cards).length
  console.log(report.viewports.length + ' viewports, ' + count + ' native PNGs, ' + report.warnings.length + ' advisories, ' + report.errors.length + ' errors')
  if (report.errors.length) {
    console.error(report.errors.join('\n'))
    process.exitCode = 1
  }
})().catch(error => { console.error(error); process.exitCode = 1 })

