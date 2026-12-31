import type { FlowerEntry, GreenId, VaseId } from '../types/bouquet'
import { foliageStemRoots } from './floristSvg'
import { GLASS_BOTTLES } from './glassArt'
import { arrangedFlowers, flowerGeometry, greenGeometry, SCENE, stemBend } from './bouquetGeometry'

type Slot = Pick<ReturnType<typeof flowerGeometry>, 'x' | 'y' | 'rotate' | 'scale' | 'stemHeight'>
type Stem = { x: number; y: number; slope: number; width: number }
type Placement = { entry: FlowerEntry; slot: Slot }
const n = (v: number) => Math.round(v * 100) / 100
const point = (x: number, y: number) => n(x) + ' ' + n(y)

/** Continue the tangent of the actual stem, including any reflow for dense bouquets. */
export function flowerStemJoin(entry: FlowerEntry, count: number, slot: Slot = flowerGeometry(entry.flowerId, entry.slotIndex, count)): Stem {
  const angle = slot.rotate * Math.PI / 180
  const dx = -stemBend(entry.slotIndex, slot.stemHeight) * .35
  const dy = slot.stemHeight * .32
  return {
    x: slot.x * SCENE.unit,
    y: slot.y * SCENE.unit,
    slope: (dx * Math.cos(angle) - dy * Math.sin(angle)) / (dx * Math.sin(angle) + dy * Math.cos(angle)),
    width: (entry.flowerId === 'sunflower' || entry.flowerId === 'hydrangea' ? 6.6 : 5.1) * slot.scale
  }
}

export function foliageJoins(id: GreenId, vessel: VaseId = 'pinkRound') {
  const green = greenGeometry(id, vessel)
  const angle = green.rotate * Math.PI / 180
  const c = Math.cos(angle), s = Math.sin(angle)
  return foliageStemRoots(id).map(root => {
    const gx = green.left + root.x / root.sourceWidth * green.width
    const gy = green.top + root.y / root.sourceHeight * green.height
    const slope = root.slope * (green.width / root.sourceWidth) / (green.height / root.sourceHeight)
    return {
      x: gx * c - gy * s,
      y: gx * s + gy * c,
      slope: (slope * c - s) / (slope * s + c),
      width: root.width * green.width / root.sourceWidth
    }
  })
}

