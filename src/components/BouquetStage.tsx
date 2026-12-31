import { Fragment, useLayoutEffect, useRef, useState } from 'react'
import paper from '../assets/paper.jpg'
import { flowerName, moodById } from '../config/bouquetAssets'
import type { FlowerEntry } from '../types/bouquet'
import { paintBouquet } from './bouquetScene'
import type { StillLife } from './bouquetScene'
import BlessingBubble from './BlessingBubble'
import { Icon } from './Icon'

interface Props {
  design: StillLife
  active?: FlowerEntry
  onFlower?: (entry?: FlowerEntry) => void
  onExpand?: () => void
  onInspire?: () => void
  onUndo?: () => void
  line?: string
  miniature?: boolean
}

type Target = { id: string; x: number; y: number; size: number }
type Zone = Target & { diameter: number; clipPath?: string }

// Divide overlapping tap circles in proportion to the two flower sizes.
// Each centre stays tappable regardless of the draw order, even among
// twelve overlapping sprays.
function flowerZones(points: Target[]): Zone[] {
  const radius = (point: Target) => Math.max(22, point.size * .37)
  return points.map(point => {
    const r = radius(point)
    let corners = [[-r, -r], [r, -r], [r, r], [-r, r]]
    let clipped = false
    for (const other of points) {
      const dx = other.x - point.x, dy = other.y - point.y
      const d = dx * dx + dy * dy
      const span = r + radius(other)
      if (!d || d >= span * span) continue
      const offset = ([x, y]: number[]) => x * dx + y * dy - d * r / span
      const next: number[][] = []
      for (let i = 0; i < corners.length; i++) {
        const a = corners[i], b = corners[(i + 1) % corners.length]
        const u = offset(a), v = offset(b)
        if (u <= 0) next.push(a)
        if ((u > 0) !== (v > 0)) {
          const t = u / (u - v)
          next.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t])
        }
      }
      corners = next
      clipped = true
    }
    const css = (v: number) => (50 + v * 50 / r).toFixed(3) + '%'
    const polygon = clipped ? 'polygon(' + corners.map(([x, y]) => css(x) + ' ' + css(y)).join(',') + ')' : undefined
    return { ...point, diameter: r * 2, clipPath: polygon }
  })
}

export default function BouquetStage({ design, active, onFlower, onExpand, onInspire, onUndo, line, miniature }: Props) {
  const holder = useRef<HTMLDivElement>(null)
  const [hits, setHits] = useState<Zone[]>([])
  const [error, setError] = useState(false)
  const [retry, setRetry] = useState(0)
  const { vaseId, greenId, flowers, moodId } = design
  const mood = moodById(moodId)
  // Names and messages don't affect the painting. In particular, typing a long
  // wish should never restart an animation or spin up another export canvas.
  const key = [vaseId, greenId, moodId, ...flowers.map(entry => entry.id + entry.flowerId)].join('/')
  useLayoutEffect(() => {
    const mount = holder.current
    if (!mount) return
    let seq = 0
    let width = 0, height = 0
    let loaded = !!mount.firstChild
    let scheduled = 0
    const draw = () => {
      const w = mount.clientWidth, h = mount.clientHeight
      if (!w || !h || (w === width && h === height)) return
      width = w
      height = h
      const current = ++seq
      const canvas = document.createElement('canvas')
      const scale = Math.min(miniature ? 1.5 : Math.max(2, window.devicePixelRatio || 1), 3, 1520 / Math.max(w, h))
      canvas.width = Math.round(w * scale)
      canvas.height = Math.round(h * scale)
      const ctx = canvas.getContext('2d')
      if (!ctx) return setError(true)
      ctx.scale(scale, scale)
      const pad = miniature ? 3 : Math.max(6, h * .023)
      paintBouquet(ctx, design, { x: pad, y: pad, width: w - pad * 2, height: h - pad * 2 })
        .then(points => {
          if (seq !== current) return
          // Atomically swap the finished frame. Keep the last arrangement on
          // screen while new bitmaps are being decoded.
          if (!loaded && !miniature) canvas.className = 'stage__arrive'
          if (mount.firstChild) mount.replaceChild(canvas, mount.firstChild)
          else mount.appendChild(canvas)
          loaded = true
          if (!miniature) setHits(flowerZones(points))
          setError(false)
        }).catch(() => { if (seq === current) setError(true) })
    }
    const update = () => { cancelAnimationFrame(scheduled); scheduled = requestAnimationFrame(draw) }
    // Defer invisible thumbnails in a full flower album. A tiny gallery
    // shouldn't require twenty full scene decodes before it can be used.
    const lazy = miniature && typeof IntersectionObserver === 'function'
      ? new IntersectionObserver(entries => {
        if (!entries.some(item => item.isIntersecting)) return
        lazy?.disconnect()
        draw()
      }, { rootMargin: '160px' }) : undefined
    if (lazy) lazy.observe(mount)
    else { draw(); update() }
    const observer = typeof ResizeObserver === 'function' ? new ResizeObserver(update) : undefined
    if (!lazy) observer?.observe(mount)
    window.addEventListener('resize', update)
    return () => {
      seq++
      cancelAnimationFrame(scheduled)
      lazy?.disconnect()
      observer?.disconnect()
      window.removeEventListener('resize', update)
    }
  }, [key, retry, miniature])

  return <div className={`stage stage--${moodId}${miniature ? ' stage--mini' : ''}`} style={{
    color: mood.ink, background: `radial-gradient(ellipse at 40% 43%, ${mood.top} 15%, ${mood.bottom} 75%, ${mood.swatch} 140%)`
  }}>
    <div className='stage__paper' aria-hidden='true' style={{ backgroundImage: `url("${paper}")` }} />
    <div className='stage__painting'>
      <div className='stage__canvas' ref={holder} role='img' aria-label={flowers.map(f => flowerName(f.flowerId)).join('、') || '等待插花'} />
      {onFlower && hits.map(hit => {
        const entry = flowers.find(item => hit.id === item.id)
        if (!entry) return null
        const rect = { left: hit.x, top: hit.y, width: hit.diameter, height: hit.diameter }
        return <Fragment key={entry.id}>
          <button className='stage__target' aria-pressed={active?.id === entry.id}
            aria-label={`查看${entry.contributorName}的${flowerName(entry.flowerId)}`}
            onClick={() => onFlower(active?.id === entry.id ? undefined : entry)}
            style={{ ...rect, clipPath: hit.clipPath, WebkitClipPath: hit.clipPath }} />
          <span aria-hidden='true' className='stage__halo' style={rect}/>
        </Fragment>
      })}
    </div>
    {!miniature && !flowers.length && <span className='stage__empty'>选一枝花，开始搭配</span>}
    {active && onFlower ? <div className='stage__bubble'><BlessingBubble entry={active} onClose={() => onFlower()} /></div>
      : line && <div className='stage__verse'><span>{line}</span></div>}
    {onInspire && <div className='stage__tools'>
      <button className='studio-tool inspire' onClick={onInspire}><Icon name='shuffle' size={17}/>换一束</button>
      {onUndo && <button className='studio-tool' aria-label='撤销上次搭配' onClick={onUndo}><Icon name='undo' size={18}/></button>}
    </div>}
    {onExpand && <button className='studio-tool stage__expand' aria-label='放大花束' onClick={onExpand}><Icon name='expand'/></button>}
    {error && !miniature && <button className='stage__retry' onClick={() => setRetry(n => n + 1)}>图片加载失败，点此重试</button>}
  </div>
}

