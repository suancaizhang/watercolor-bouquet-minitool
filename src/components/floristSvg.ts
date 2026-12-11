import type { FlowerId, GreenId, VaseId } from '../types/bouquet'

// Original, deterministic botanical vectors. No network, raster filter or random redraw.
const svg = (body: string, viewBox = '0 0 200 240') => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}">${body}</svg>`
const n = (value: number) => value.toFixed(2)
const wash = (light: string, mid: string, dark: string) => `<defs><radialGradient id="petal" cx="35%" cy="25%" r="85%"><stop stop-color="${light}"/><stop offset=".55" stop-color="${mid}" stop-opacity=".85"/><stop offset="1" stop-color="${dark}" stop-opacity=".78"/></radialGradient><linearGradient id="leaf" x2="1" y2="1"><stop stop-color="#b1bea1"/><stop offset=".55" stop-color="#809978"/><stop offset="1" stop-color="#56765d"/></linearGradient></defs>`
const stem = (d: string, width = 1.7) => `<path d="${d}" fill="none" stroke="#7b946f" stroke-width="${width}" stroke-linecap="round"/>`
const leaf = (x: number, y: number, angle: number, size = 1, color = 'url(#leaf)') => `<g transform="translate(${x} ${y}) rotate(${angle}) scale(${size})"><path d="M0 0C-19-8-20-32-7-51 6-39 17-11 0 0Z" fill="${color}" opacity=".83"/><path d="M0-2Q-6-23-7-46" fill="none" stroke="#e1e4c9" stroke-width=".75" opacity=".65"/></g>`

function ruffledPetal(radius: number, seed: number) {
  const points = Array.from({ length: 32 }, (_, i) => {
    const angle = i * Math.PI * 2 / 32
    const r = radius * (1 + .085 * Math.sin(i * 2.7 + seed) + .05 * Math.cos(i * 4.3))
    return `${i ? 'L' : 'M'}${n(Math.cos(angle) * r)} ${n(Math.sin(angle) * r * .83)}`
  }).join('')
  return points + 'Z'
}

function carnation(x: number, y: number, scale = 1) {
  let petals = ''
  for (let ring = 0; ring < 4; ring++) {
    const count = 10 - ring
    for (let i = 0; i < count; i++) {
      const angle = i * 360 / count + ring * 23
      const radius = 27 - ring * 5
      petals += `<g transform="rotate(${angle}) translate(0 ${-25 + ring * 6})"><path d="${ruffledPetal(radius, i + ring)}" fill="url(#petal)" stroke="#fff7ee" stroke-width=".65" stroke-opacity=".55"/><path d="M-12-9Q-4-2 0 14M9-12Q3-3 1 14" stroke="#fff8ed" stroke-width=".6" opacity=".5" fill="none"/></g>`
    }
  }
  return `<g transform="translate(${x} ${y}) scale(${scale})">${petals}</g>`
}

function rose(x: number, y: number, scale = 1, angle = 0) {
  let petals = ''
  for (let ring = 0; ring < 4; ring++) {
    const size = 1 - ring * .2
    for (let i = 0; i < 5 + ring; i++) {
      petals += `<g transform="rotate(${i * 360 / (5 + ring) + ring * 31}) scale(${size})"><path d="M-4 18C-30 15-49-3-42-23-39-40-17-43 1-33 19-42 42-25 38-8 34 9 15 15-4 18Z" fill="url(#petal)" stroke="#fff6e9" stroke-opacity=".65" stroke-width="1.15"/><path d="M-34-24Q-14-32 1-24" fill="none" stroke="#fff9ee" stroke-opacity=".7" stroke-width="1.2"/></g>`
    }
  }
  return `<g transform="translate(${x} ${y}) rotate(${angle}) scale(${scale})">${petals}<path d="M-7 0Q-2-9 5-3L2 4Z" fill="#a97761" opacity=".5"/></g>`
}