export function submergedStemsSvg(id: VaseId, flowers: FlowerEntry[], greenId: GreenId = 'none', placement?: readonly Placement[]) {
  // The twine jar is hand-painted with its own off-centre neck. Preserve its
  // original ceramic-blue wash and knot, glazing the water behind the twine.
  const jar = id === 'glassJar'
  const bottle = jar ? {
    cx: 151, cy: 64, rx: 58, ry: 12, water: 210, waterRx: 75, bottom: 299, base: 69, baseDepth: 19,
    body: 'M93 64H209V117Q227 136 226 173V298A75 21 0 0 1 76 298V173Q76 135 93 117Z'
  } : GLASS_BOTTLES[id]
  if (!bottle || (!jar && !Object.prototype.hasOwnProperty.call(GLASS_BOTTLES, id))) return undefined

  const layout = placement || arrangedFlowers(flowers, id)
  const stems = layout.map(({ entry, slot }) => flowerStemJoin(entry, flowers.length, slot))
  const joins = [...foliageJoins(greenId, id), ...stems]
  if (!joins.length && !jar) return undefined

  const sx = SCENE.vaseWidth / 320, sy = SCENE.vaseHeight / 380
  const { cx, cy, rx, ry, water, bottom, base, baseDepth, waterRx } = bottle

  const paths = joins.map((join, i) => {
    // Convert the last point and tangent of the exposed part to bottle coordinates.
    const x = cx + join.x / sx, y = cy + join.y / sy, slope = join.slope * sy / sx
    const width = join.width / sx
    const phase = i * 2.4 + 1.25
    // Keep the ends well inside even the narrowest neck, staggering their
    // position and depth so a large bouquet doesn't end in a single line.
    const foot = .72 * Math.tanh((x - cx + slope * 184) / base + .47 * Math.sin(phase))
    const ex = cx + base * foot
    const ey = bottom + baseDepth * Math.sqrt(1 - foot * foot) - 18 - 18 * Math.pow(Math.sin(phase - 1.22), 2)
    const wy = water + Math.cos(phase) * 2
    const wx = cx + Math.max(-waterRx * .79, Math.min(waterRx * .79, x - cx + (ex - x) * (wy - y) / (ey - y)))
    const bend = (wx - cx) / waterRx * 6.5 + Math.sin(phase) * 1.6
    const drift = (ex - wx) / (ey - wy)

    // Short overlap inside the lip. At the water surface a small displacement
    // and increase in apparent width convey refraction without breaking the stem.
    const top = `M${point(x - slope * 1.7, y - 1.7)}C${point(x + slope * 25, y + 25)} ${point(wx - drift * 34 + Math.sin(phase * 2) * 4, wy - 34)} ${point(wx, wy)}`
    const lower = `M${point(wx, wy - .5)}l${n(bend)} 2.5Q${point(wx + bend * .7 + (ex - wx) * .53, (wy + ey) / 2)} ${point(ex, ey)}`
    const tint = ['#63754b', '#788b56', '#697d4c', '#536e50'][i % 4]
    const sheen = width < 3 ? '' : `<path d="${top}${lower}" transform="translate(${n(-width * .23)} 0)" stroke="#e3e5af" stroke-opacity=".4" stroke-width="${n(width * .22)}"/>`
    const cut = width < 3 ? '' : `<ellipse cx="${n(ex)}" cy="${n(ey + 1)}" rx="${n(width * .5)}" ry="${n(width * .24)}" fill="#e3d99e" opacity=".8" transform="rotate(${n(Math.sin(phase) * 23)} ${n(ex)} ${n(ey + 1)})"/>`
    const ripple = joins.length > 5 ? '' : `<path d="M${point(wx - width, wy + 1)}q${point(width * 1.16, 3.5)} ${point(width * 2.3, -.5)}" stroke="#faf6db" stroke-opacity=".72" stroke-width="1.4"/>`
    return `<path d="${top}" stroke="${tint}" stroke-width="${n(width)}"/>
      <path d="${lower}" stroke="url(#under)" stroke-width="${n(width * 1.23)}"/>${sheen}${cut}${ripple}`
  }).join('')
  const surface = jar ? `<g clip-path="url(#stem-inside)">
    <path d="M75 210H227V330H75Z" fill="#96bdc4" opacity=".36"/>
    <ellipse cx="151" cy="210" rx="75" ry="14" fill="#d8eeee" opacity=".72" stroke="#7197a2" stroke-width="1.65"/>
  </g>` : ''
  const gleam = jar ? `<path d="M76 210A75 14 0 0 0 226 210" stroke="#fafbf2" stroke-width="2.5" opacity=".9" fill="none"/>
    <path d="M87 211Q98 217 128 219M191 223Q212 220 220 215M130 310Q173 316 204 303" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".8" fill="none"/>
    <path d="M95 200Q96 167 106 151L110 160Q103 174 104 203L103 267 98 288Z" fill="#fffaf1" opacity=".55"/>
    <path d="M212 168L215 186 213 263 208 291 208 227Z" fill="#e8fcff" opacity=".68"/>` : ''
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 380">
    <defs>
      <clipPath id="stem-inside"><path d="${bottle.body}"/><ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}"/></clipPath>
      <linearGradient id="under" gradientUnits="userSpaceOnUse" x1="0" y1="${water}" x2="0" y2="${bottom}">
        <stop stop-color="#98a875"/><stop offset=".14" stop-color="#567760" stop-opacity=".93"/>
        <stop offset=".76" stop-color="#60825c" stop-opacity=".76"/><stop offset="1" stop-color="#81966e" stop-opacity=".85"/>
      </linearGradient>
    </defs>
    ${surface}
    <g clip-path="url(#stem-inside)" opacity="${jar ? .72 : 1}" fill="none" stroke-linecap="round" stroke-linejoin="round">${paths}</g>
    ${gleam}
  </svg>`
}
