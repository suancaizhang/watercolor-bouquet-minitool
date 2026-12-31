import type { VaseId } from '../types/bouquet'

// Hermite knots store [y, radius, dr/dy] in the 320 × 380 artwork space.
// Both walls, the highlights and the water surface use the same profile.
type Knot = [number, number, number]
type Side = -1 | 1
const n = (x: number) => Math.round(100 * x) / 100
const CX = 160
const svg = (content: string) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 380">${content}</svg>`

function blownGlass(ry: number, water: number, foot: number, profile: Knot[]) {
  const [cy, rx] = profile[0]
  const [bottom, base] = profile[profile.length - 1]
  const radiusAt = (y: number) => {
    if (y <= cy) return rx
    const i = profile.findIndex(k => k[0] >= y)
    if (i < 0) return base
    const [a, x, s] = profile[i - 1], [b, z, t] = profile[i]
    const v = (y - a) / (b - a), u = 1 - v
    return u * u * (1 + 2 * v) * x + v * v * (1 + 2 * u) * z + u * v * (u * s - v * t) * (b - a)
  }
  const wall = (side: Side, reverse = false) => {
    const knots = reverse ? profile.slice().reverse() : profile
    let path = ''
    for (let i = 1; i < knots.length; i++) {
      const [a, x, s] = knots[i - 1], [b, z, t] = knots[i]
      const dy = (b - a) / 3
      path += `C${n(CX + side * (x + s * dy))} ${n(a + dy)} ${n(CX + side * (z - t * dy))} ${n(b - dy)} ${CX + side * z} ${b}`
    }
    return path
  }
  const baseDepth = foot - bottom
  const outline = `M${CX - rx} ${cy}${wall(-1)}A${base} ${baseDepth} 0 0 0 ${CX + base} ${bottom}${wall(1, true)}`
  const waterRx = n(radiusAt(water) - 3.3)
  const waterRy = n(waterRx * .195)
  const face = `${outline}A${rx} ${ry} 0 0 1 ${CX - rx} ${cy}Z`
  return { body: outline + 'Z', face, cx: CX, cy, rx, ry, water, bottom, base, baseDepth, waterRx, waterRy, outline, radiusAt }
}

type Bottle = ReturnType<typeof blownGlass>

export const GLASS_BOTTLES: Partial<Record<VaseId, Bottle>> = {
  glassCylinder: blownGlass(13, 204, 337, [
    [54, 73, -.09], [69, 72, -.012], [254, 72.5, .006], [316, 72, -.02], [323, 69, -1]
  ]),
  glassWaist: blownGlass(13, 218, 342, [
    [64, 67, -.07], [87, 62, -.31], [163, 43, 0], [205, 51, .31], [295, 81, .29], [318, 86, .02], [325, 82, -1.1]
  ]),
  glassFlared: blownGlass(19, 207, 331, [
    [74, 112, -.31], [117, 95, -.47], [176, 65, -.38], [215, 55, -.1], [309, 48, -.07], [320, 45, -.55]
  ]),
  tallSlender: blownGlass(10, 208, 339, [
    [33, 41, -.05], [49, 40.5, .015], [310, 48.4, .036], [323, 48, -.14], [329, 46, -.7]
  ])
}

// Horizontal brush strokes follow an ellipse. Splitting the upper and lower
// arcs lets the back of the lip disappear behind the stems.
function arc(rx: number, ry: number, cy: number, side: Side, from = -1, to = 1) {
  const xy = (t: number) => `${n(CX + rx * t)} ${n(cy + side * ry * Math.sqrt(1 - t * t))}`
  return `M${xy(from)}A${rx} ${ry} 0 0 ${side < 0 ? 1 : 0} ${xy(to)}`
}

function brush(d: string, color: string, width: number, opacity: number) {
  return `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" stroke-opacity="${opacity}" stroke-linecap="round"/>`
}