function lisianthus(x: number, y: number, scale: number, angle: number) {
  return `<g transform="translate(${x} ${y}) rotate(${angle}) scale(${scale})">${Array.from({ length: 6 }, (_, i) => `<path d="M0 27C-20 13-40-5-29-25-24-36-9-35 0-28 11-40 34-25 31-12 28 7 11 23 0 27Z" fill="url(#petal)" stroke="#c5c9ad" stroke-width=".6" stroke-opacity=".55" transform="rotate(${i * 60})"/>`).join('')}<path d="M-6 1Q0-10 7 1L0 9Z" fill="#d9cc8c"/><path d="M-4-6L3 8M6-4L-3 8" stroke="#ae9f5c" stroke-width="1"/></g>`
}

const colors: Partial<Record<FlowerId, [string, string, string]>> = {
  carnationPink: ['#fff8f3', '#f6c3d0', '#cd7e98'], carnationRed: ['#f9d8d2', '#d9777d', '#a94159'], carnationChampagne: ['#fffdf1', '#f5dec1', '#c7a580'],
  roseChampagne: ['#fffdf3', '#f5dfbe', '#c9a07e'], rosePink: ['#fff9f3', '#f5c7d4', '#ce91a5'],
  lisianthusWhite: ['#ffffff', '#fbfaed', '#c8d2ba'], lisianthusChampagne: ['#fffff4', '#f5e5c5', '#c2b698'], lisianthusPink: ['#fffdf9', '#f3d8e0', '#cda4b9'],
  sprayRoseCandy: ['#fff8ee', '#f0c4d3', '#c989a2'], sprayRoseOrange: ['#fff6dc', '#f4c7a4', '#d9987e'],
  stock: ['#fcf7ff', '#dbc7e5', '#9b83b2'], delphinium: ['#f2f5ff', '#bdc9e7', '#839dcb'],
  chamomile: ['#ffffff', '#fffdf2', '#dddcc4'], gypsophila: ['#ffffff', '#fcfcf3', '#ccd3bc']
}

export function floristFlowerSvg(id: FlowerId): string | undefined {
  const palette = colors[id]
  if (!palette) return undefined
  let body = wash(...palette)
  if (id.startsWith('carnation')) {
    body += stem('M100 233Q108 178 101 130', 2.8) + leaf(102, 198, -46, .55) + leaf(101, 179, 49, .45)
    body += '<path d="M86 128L100 150 113 128Z" fill="#8da181"/>' + carnation(100, 94, 1.13)
  } else if (id === 'roseChampagne' || id === 'rosePink') {
    body += stem('M100 233Q92 175 100 125', 2.8) + leaf(99, 203, -48, .8) + leaf(97, 182, 54, .63)
    body += '<path d="M77 124L100 145 124 122 105 133Z" fill="#789275"/>' + rose(100, 92, 1.22)
  } else if (id.startsWith('lisianthus') || id.startsWith('sprayRose')) {
    body += stem('M100 233Q99 159 99 86', 2.4) + stem('M100 209Q82 157 49 132') + stem('M101 194Q125 149 152 113') + stem('M99 164Q71 122 62 65')
    body += leaf(102, 210, -52, .55) + leaf(106, 181, 53, .5) + leaf(80, 153, -48, .38)
    const blooms = [[99, 78, .85, -6], [50, 127, .65, -22], [149, 109, .68, 18]]
    body += blooms.map(([x, y, scale, angle]) => id.startsWith('lisianthus') ? lisianthus(x, y, scale, angle) : rose(x, y, scale * .88, angle)).join('')
    body += '<path d="M57 72Q47 47 60 40 75 48 64 72Z" fill="url(#petal)" stroke="#b8bf9b" stroke-width="1"/><path d="M56 61L61 76 67 58" fill="#a1af8f"/>'
  } else if (id === 'chamomile' || id === 'gypsophila') {
    const count = id === 'chamomile' ? 11 : 38
    for (let i = 0; i < count; i++) {
      const angle = i * 2.39996
      const radius = 20 + Math.sqrt(i / count) * 63
      const x = 100 + Math.cos(angle) * radius
      const y = 89 + Math.sin(angle) * radius * .83
      body += stem(`M100 233Q${n(100 + (x - 100) * .2)} 156 ${n(x)} ${n(y)}`, id === 'chamomile' ? 1.05 : .65)
      if (id === 'chamomile') {
        body += `<g transform="translate(${n(x)} ${n(y)}) rotate(${i * 27})">${Array.from({ length: 11 }, (_, p) => `<path d="M-1 0C-6-7-4-16 0-17 4-17 5-8 1 0Z" fill="url(#petal)" stroke="#d0d2bc" stroke-width=".4" transform="rotate(${p * 360 / 11})"/>`).join('')}<circle r="5.2" fill="#dfbd5b"/><circle cx="-1.2" cy="-1.3" r="3" fill="#f4d67f"/><path d="M-2 1L2 1M0-2V2" stroke="#bc9f3e" stroke-width=".6"/></g>`
      } else {
        body += `<g transform="translate(${n(x)} ${n(y)})">${[0, 72, 144, 216, 288].map(a => `<ellipse cx="0" cy="-2.3" rx="2.8" ry="3.5" fill="#fffef4" stroke="#c2cbb4" stroke-width=".35" transform="rotate(${a})"/>`).join('')}<circle r="1.3" fill="#bac5a2"/></g>`
      }
    }
    if (id === 'chamomile') body += leaf(101, 203, -65, .4) + leaf(99, 184, 61, .35)
  } else {
    body += stem('M99 235Q103 134 97 16', 2) + leaf(101, 204, -26, .7) + leaf(100, 179, 30, .5)
    for (let i = 0; i < (id === 'stock' ? 13 : 10); i++) {
      const side = i % 2 ? -1 : 1
      const y = 35 + i * 11.4
      const x = 99 + side * (8 + i * 1.5)
      const size = .24 + i * .017
      body += stem(`M100 ${y + 16}L${x} ${y}`)
      body += `<g transform="translate(${x} ${y}) rotate(${side * 26}) scale(${size})">${Array.from({ length: id === 'stock' ? 4 : 5 }, (_, p) => `<path d="M0 5C-15 0-24-15-16-28-8-38 6-35 11-25 22-12 12 0 0 5Z" fill="url(#petal)" stroke="#f5eef9" stroke-width="1" transform="rotate(${p * (id === 'stock' ? 90 : 72)})"/>`).join('')}<circle r="4" fill="#f7f4de"/></g>`
    }
    body += '<path d="M97 24Q88 9 97 3 105 10 97 24Z" fill="#b8c4ad"/>'
  }
  return svg(body)
}

