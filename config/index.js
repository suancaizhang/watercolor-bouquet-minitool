const path = require('path')
const webpack = require('webpack')

module.exports = {
  projectName: 'watercolor-bouquet-xhs',
  date: '2026-12-10',
  designWidth: 750,
  deviceRatio: { 640: 2.34 / 2, 750: 1, 828: 1.81 / 2 },
  sourceRoot: 'src',
  outputRoot: 'dist',
  framework: 'react',
  compiler: { type: 'webpack5', prebundle: { enable: false } },
  cache: { enable: false },
  alias: { '@': path.resolve(__dirname, '..', 'src') },
  defineConstants: {},
  copy: { patterns: [], options: {} },
  plugins: [],
  h5: {
    publicPath: './',
    staticDirectory: 'static',
    router: { mode: 'hash' },
    output: { filename: 'js/[name].js', chunkFilename: 'js/[name].js' },
    miniCssExtractPluginOption: { ignoreOrder: true, filename: 'css/[name].css', chunkFilename: 'css/[name].css' },
    imageUrlLoaderOption: { limit: 1024 },
    postcss: {
      // This H5 surface uses native buttons, fields and canvases. Rewriting
      // their selectors to taro-*-core skips the real browser elements.
      htmltransform: { enable: false },
      autoprefixer: { enable: true, config: {} },
      pxtransform: { enable: true, config: {} },
      cssModules: { enable: false }
    },
    webpackChain(chain) {
      // Small indexed PNGs (ceramics, fern etc.) already beat WebP at this scale.
      const watercolor = /[\\/]assets[\\/](?:flowers[\\/](?!rose\.png|sunflower\.png)[^\\/]+\.png|botanical[\\/](?:dustyMiller|finishing|fountainGrass|gardenia|leatherleaf|silverDollar|solidago)\.png|paper\.jpg)$/i
      chain.module.rule('image').exclude.add(watercolor)
      chain.module.rule('watercolor').test(watercolor).type('asset/resource')
        .set('generator', { filename: 'static/images/[name].webp' })
        .use('paint').loader(path.resolve(__dirname, 'paint-loader.cjs'))
      chain.optimization.splitChunks(false)
      chain.devtool(false)
      chain.plugin('single-script').use(webpack.optimize.LimitChunkCountPlugin, [{ maxChunks: 1 }])
      chain.merge({
        target: ['web', 'es2017'],
        node: { global: false },
        output: { environment: { arrowFunction: true, const: true, destructuring: true, forOf: true, dynamicImport: false, module: false, optionalChaining: false } }
      })
    }
  }
}