function lip(b: Bottle, side: Side) {
  const { rx, ry, cy } = b
  const rim = (delta: number, from = -1, to = 1) => arc(rx, ry, cy + delta, side, from, to)
  const near = side > 0
  return brush(rim(2), '#44686e', 4.8, near ? .54 : .27)
    + brush(rim(0), '#87afb0', 4.3, .83)
    + brush(rim(4.6, -.97, .96), '#577983', 2.1, near ? .62 : .25)
    + brush(rim(3.2, -.72, .94), '#c5dcdf', 1.9, near ? .87 : .49)
    + brush(rim(-.7), '#fafced', 2, .75)
    + brush(rim(1, near ? -.34 : -.88, .63), '#547376', 1.35, .74)
    + brush(rim(-.4, -.97, near ? -.71 : -.56), '#fffefa', 3.7, .95)
    + brush(rim(1, .67, .89), '#ffffff', 2.6, .88)
    + brush(rim(2.9, -.86, -.46), '#c2ded8', 1.8, .88)
    + brush(rim(4.2, -.63, -.5), '#fcfcfa', 2.2, .96)
    + brush(rim(0, .12, .38), '#ffedcd', 1.7, .95)
}

// Uneven pools of pale celadon, reflected peach and cold slate pick up
// the paper. Each uses the local profile so the wash wraps a curved vessel.
function washes(b: Bottle) {
  const spot = (t: number, u: number, w: number, h: number, color: string, alpha: number) => {
    const y = b.cy + (b.bottom - b.cy) * t
    const radius = b.radiusAt(y), x = CX + radius * u
    return `<ellipse transform="translate(${n(x)} ${n(y)}) scale(${n(radius * w)} ${h})" rx="1" ry="1" fill="url(#${color})" opacity="${alpha}"/>`
  }
  return spot(.17, -.73, .36, 84, 'milk', .87)
    + spot(.24, .56, .31, 66, 'blush', .48)
    + spot(.04, .23, 1.7, 41, 'blue', .61)
    + spot(.51, -.3, .6, 49, 'milk', .39)
    + spot(.79, .63, .62, 68, 'blue', .62)
    + spot(.82, -.31, 1.1, 46, 'milk', .44)
    + spot(.99, -.64, .59, 30, 'blue', .89)
    + spot(.94, .45, .65, 26, 'blush', .72)
}

function wash(id: string, color: string) {
  // Explicit user units keep transformed washes consistent on Canvas and WebView.
  return `<radialGradient id="${id}" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="1">
    <stop stop-color="${color}" stop-opacity=".7"/>
    <stop offset=".7" stop-color="${color}" stop-opacity=".29"/>
    <stop offset=".85" stop-color="${color}" stop-opacity=".24"/>
    <stop offset="1" stop-color="${color}" stop-opacity="0"/>
  </radialGradient>`
}

// One transparent wash behind the cut flowers. No contour closes across
// the mouth. In particular, don't stroke the clip path's straight top edge.
function back(b: Bottle) {
  const { cy, rx, ry, water, waterRx: wr, waterRy: h, base, bottom, baseDepth } = b
  return `<defs>
    <clipPath id="bowl"><path d="${b.face}"/></clipPath>
    ${wash('milk', '#f9fff7')}${wash('blue', '#588998')}${wash('blush', '#ffdcc0')}
    <linearGradient id="tint" y2="0">
      <stop stop-color="#597e85" stop-opacity=".4"/><stop offset=".11" stop-color="#a0c8c4" stop-opacity=".24"/>
      <stop offset=".29" stop-color="#fffdf5" stop-opacity=".18"/><stop offset=".52" stop-color="#f1e3cb" stop-opacity=".07"/>
      <stop offset=".8" stop-color="#9fb3be" stop-opacity=".24"/><stop offset="1" stop-color="#688998" stop-opacity=".34"/>
    </linearGradient>
    <linearGradient id="water" x2=".08" y2="1">
      <stop stop-color="#b9d9d4" stop-opacity=".41"/><stop offset=".13" stop-color="#8cbfc0" stop-opacity=".29"/>
      <stop offset=".64" stop-color="#79a3ae" stop-opacity=".22"/><stop offset="1" stop-color="#467a85" stop-opacity=".52"/>
    </linearGradient>
  </defs>
  <path d="${b.face}" fill="url(#tint)"/>
  <ellipse cx="160" cy="${cy}" rx="${rx}" ry="${ry}" fill="#92b6b3" opacity=".18"/>
  <g clip-path="url(#bowl)">
    <path d="M${160 - wr} ${water}A${wr} ${h} 0 0 1 ${160 + wr} ${water}H290V352H30V${water}Z" fill="url(#water)"/>
    <ellipse cx="160" cy="${water}" rx="${wr}" ry="${h}" fill="#fffef1" opacity=".29"/>
    ${brush(arc(wr, h, water, -1), '#69969a', 2.5, .72)}
    ${brush(arc(wr, h, water - 1, -1, -.89, .53), '#fffefa', 1.6, .82)}
    ${washes(b)}
    <ellipse cx="160" cy="${bottom - 5}" rx="${base - 2}" ry="${baseDepth}" fill="#8db6be" opacity=".36"/>
    ${brush(arc(base - 2, baseDepth, bottom - 5, -1), '#587683', 2.1, .4)}
  </g>${lip(b, -1)}`
}