type Bottle = { body: string; cx: number; cy: number; rx: number; ry: number; water: number; bottom: number }
export const GLASS_BOTTLES: Partial<Record<VaseId, Bottle>> = {
  glassCylinder: { body: 'M87 54L87 325Q160 348 233 325L233 54Z', cx: 160, cy: 54, rx: 73, ry: 13, water: 204, bottom: 325 },
  glassWaist: { body: 'M93 64C98 115 128 142 113 189L73 314Q73 342 160 342T247 314L207 189C192 142 222 115 227 64Z', cx: 160, cy: 64, rx: 67, ry: 13, water: 218, bottom: 333 },
  glassFlared: { body: 'M48 74C66 129 96 167 104 203L113 321Q160 340 207 321L216 203C224 167 254 129 272 74Z', cx: 160, cy: 74, rx: 112, ry: 19, water: 207, bottom: 321 },
  tallSlender: { body: 'M119 33L111 330Q160 348 209 330L201 33Z', cx: 160, cy: 33, rx: 41, ry: 10, water: 208, bottom: 330 }
}

export function floristVaseSvg(id: VaseId): string | undefined {
  const bottle = GLASS_BOTTLES[id]
  if (!bottle) return undefined
  const { body, cx, cy, rx, ry, water, bottom } = bottle
  return svg(`<defs><linearGradient id="glass"><stop stop-color="#a3bec2" stop-opacity=".28"/><stop offset=".23" stop-color="#faffff" stop-opacity=".04"/><stop offset=".68" stop-color="#faffff" stop-opacity=".04"/><stop offset="1" stop-color="#89aaaf" stop-opacity=".22"/></linearGradient><linearGradient id="water" x2="0" y2="1"><stop stop-color="#b3d5d5" stop-opacity=".12"/><stop offset="1" stop-color="#a1c3c6" stop-opacity=".3"/></linearGradient><clipPath id="inside"><path d="${body}"/></clipPath></defs><ellipse cx="160" cy="${bottom + 16}" rx="${rx * .8}" ry="8" fill="#809b9d" opacity=".1"/><path d="${body}" fill="url(#glass)" stroke="#77979c" stroke-width="2.6" stroke-opacity=".86"/><g clip-path="url(#inside)"><path d="M20 ${water}Q160 ${water + 18} 300 ${water}V360H20Z" fill="url(#water)"/><path d="M30 ${water}Q160 ${water + 18} 290 ${water}" fill="none" stroke="#7e9fa5" stroke-width="1.8" opacity=".8"/><path d="M${cx - rx + 15} ${cy + 28}Q${cx - rx + 24} 178 ${cx - rx + 24} ${bottom - 18}" fill="none" stroke="#fff" stroke-width="7" stroke-opacity=".65"/><path d="M${cx + rx - 12} ${cy + 23}L${cx + rx - 18} ${bottom - 10}" fill="none" stroke="#fff" stroke-width="2.4" stroke-opacity=".55"/></g><ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="#e9f5f2" fill-opacity=".1" stroke="#77979c" stroke-opacity=".86" stroke-width="2.6"/><path d="M${cx - rx + 5} ${cy + 2}Q${cx} ${cy + ry * 1.8} ${cx + rx - 5} ${cy + 2}" stroke="#fff" stroke-width="2.5" opacity=".75" fill="none"/>`, '0 0 320 380')
}

