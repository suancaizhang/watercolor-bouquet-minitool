import { useEffect, useRef, useState } from 'react'
import { FLOWER_OPTIONS, GREEN_OPTIONS, MAX_CREATOR_FLOWERS, MAX_NAME_LENGTH, MOOD_OPTIONS, VASE_OPTIONS, flowerName } from '../config/bouquetAssets'
import type { FlowerId, GreenId, MoodId, VaseId } from '../types/bouquet'
import { FlowerArt, GreenArt, VaseArt } from './WatercolorArt'
import { Icon } from './Icon'
import paper from '../assets/paper.jpg'

interface Props {
  contributor: boolean
  recipient?: string
  selectedFlowers: FlowerId[]
  vaseId: VaseId
  greenId: GreenId
  moodId: MoodId
  name: string
  message: string
  busy: boolean
  error?: string
  onToggleFlower: (id: FlowerId) => void
  onVase: (id: VaseId) => void
  onGreen: (id: GreenId) => void
  onMood: (id: MoodId) => void
  onName: (value: string) => void
  onWrite: () => void
  onSelection: () => void
  onSubmit: () => void
  onCancel: () => void
}

const tabs = [
  ['flower', '花材'], ['vase', '花瓶'], ['leaf', '配叶'], ['mood', '氛围']
] as const
const groups = [['focal', '主花'], ['filler', '配花'], ['line', '线条']] as const
const first: FlowerId[] = ['peony', 'daisy', 'ranunculus', 'rosePink', 'tulip', 'sunflower', 'hydrangea', 'lily']
const blooms = [...first.map(id => FLOWER_OPTIONS.find(item => item.id === id)!), ...FLOWER_OPTIONS.filter(item => !first.includes(item.id))]
const vases = [...VASE_OPTIONS.slice(4), ...VASE_OPTIONS.slice(0, 4)]
const greens = GREEN_OPTIONS.filter(item => item.id !== 'none')

function Mark() {
  return <span className='asset-tile__check'><Icon name='check' size={12} /></span>
}