// A reflection is a sequence of [fraction down the vase, fraction of
// radius, brush width]. Vary both edges to avoid flat rectangular glints.
type Mark = [number, number, number]
function glaze(b: Bottle, side: Side, color: string, opacity: number, marks: Mark[]) {
  const points = marks.map(([t, r, w]) => {
    const y = b.cy + t * (b.bottom - b.cy)
    const radius = b.radiusAt(y)
    return [CX + side * radius * r, y, w * Math.min(1, radius / 60)]
  })
  const edge = (reverse: boolean) => {
    const a = (reverse ? points.slice().reverse() : points).map(([x, y, w]) => [x + (reverse ? -1 : 1) * w * .5, y])
    return a.map(([x, y], i) => {
      if (!i) return (reverse ? 'L' : 'M') + n(x) + ' ' + n(y)
      const [px, py] = a[i - 1], prev = a[Math.max(0, i - 2)], next = a[Math.min(a.length - 1, i + 1)]
      const d = (y - py) / 3
      const s1 = (x - prev[0]) / (y - prev[1])
      const s2 = (next[0] - px) / (next[1] - py)
      return `C${n(px + d * s1)} ${n(py + d)} ${n(x - d * s2)} ${n(y - d)} ${n(x)} ${n(y)}`
    }).join('')
  }
  return `<path d="${edge(false)}${edge(true)}Z" fill="${color}" opacity="${opacity}"/>`
}

function reflections(b: Bottle) {
  return glaze(b, -1, '#527f84', .33, [[.02, .96, 0], [.1, .925, 5], [.32, .9, 7], [.52, .94, 6], [.6, .9, 9], [.84, .92, 4], [.99, .93, 0]])
    + glaze(b, 1, '#628b95', .26, [[.03, .89, 1], [.22, .81, 13], [.43, .78, 10], [.56, .82, 14], [.67, .78, 10], [.81, .88, 9], [1, .92, 3]])
    + glaze(b, 1, '#fbdab3', .22, [[.035, .61, 0], [.15, .59, 8], [.33, .66, 6], [.46, .57, 0]])
    + glaze(b, -1, '#effff5', .21, [[.12, .68, 1], [.19, .73, 16], [.22, .7, 19], [.29, .72, 23], [.43, .68, 17], [.57, .67, 12], [.63, .64, 16], [.81, .67, 12], [.92, .68, 8], [.96, .57, 0]])
    + glaze(b, -1, '#fffefa', .94, [[.072, .69, 1], [.082, .684, 6.9], [.123, .688, 9], [.152, .694, 10.6], [.183, .692, 7.5], [.206, .7, 8], [.226, .706, 3], [.238, .73, 0]])
    + glaze(b, -1, '#ffffff', .75, [[.101, .55, 1], [.12, .55, 3.7], [.15, .56, 3.4], [.178, .57, 2.1], [.21, .55, 0]])
    + glaze(b, -1, '#ffffff', .73, [[.255, .65, 0], [.26, .648, 4.5], [.3, .644, 4.2], [.353, .644, 1], [.393, .635, 0]])
    + glaze(b, -1, '#fffefa', .77, [[.353, .79, 0], [.44, .72, 2.4], [.48, .72, 0]])
    + glaze(b, -1, '#fffdf1', .65, [[.654, .74, 0], [.676, .72, 5], [.72, .71, 10], [.76, .69, 11], [.79, .7, 8], [.811, .709, 9], [.88, .7, 6], [.89, .68, 0]])
    + glaze(b, 1, '#f6fff9', .71, [[.057, .89, 0], [.133, .88, 3.6], [.23, .86, 3.1], [.395, .9, 2], [.465, .86, 0]])
    + glaze(b, 1, '#f7fff9', .56, [[.51, .72, 0], [.56, .7, 3.5], [.68, .64, 2], [.71, .61, 0]])
    + glaze(b, -1, '#ecfff0', .5, [[.65, .45, 0], [.69, .44, 2.6], [.71, .43, 3.1], [.84, .39, 1.7], [.9, .38, 0]])
    + glaze(b, 1, '#628597', .49, [[.65, .72, 0], [.715, .74, 5.3], [.76, .72, 3.6], [.91, .74, 2], [.928, .71, 0]])
    + glaze(b, 1, '#fff5df', .76, [[.67, .886, 0], [.75, .86, 3], [.86, .83, 4], [.94, .88, 0]])
}