export function foliageBranches(id: GreenId) {
  const branches = [[55, 108, 155, 235], [329, 85, 253, 186], [28, 224, 119, 295], [371, 211, 294, 293], [142, 52, 206, 174]]
  return (id === 'leatherleaf' ? branches.slice(0,4) : branches).map(b => id === 'gardenia' || id === 'dustyMiller' ? [b[0], b[1] + 40, b[2], b[3]] : id === 'solidago' ? [b[0], b[1] + (b[1] < 150 ? 60 : 18), b[2], b[3] + 24] : b)
}

export function foliageStemRoots(id: GreenId) {
  if (id === 'none') return []
  // Measured terminal stem centers and directions in the bundled 480×460 rasters.
  const raster = {
    eucalyptus: [[245.5, 420, .08, 2.5], [253.5, 420, -.05, 2.5]],
    fern: [[227.5, 415, .17, 3], [232.5, 416, -.2, 3]],
    rosemary: [[242, 416, .2, 3], [246.5, 417, -.22, 3]]
  }
  if (id === 'eucalyptus' || id === 'fern' || id === 'rosemary') return raster[id].map(([x,y,slope,width]) => ({ x, y, slope, width, sourceWidth: 480, sourceHeight: 460 }))
  const controls = id === 'fountainGrass'
    ? [...Array.from({length: 13}, (_,i) => [i%2 === 0 ? 115-i*2 : 282+i*2, 125+i*6]), [85,185], [311,185], [104,185], [301,185]]
    : foliageBranches(id).map(b => [b[2], b[3]])
  return controls.map(([cx,cy]) => ({ x: 200, y: 380, slope: (200-cx)/(380-cy), width: id === 'solidago' ? 1.6 : id === 'fountainGrass' ? 1.8 : 2, sourceWidth: 400, sourceHeight: 400 }))
}

