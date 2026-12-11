// Browser playground only. Served by preview-h5.cjs, never included in dist/ZIP.
;(function () {
  var prefix = 'bouquet-h5-preview:'
  var files = {}
  function resolveImage(path) { return files[path] || path }
  function download(path) {
    var link = document.createElement('a')
    link.href = resolveImage(path)
    link.download = '水彩花束-1080x1440.png'
    document.body.appendChild(link)
    link.click()
    link.remove()
  }
  window.xhs = {
    launchOptions: { miniToolEnv: { buildVersion: 9560000 } },
    miniTool: {
      getStorage: async function (options) {
        return { errMsg: 'getStorage:ok', data: localStorage.getItem(prefix + options.key) }
      },
      setStorage: async function (options) {
        localStorage.setItem(prefix + options.key, options.data)
        return { errMsg: 'setStorage:ok' }
      },
      writeTempFile: async function (options) {
        var path = 'xhsfile://preview-' + Date.now() + '.png'
        files = {}
        files[path] = options.data
        return { filePath: path }
      },
      saveMediaToPhotosAlbum: async function (options) {
        download(options.items[0].filePath)
        return { errMsg: 'saveMediaToPhotosAlbum:ok', results: [{ index: 0, errCode: 0 }] }
      },
      postNote: async function (options) {
        var panel = document.createElement('div')
        panel.style.cssText = 'position:fixed;inset:0;z-index:99999;background:#fff9f3;overflow:auto;padding:24px;box-sizing:border-box;font:14px sans-serif;color:#85304d'
        var notice = document.createElement('p')
        notice.textContent = 'H5 笔记预览 · 未发布。实际发笔记需在小红书 App 中操作。'
        var title = document.createElement('h2')
        title.textContent = options.title
        var content = document.createElement('p')
        content.textContent = options.content
        content.style.whiteSpace = 'pre-wrap'
        var image = document.createElement('img')
        image.src = resolveImage(options.mediaInfo.image_resources[0].url)
        image.style.cssText = 'display:block;max-width:100%;max-height:60vh;object-fit:contain'
        var close = document.createElement('button')
        close.textContent = '返回花束（未发布）'
        close.style.cssText = 'min-height:44px;padding:12px 24px;margin-top:16px'
        panel.append(notice, title, content, image, close)
        document.body.appendChild(panel)
        close.focus()
        return new Promise(function (resolve) { close.onclick = function () { panel.remove(); resolve({ errMsg: 'postNote:ok' }) } })
      },
      share: async function (options) {
        var panel = document.createElement('div')
        panel.style.cssText = 'position:fixed;inset:0;z-index:99999;background:#fff9f3;overflow:auto;display:flex;flex-direction:column;align-items:center;padding:24px;box-sizing:border-box;font:14px sans-serif;color:#85304d'
        var title = document.createElement('p')
        title.textContent = '浏览器分享预览 · 真正的分享需要在小红书中操作'
        var image = document.createElement('img')
        image.src = resolveImage(options.image_resource)
        image.style.cssText = 'max-width:100%;max-height:75vh;object-fit:contain'
        var close = document.createElement('button')
        close.textContent = '返回花束'
        close.style.cssText = 'padding:12px 28px;margin-top:16px;cursor:pointer'
        close.onclick = function () { panel.remove() }
        panel.append(title, image, close)
        document.body.appendChild(panel)
        return { errMsg: 'share:ok' }
      }
    }
  }
})()