function waterLine(b: Bottle) {
  const { water, waterRx: r, waterRy: h } = b
  const surface = (delta: number, from = -1, to = 1) => arc(r, h, water + delta, 1, from, to)
  return `<path d="${surface(0)}H290V350H30V${water}Z" fill="url(#pool)"/>`
    + brush(arc(r * .83, h * .67, water, 1, -.82, -.38), '#fffef8', 2.3, .76)
    + brush(arc(r * .85, h * .51, water + 1, 1, .53, .83), '#e9f5eb', 1.5, .62)
    + brush(surface(1), '#4d898b', 4.9, .39)
    + brush(surface(2, -.94, .78), '#617e82', 1.4, .68)
    + brush(surface(-.6), '#f5ffff', 2.5, .71)
    + brush(surface(-.4, -.97, -.57), '#ffffff', 3.6, .98)
    + brush(surface(-.4, .62, .88), '#fff9eb', 3.5, .84)
    + brush(surface(3.1, .41, .87), '#c5e3e0', 1.6, .77)
    + brush(surface(4, -.2, .22), '#eaf7e4', 1.4, .71)
}

function foot(b: Bottle) {
  const { base, bottom, baseDepth: h } = b
  const ring = (dy: number, a = -1, z = 1) => arc(base, h, bottom + dy, 1, a, z)
  return brush(ring(-5.5), '#447782', 11, .52)
    + brush(ring(-8.7, -.97, .94), '#d8e9d9', 3.2, .76)
    + brush(ring(-5.2, -.98, -.51), '#fffef8', 4, .95)
    + brush(ring(-2.9, -.72, .72), '#375b69', 2.2, .78)
    + brush(ring(-4.9, .35, .89), '#f6e2c8', 4.3, .75)
    + brush(ring(-4.9, -.5, .13), '#c8e8e4', 1.6, .84)
    + brush(ring(-10.5, -.44, -.1), '#fffdfa', 3.4, .81)
    + brush(ring(-13, -.94, .78), '#52878c', 1.4, .52)
    + brush(ring(-17.2, .09, .59), '#eaf3e1', 2.8, .6)
    + brush(arc(base * .84, h * .32, bottom - 1.2, 1, -.77, .12), '#6a8d8e', 1.8, .66)
    + brush(ring(-.9, -.89, .42), '#f4fbf3', 1.8, .74)
}

