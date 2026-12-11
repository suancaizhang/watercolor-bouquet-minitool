module.exports = {
  presets: [
    ['taro', { framework: 'react', ts: true, targets: { chrome: '61', ios: '18.4' } }]
  ],
  // Chrome 61 accepts object spread, but the container's syntax gate is ES2017.
  plugins: ['@babel/plugin-transform-object-rest-spread']
}