/** Open, asymmetric sprays: all branches converge at (200, 380). */
export function floristGreenSvg(id: GreenId): string | undefined {
  if (!['dustyMiller', 'fountainGrass', 'solidago', 'leatherleaf', 'gardenia'].includes(id)) return undefined
  let body = wash('#e0e7d7', '#a4b59a', '#547255')
  const point = (b: number[], t: number) => ({ x: (1-t)*(1-t)*200 + 2*(1-t)*t*b[2] + t*t*b[0], y: (1-t)*(1-t)*380 + 2*(1-t)*t*b[3] + t*t*b[1] })
  if (id === 'fountainGrass') {
    for (let i = 0; i < 13; i++) {
      const left = i % 2 === 0
      const x = left ? 24 + (i % 4)*24 : 287 + (i % 4)*23
      const y = 145 + (i % 5)*24
      const controlX = left ? 115 - i*2 : 282 + i*2
      body += `<path d="M200 380Q${controlX} ${125+i*6} ${x} ${y}" fill="none" stroke="${i % 3 ? '#82976c' : '#a4ae7c'}" stroke-width="${i % 3 ? 1.8 : 2.5}" stroke-linecap="round" opacity=".85"/>`
      if (i % 3 === 1) {
        body += `<g transform="translate(${x} ${y}) rotate(${left ? -48 : 53})">`
        for (let j=0;j<11;j++) body += `<ellipse cx="${j%2 ? 3 : -3}" cy="${j*2.5}" rx="3" ry="5" fill="#a9af7e" opacity="${.5+j*.025}" transform="rotate(${j%2 ? 25 : -25} 0 ${j*2.5})"/>`
        body += '</g>'
      }
    }
    // A few lower, drooping blades connect the airy seed heads to the bouquet.
    for (const [x, y, cx] of [[30, 265, 85], [355, 249, 311], [74, 300, 104], [320, 310, 301]]) {
      body += `<path d="M200 380Q${cx} 185 ${x} ${y}Q${cx+8} 198 200 380Z" fill="#8e9f77" opacity=".65"/>`
    }
  } else {
    const selected = foliageBranches(id)
    selected.forEach((b, branch) => {
      body += stem(`M200 380Q${b[2]} ${b[3]} ${b[0]} ${b[1]}`, id === 'solidago' ? 1.6 : 2)
      const count = id === 'leatherleaf' ? 12 : id === 'solidago' ? 10 : 6
      for (let i=0;i<count;i++) {
        const t = .3 + i/(count-1)*.65
        const p = point(b,t)
        const side = (i+branch)%2 ? -1 : 1
        const tangent = Math.atan2(2*(1-t)*(b[2]-200)+2*t*(b[0]-b[2]), -(2*(1-t)*(b[3]-380)+2*t*(b[1]-b[3])))*180/Math.PI
        if (id === 'leatherleaf') {
          const len = (12 + Math.sin((t-.28)*Math.PI)*29)*(1-(t-.4)*.65)
          body += `<g transform="translate(${n(p.x)} ${n(p.y)}) rotate(${n(tangent)})">`
          for (const sign of [-1,1]) body += `<path d="M0 2Q${sign*len*.45} -3 ${sign*len} -20Q${sign*len*.65} -21 0 -3Z" fill="${(i+branch)%2 ? '#799378' : '#92a78a'}" opacity=".8"/><path d="M0 0Q${sign*len*.5} -9 ${sign*len*.88} -18" stroke="#d8e1c5" stroke-width=".65" fill="none"/>`
          body += '</g>'
        } else if (id === 'solidago') {
          const bx=p.x+side*(11+(1-t)*48), by=p.y-14
          body += stem(`M${n(p.x)} ${n(p.y)}Q${n(bx)} ${n(p.y-2)} ${n(bx)} ${n(by)}`, .9)
          for (let j=0;j<7;j++) body += `<circle cx="${n(bx+Math.sin(j*2.4+branch)*7)}" cy="${n(by+Math.cos(j*2.4)*8)}" r="${2+j%2*.6}" fill="${j%2 ? '#c6ad55' : '#e0c773'}" opacity=".85"/>`
        } else if (id === 'gardenia') {
          body += leaf(p.x,p.y,tangent+side*(38+i%2*12),1.08-(t-.3)*.35, 'url(#leaf)')
        } else {
          const size=(.92-(t-.3)*.36) * (.86 + ((i*3+branch*2)%5)*.06)
          body += `<g transform="translate(${n(p.x)} ${n(p.y)}) rotate(${n(tangent+side*(32+(i*7+branch*3)%23))}) scale(${size})"><path d="M0 0C-13-8-27-6-24-16-21-24-12-17-13-24-31-28-31-40-20-41-7-38-10-48-4-55 5-61 12-50 8-41 22-48 30-36 16-28 32-24 26-12 12-15 17-5 5-2 0 0Z" fill="${i%2 ? '#a4b9ad' : '#bac9be'}" stroke="#e5eae1" stroke-width="1.2"/><path d="M0-2L-2-49M-1-12L-16-17M-1-24L17-32" stroke="#e5ece5" stroke-width="1" fill="none"/></g>`
        }
      }
    })
  }
  return svg(body, '0 0 400 400')
}