// One small dry-brush tile keeps poster rendering independent of SVG filters.
function granulation() {
  let seed = 37
  const rand = (max: number) => {
    seed = seed * 16807 % 2147483647
    return Math.floor(seed / 2147483647 * max)
  }
  const flecks = (color: string, opacity: number, w: number) => {
    let d = ''
    for (let i = 0; i < 60; i++) d += `M${rand(57)} ${rand(61)}l${rand(4) - 2} ${rand(5) - 2} ${rand(5) - 2} ${rand(4) - 2}`
    return brush(d, color, w, opacity)
  }
  return `<pattern id="grain" width="57" height="61" patternUnits="userSpaceOnUse" patternTransform="scale(.83 .77) rotate(23)">
    ${flecks('#264e63', .112, 1.73)}${flecks('#fbfffb', .132, 1.9)}${flecks('#fffaf0', .146, .82)}
  </pattern>`
}

function bubbles(b: Bottle) {
  return [
    [-.89, .26, 2.4], [-.85, .205, 1.25], [-.9, .65, 1.7], [-.3, .82, 1.4],
    [.32, .29, 1.55], [.76, .42, 2.75], [.74, .49, 1.35], [.89, .69, 1.5]
  ].map(([u, v, r]) => {
    const y = b.water + (b.bottom - b.water) * (v + .049 * Math.sin(r * b.rx))
    const x = n(CX + b.radiusAt(y) * u)
    return `<circle cx="${x}" cy="${n(y)}" r="${r}" fill="#f5f9e9" stroke="#376b7b" stroke-width=".65" opacity=".47"/><circle cx="${n(x - r * .32)}" cy="${n(y - r * .32)}" r="${n(r * .43)}" fill="#fff" opacity=".87"/>`
  }).join('')
}

function front(b: Bottle) {
  return `<defs>
    ${granulation()}
    <clipPath id="glaze"><path d="${b.face}"/></clipPath>
    <linearGradient id="pool" x2="1" y2=".2">
      <stop stop-color="#52949f" stop-opacity=".57"/><stop offset=".18" stop-color="#b9ebed" stop-opacity=".32"/>
      <stop offset=".35" stop-color="#def2ec" stop-opacity=".1"/><stop offset=".67" stop-color="#79a8b2" stop-opacity=".21"/>
      <stop offset=".86" stop-color="#fffbeb" stop-opacity=".19"/><stop offset="1" stop-color="#466678" stop-opacity=".58"/>
    </linearGradient>
    <linearGradient id="edge" x2=".92" y2=".24">
      <stop stop-color="#3e6a6d" stop-opacity=".91"/><stop offset=".19" stop-color="#87aaa7" stop-opacity=".65"/>
      <stop offset=".42" stop-color="#538089" stop-opacity=".91"/><stop offset=".63" stop-color="#809da0" stop-opacity=".61"/>
      <stop offset=".84" stop-color="#47717e" stop-opacity=".87"/><stop offset="1" stop-color="#374e5e" stop-opacity=".86"/>
    </linearGradient>
  </defs>
  <g clip-path="url(#glaze)">${waterLine(b)}${reflections(b)}${foot(b)}
    <path d="${b.face}" fill="url(#grain)" opacity=".51"/>
    ${brush(b.outline, 'url(#grain)', 26, .88)}${bubbles(b)}
  </g>
  ${brush(b.outline, '#7397a1', 5, .45)}
  ${brush(b.outline, 'url(#edge)', 1.7, .90)}
  ${lip(b, 1)}`
}

// Each vessel has two static layers independent of the current flowers.
const plates: Partial<Record<VaseId, { back: string; front: string }>> = {}
function art(id: VaseId) {
  const bottle = GLASS_BOTTLES[id]
  if (!bottle || !Object.prototype.hasOwnProperty.call(GLASS_BOTTLES, id)) return undefined
  if (!plates[id]) plates[id] = { back: back(bottle), front: front(bottle) }
  return plates[id]
}

// Back → sprigs → submerged stems → front. Only thumbnails need the
// combined sprite. Keeping the two layers distinct avoids double tinting.
export function glassBackSvg(id: VaseId) {
  const b = art(id)
  return b ? svg(b.back) : undefined
}

export function glassFrontSvg(id: VaseId) {
  const b = art(id)
  return b ? svg(b.front) : undefined
}

export function floristVaseSvg(id: VaseId) {
  const b = art(id)
  return b ? svg(b.back + b.front) : undefined
}
