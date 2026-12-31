// Local preview only. Never imported by production code or the mini-tool ZIP.
;(function () {
  if (window.xhs && window.xhs.miniTool) return
  var prefix = 'bouquet-h5-preview:'
  var files = Object.create(null)
  var session = Object.create(null)
  var persistent = false
  try {
    var probe = prefix + 'can-write'
    localStorage.setItem(probe, 'true')
    localStorage.removeItem(probe)
    persistent = true
  } catch (_) {}
  function resolveImage(path) { return files[path] || path }
  function download(path) {
    var link = document.createElement('a')
    link.href = resolveImage(path)
    link.download = '花间小笺-水彩花束-1080x1440.png'
    document.body.appendChild(link)
    link.click()
    link.remove()
  }
  function create(tag, content, css) {
    var element = document.createElement(tag)
    element.style.cssText = css || ''
    if (content) element.textContent = content
    return element
  }
  document.addEventListener('DOMContentLoaded', function () {
    var banner = document.getElementById('preview-banner')
    if (banner && !persistent) banner.textContent = '本地试玩 · 仅本次打开有效，记得下载花卡'
  })
  function preview(action, src, info) {
    var note = action === 'postNote'
    var previous = document.activeElement
    var app = document.getElementById('app')
    var panel = create('div', '', 'position:fixed;top:0;left:0;right:0;bottom:0;z-index:99999;background:rgba(45,30,26,.5);overflow:auto;display:flex;padding:14px;box-sizing:border-box;color:#4c3731;font:14px/1.6 -apple-system,"PingFang SC","Microsoft YaHei",sans-serif')
    var paper = create('section', '', 'box-sizing:border-box;width:100%;max-width:460px;min-width:0;margin:auto;padding:18px 20px 20px;background:#fffdf9;box-shadow:0 16px 54px rgba(46,24,18,.18);border-radius:24px')
    var title = create('h2', note ? '小红书笔记预览' : '私信图片预览', 'margin:0;font:600 21px/1.45 "Songti SC",SimSun,serif')
    var notice = create('p', note ? '浏览器仅展示排版，笔记尚未发布。' : '浏览器仅供预览，图片尚未发送。', 'margin:4px 0 14px;color:#756054;font-size:13px')
    var image = create('img', '', 'display:block;max-width:100%;max-height:' + (note ? '44' : '62') + 'vh;margin:0 auto;object-fit:contain;box-shadow:0 2px 12px rgba(50,22,14,.08)')
    image.alt = '水彩花束花卡'
    image.src = resolveImage(src)
    var close = create('button', '返回花束', 'cursor:pointer;width:100%;border:0;background:#993e4d;color:white;letter-spacing:1px;border-radius:14px;min-height:46px;padding:10px 24px;margin-top:18px;font:600 15px/1.5 sans-serif')
    panel.setAttribute('role','dialog')
    panel.setAttribute('aria-modal','true')
    panel.setAttribute('aria-label',title.textContent)
    paper.append(title, notice, image)
    if (note) {
      var heading = create('h3', info.title, 'font-size:16px;margin:16px 0 6px;overflow-wrap:break-word')
      var body = create('p', info.content, 'font-size:14px;margin:0;white-space:pre-wrap;overflow-wrap:break-word')
      paper.append(heading, body)
    }
    paper.appendChild(close)
    panel.appendChild(paper)
    document.body.appendChild(panel)
    close.focus({preventScroll:true})
    if (app) app.setAttribute('inert', '')
    return new Promise(function (resolve) {
      function finish() {
        document.removeEventListener('keydown', key)
        panel.remove()
        if (app) app.removeAttribute('inert')
        if (previous) previous.focus({preventScroll:true})
        resolve({ errMsg: action + ':ok' })
      }
      function key(event) {
        if (event.key === 'Tab') event.preventDefault()
        if (event.key === 'Escape') finish()
      }
      document.addEventListener('keydown', key)
      close.onclick = finish
      panel.onclick = function(e) { if (e.target === panel) finish() }
    })
  }
  window.xhs = {
    launchOptions: { miniToolEnv: { buildVersion: 9560000 } },
    miniTool: {
      getStorage: async function (options) {
        var key = prefix + options.key
        var data = persistent ? localStorage.getItem(key) : session[key] || null
        return { errMsg: 'getStorage:ok', data: data }
      },
      setStorage: async function (options) {
        var key = prefix + options.key
        if (persistent) localStorage.setItem(key, options.data)
        else session[key] = options.data
        return { errMsg: 'setStorage:ok' }
      },
      writeTempFile: async function (options) {
        var path = 'xhsfile://preview-' + Date.now() + '.png'
        files = Object.create(null)
        files[path] = options.data
        return { errMsg: 'writeTempFile:ok', filePath: path }
      },
      saveMediaToPhotosAlbum: async function (options) {
        download(options.items[0].filePath)
        return { errMsg: 'saveMediaToPhotosAlbum:ok', results: [{ index: 0, errCode: 0 }] }
      },
      postNote: async function (options) {
        return preview('postNote', options.mediaInfo.image_resources[0].url, options)
      },
      share: async function (options) {
        return preview('share', options.image_resource)
      }
    }
  }
})()