export default function CreatorControls(props: Props) {
  const [tab, setTab] = useState<typeof tabs[number][0]>('flower')
  const [group, setGroup] = useState<typeof groups[number][0]>('focal')
  const [page, setPage] = useState(0)
  const [wide, setWide] = useState(window.innerWidth >= 960)
  const swipe = useRef<{ x: number; y: number }>()
  const catalog = useRef<HTMLDivElement>(null)
  const name = useRef<HTMLInputElement>(null)
  const { contributor, selectedFlowers, vaseId, greenId, moodId, message } = props
  const active = tab === 'vase' ? vases.find(item => item.id === vaseId) : greens.find(item => item.id === greenId)
  useEffect(() => {
    const onResize = () => {
      const desktop = window.innerWidth >= 960
      setWide(desktop)
      if (desktop) setPage(0)
    }
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [])
  useEffect(() => {
    if (props.error && selectedFlowers.length && !props.name.trim()) name.current?.focus()
  }, [props.error])
  const options = blooms.filter(option => option.group === group)
  const count = wide ? 15 : 8
  const pages = Math.ceil(options.length / count)
  const paged = tab === 'flower' && pages > 1
  useEffect(() => {
    const grid = catalog.current
    if (!grid || !paged) return
    // Some browsers start a fling even with no horizontal scroll range.
    // Stop only horizontal drags, otherwise they swallow the next tap.
    const move = (event: TouchEvent) => {
      if (!swipe.current || !event.cancelable || event.touches.length !== 1) return
      const dx = Math.abs(event.touches[0].clientX - swipe.current.x)
      const dy = Math.abs(event.touches[0].clientY - swipe.current.y)
      if (dx > 8 && dx > dy * 1.5) event.preventDefault()
    }
    grid.addEventListener('touchmove', move, { passive: false })
    return () => {
      grid.removeEventListener('touchmove', move)
      swipe.current = undefined
    }
  }, [paged, group, page])
  const selected = selectedFlowers.map(id => flowerName(id))
  const title = contributor ? '添一枝花' : '搭配花束'
  const countText = selected.length + '/' + (contributor ? 1 : MAX_CREATOR_FLOWERS)
  return <section className='controls' aria-label={title}>
    <div className='controls__heading'>
      <h2>{title}</h2>
      <span className='selection-count' aria-live='polite'>{contributor ? props.recipient : `已选 ${selected.length} / ${MAX_CREATOR_FLOWERS} 枝`}</span>
    </div>
    {!contributor && <nav className='material-tabs' aria-label='搭配分类'>
      {tabs.map(([id, label]) => <button key={id} aria-pressed={tab === id} aria-controls='material-panel'
        className={`material-tab ${tab === id ? 'is-active' : ''}`} onClick={() => setTab(id)}>
        <Icon name={id} size={21} />{label}
      </button>)}
    </nav>}
    <div id='material-panel' className='material-panel' key={tab}>
      {tab === 'flower' ? <div className='flower-filters'>
        {groups.map(([id, label]) => <button key={id} className={`flower-filter ${group === id ? 'is-active' : ''}`}
          aria-pressed={group === id} onClick={() => { setGroup(id); setPage(0) }}><span>{label}</span></button>)}
        {!wide && <button className='mobile-count' aria-label={`已选 ${countText} 枝，查看选花`} aria-haspopup='dialog' onClick={props.onSelection}>
          {!!selectedFlowers.length && <span className='selection-flowers' aria-hidden='true'>
            {selectedFlowers.map(id => <FlowerArt id={id} key={id} />)}
          </span>}
          <span aria-live='polite'>{contributor ? (selected[0] || '选一枝') : selected.length ? countText : '已选 0/3'}</span><Icon name='down' size={13}/>
        </button>}
        {paged && <div className='pager'>
          <button aria-label='上一页花材' onClick={() => setPage((page + pages - 1) % pages)}><Icon name='left' size={16} /></button>
          <span aria-live='polite'>{page + 1} / {pages}</span>
          <button aria-label='下一页花材' onClick={() => setPage((page + 1) % pages)}><Icon name='right' size={16} /></button>
        </div>}
      </div> : <div className='option-heading'>
        <span>{tab === 'mood' ? '挑一张花笺底色' : active ? active.name : tab === 'vase' ? '丝带手绑' : '无配叶'}</span>
        {tab === 'vase' && <button className='no-material' aria-pressed={vaseId === 'none'} onClick={() => props.onVase('none')}>不用花瓶</button>}
        {tab === 'leaf' && <button className='no-material' aria-pressed={greenId === 'none'} onClick={() => props.onGreen('none')}>无配叶</button>}
      </div>}
      <div ref={catalog} className={`catalog catalog--${tab}${tab === 'flower' ? ' catalog--' + group : ''}`} key={group + page}
        onTouchStart={e => {
          const touch = e.touches[0]
          swipe.current = touch && e.touches.length === 1 ? { x: touch.clientX, y: touch.clientY } : undefined
        }}
        onTouchCancel={() => { swipe.current = undefined }}
        onTouchEnd={e => {
          if (paged && swipe.current && e.changedTouches[0]) {
            const dx = e.changedTouches[0].clientX - swipe.current.x
            const dy = e.changedTouches[0].clientY - swipe.current.y
            if (Math.abs(dx) > 44 && Math.abs(dx) > Math.abs(dy) * 1.5) setPage(Math.min(pages - 1, Math.max(0, page + (dx > 0 ? -1 : 1))))
          }
          swipe.current = undefined
        }}>
        {tab === 'flower' && options.slice(page * count, (page + 1) * count).map(item => {
          const chosen = selectedFlowers.includes(item.id)
          return <button key={item.id} className={`asset-tile ${chosen ? 'is-selected' : ''}`} aria-label={item.name}
            aria-pressed={chosen} onClick={() => props.onToggleFlower(item.id)}>
            <FlowerArt id={item.id} className='asset-tile__art' />
            <span className='option-caption'>{item.name}</span>
            {chosen && <Mark/>}
          </button>
        })}
        {tab === 'vase' && vases.map(item =>
          <button key={item.id} className={`asset-tile ${vaseId === item.id ? 'is-selected' : ''}`} aria-pressed={vaseId === item.id}
            onClick={() => props.onVase(vaseId === item.id ? 'none' : item.id)}>
            <VaseArt id={item.id} className='asset-tile__art' />
            <span className='option-caption'>{item.name}</span>
            {vaseId === item.id && <Mark/>}
          </button>)}
        {tab === 'leaf' && greens.map(item =>
          <button key={item.id} className={`asset-tile ${greenId === item.id ? 'is-selected' : ''}`} aria-pressed={greenId === item.id}
            onClick={() => props.onGreen(greenId === item.id ? 'none' : item.id)}>
            <GreenArt id={item.id} className='asset-tile__art' />
            <span className='option-caption'>{item.name}</span>
            {greenId === item.id && <Mark/>}
          </button>)}
        {tab === 'mood' && MOOD_OPTIONS.map(mood =>
          <button key={mood.id} aria-pressed={moodId === mood.id} className={`asset-tile mood ${moodId === mood.id ? 'is-selected' : ''}`} onClick={() => props.onMood(mood.id)}>
            <span className={'swatch swatch--' + mood.id} style={{ background: `radial-gradient(ellipse at 30% 32%, ${mood.top}, ${mood.bottom} 70%, ${mood.swatch} 114%)` }}>
              <span style={{ backgroundImage: `url("${paper}")` }} />
            </span>
            <span className='option-caption'>{mood.name}</span>
            {moodId === mood.id && <Mark/>}
          </button>)}
      </div>
      {wide && active?.hint && tab !== 'flower' && tab !== 'mood' && <p className='option-hint'>{active.hint}</p>}
    </div>
    <div className='flower-selection__items' aria-label='已选花材' aria-live='polite'>
      {selectedFlowers.map((id, i) => <button className='selected-flower' key={id} aria-label={`移除${selected[i]}`} onClick={() => props.onToggleFlower(id)}>
        <span><FlowerArt id={id}/>{selected[i]}<Icon name='close' size={12}/></span>
      </button>)}
      {!selected.length && <span>挑选一枝喜欢的花</span>}
    </div>
    <div className='controls__footer'>
      <div className='fields'>
        <label className='signature'>
          <Icon name='edit' size={17} />
          <input ref={name} aria-label={contributor ? '你的名字' : '为这束花署名'} aria-invalid={!!props.error && !!selected.length}
            placeholder={contributor ? '你的名字' : '为这束花署名'} value={props.name} maxLength={MAX_NAME_LENGTH * 2}
            onChange={e => props.onName((e.nativeEvent as InputEvent).isComposing ? e.target.value : Array.from(e.target.value).slice(0, MAX_NAME_LENGTH).join(''))}
            onCompositionEnd={e => props.onName(Array.from(e.currentTarget.value).slice(0, MAX_NAME_LENGTH).join(''))}
            onKeyDown={e => { if (e.key === 'Enter' && !e.nativeEvent.isComposing) name.current?.blur() }} />
        </label>
        <button className={`write ${message ? 'written' : ''}`} onClick={props.onWrite}>
          <Icon name={message ? 'check' : 'mail'} size={18}/>{message ? '改祝福' : '写祝福'}
        </button>
      </div>
      {props.error && <div className='inline-error' role='alert'>{props.error}</div>}
      <div className='submit-line'>
        {contributor && <button className='secondary-button' disabled={props.busy} onClick={props.onCancel}>返回</button>}
        <button className='primary-button' disabled={props.busy} onClick={props.onSubmit}>
          <span className='action-label'>{props.busy ? '正在制作…' : contributor ? '添入花束' : '制作我的花束'}</span><Icon name='arrow' size={19} />
        </button>
      </div>
    </div>
  </section>
}
