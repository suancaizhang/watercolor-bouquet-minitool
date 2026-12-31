// Keep the original watercolor files for editing, ship full-resolution WebP.
// Webpack passes the encoded bytes to asset/resource, outside the JS bundle.
const { createCanvas, loadImage } = require('@napi-rs/canvas')
module.exports = function encodeWatercolor(input) {
  const done = this.async()
  const paper = this.resourcePath.endsWith('.jpg')
  const fine = /(?:fountainGrass|gypsophila|solidago|finishing)\.png$/.test(this.resourcePath)
  const quality = paper ? 78 : 85
  loadImage(input).then(image => {
    const canvas = createCanvas(image.width, image.height)
    const ctx = canvas.getContext('2d')
    ctx.drawImage(image, 0, 0)
    if (!paper) {
      // WebP stores the alpha plane losslessly. Speckle in nearly clear
      // areas took more space than the actual pigment. Snap to the nearest
      // tone (at most 8/255 change), with extra levels for feathery tips.
      const pixels = ctx.getImageData(0, 0, image.width, image.height)
      const step = fine ? 7.5 : 15
      for (let i = 3; i < pixels.data.length; i += 4) {
        const a = pixels.data[i]
        pixels.data[i] = a < 9 ? 0 : a > 246 ? 255 : Math.round(Math.round(a / step) * step)
      }
      ctx.putImageData(pixels, 0, 0)
    }
    return canvas.toBuffer('image/webp', quality)
  }).then(data => done(null, data), done)
}
module.exports.raw = true
