// The banner occupies layout space only in the two browser playgrounds.
// The Xiaohongshu build runs inside its own chrome and has no shim or banner.
const banner = '<div id="preview-banner" style="flex:none;padding:4px 6px;background:#f1e9de;color:#67473f;text-align:center;font:12px/1.45 sans-serif">本地试玩 · 保存下载 PNG · 分享与笔记仅预览</div><style>body{display:flex;flex-direction:column}body>#app{flex:1;min-height:0;height:auto}</style>'

module.exports = (html, sdk) => html
  .replace('<head>', () => '<head>' + sdk)
  .replace('<body>', '<body>' + banner)
  .replace('<title>', '<title>本地试玩 · ')

