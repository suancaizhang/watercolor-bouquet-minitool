import type { CSSProperties } from 'react'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useRouter } from '@tarojs/taro'
import BouquetStage from '../../components/BouquetStage'
import CreatorControls from '../../components/CreatorControls'
import { Brand, Icon } from '../../components/Icon'
import Sheet from '../../components/Sheet'
import { FlowerArt } from '../../components/WatercolorArt'
import { renderBouquetPoster } from '../../components/posterGenerator'
import { MAX_BLESSING_LENGTH, MAX_DEDICATION_LENGTH, MAX_CREATOR_FLOWERS, MAX_FLOWERS, flowerName, moodById } from '../../config/bouquetAssets'
import { addFlowerToBouquet, createBouquet, getBouquetById, recentBouquets } from '../../services/bouquetStore'
import { postBouquetNote, saveImageToAlbum, shareBouquetImage, readQueryValue, getLayoutInsets } from '../../services/xhsPlatform'
import type { Bouquet, CreateBouquetInput, FlowerEntry, FlowerId, PageMode } from '../../types/bouquet'
import './index.scss'

type Design = Omit<CreateBouquetInput, 'creatorName' | 'dedication'>
type Panel = 'replace' | 'selection' | 'write' | 'wishes' | 'gallery' | 'preview' | 'poster'
type Action = 'note' | 'share' | 'save' | 'submit' | 'preview'
type WorkInProgress = { mode: PageMode; bouquet: Bouquet | null; added?: FlowerId; signature: string; wish: string }
const arrangements: Design[] = [
  { flowerIds: ['peony', 'daisy', 'ranunculus'], vaseId: 'pinkRound', greenId: 'eucalyptus', moodId: 'blush' },
  { flowerIds: ['sunflower', 'chamomile', 'roseChampagne'], vaseId: 'glassCylinder', greenId: 'fountainGrass', moodId: 'cream' },
  { flowerIds: ['hydrangea', 'delphinium', 'anemone'], vaseId: 'celadon', greenId: 'gardenia', moodId: 'lavender' },
  { flowerIds: ['rose', 'stock', 'carnationChampagne'], vaseId: 'glassWaist', greenId: 'solidago', moodId: 'night' },
  { flowerIds: ['tulip', 'gypsophila', 'sprayRoseCandy'], vaseId: 'none', greenId: 'rosemary', moodId: 'coral' },
  { flowerIds: ['lily', 'rosePink', 'daisy'], vaseId: 'blueBowl', greenId: 'leatherleaf', moodId: 'mint' },
  { flowerIds: ['anemone', 'forgetMeNot', 'dahlia'], vaseId: 'glassJar', greenId: 'gardenia', moodId: 'cream' },
  { flowerIds: ['roseChampagne', 'snapdragon', 'carnationPink'], vaseId: 'tallSlender', greenId: 'eucalyptus', moodId: 'blush' }
]

function errorText(error: unknown) {
  return error instanceof Error ? error.message : '操作失败，请稍后重试'
}

export default function Index() {
  const router = useRouter()
  const [mode, setMode] = useState<PageMode>('creator')
  const [bouquet, setBouquet] = useState<Bouquet | null>(null)
  const [draft, setDraft] = useState<Design>(arrangements[0])
  const [added, setAdded] = useState<FlowerId>()
  const [history, setHistory] = useState<Design[]>([])
  const [name, setName] = useState('')
  const [signature, setSignature] = useState('')
  const [dedication, setDedication] = useState('')
  const [wish, setWish] = useState('')
  const [writing, setWriting] = useState('')
  const [panel, setPanel] = useState<Panel>()
  const [gallery, setGallery] = useState<Bouquet[]>()
  const [resume, setResume] = useState<WorkInProgress>()
  const [active, setActive] = useState<FlowerEntry>()
  const [busy, setBusy] = useState<Action>()
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [replacement, setReplacement] = useState<FlowerId>('peony')
  const [loading, setLoading] = useState(true)
  const [insets, setInsets] = useState<{ top: number; bottom: number }>()
  const scroll = useRef<HTMLDivElement>(null)
  const cache = useRef<{ source: Bouquet; render: Promise<string> }>()
  const [print, setPrint] = useState<{ source: Bouquet; png: string }>()
  const [fromGallery, setFromGallery] = useState(false)
  const inspiration = useRef(0)
  const creator = mode === 'creator', contributing = mode === 'contributor'
  const selectedFlowers = contributing ? (added ? [added] : []) : draft.flowerIds
  const message = contributing ? wish : dedication
  const limit = contributing ? MAX_BLESSING_LENGTH : MAX_DEDICATION_LENGTH

  // Container chrome, home indicators and browser preview controls can all
  // take space from a nominally tall phone. Size from the actual canvas area.
  useLayoutEffect(() => {
    const area = scroll.current
    if (!area) return
    const fit = () => {
      const height = area.clientHeight - (insets?.top || 0) - (insets?.bottom || 0)
      area.dataset.height = height < 638 ? 'mini' : height < 768 ? 'compact' : 'regular'
    }
    const observer = typeof ResizeObserver === 'function' ? new ResizeObserver(fit) : undefined
    observer?.observe(area)
    window.addEventListener('resize', fit)
    fit()
    return () => { observer?.disconnect(); window.removeEventListener('resize', fit) }
  }, [insets?.top, insets?.bottom])

  useEffect(() => {
    let alive = true
    const update = () => { getLayoutInsets().then(value => { if (alive) setInsets(value) }) }
    update()
    window.addEventListener('resize', update)
    return () => { alive = false; window.removeEventListener('resize', update) }
  }, [])

  useEffect(() => {
    let cancelled = false
    async function load() {
      try {
        const id = await readQueryValue('bouquetId', router.params)
        const found = id ? await getBouquetById(id) : null
        if (cancelled) return
        if (id && !found) setNotice('没有找到这束花，先做一束新的吧')
        if (found) {
          setBouquet(found)
          setMode(found.flowers.length >= MAX_FLOWERS ? 'view' : 'contributor')
        }
      } catch (err) {
        if (!cancelled) setNotice(errorText(err))
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    load()
    return () => { cancelled = true }
  }, [])

  useEffect(() => {
    if (scroll.current) scroll.current.scrollTop = 0
    setActive(undefined)
    setError('')
  }, [mode, bouquet])

  useEffect(() => {
    if (!notice) return
    const id = setTimeout(() => setNotice(''), 2900)
    return () => clearTimeout(id)
  }, [notice])

  function change(value: Partial<Design>) {
    setHistory(older => [...older.slice(-19), draft])
    setDraft({ ...draft, ...value })
    setError('')
  }
  function undo() {
    if (!history.length) return
    setDraft(history[history.length - 1])
    setHistory(history.slice(0, -1))
    setError('')
  }
  function inspire() {
    inspiration.current = (inspiration.current + 1) % arrangements.length
    change(arrangements[inspiration.current])
  }
  function toggleFlower(id: FlowerId) {
    setError('')
    if (contributing) return setAdded(id === added ? undefined : id)
    if (selectedFlowers.includes(id)) {
      change({ flowerIds: selectedFlowers.filter(item => item !== id) })
    } else if (selectedFlowers.length >= MAX_CREATOR_FLOWERS) {
      setReplacement(id)
      setPanel('replace')
    } else change({ flowerIds: [...selectedFlowers, id] })
  }

  function open(card: Bouquet) {
    setFromGallery(false)
    setPanel(undefined)
    setBouquet(card)
    setMode('view')
    setAdded(undefined)
    setWish('')
    setActive(undefined)
    setNotice('')
    if (resume?.bouquet?.id === card.id) setResume({ ...resume, bouquet: card })
  }
  function openFromGallery(card: Bouquet) {
    if (!resume && ((creator && (name || dedication || history.length)) || (contributing && (added || signature || wish)))) {
      setResume({ mode, bouquet, added, signature, wish })
    }
    open(card)
    setFromGallery(true)
  }
  function startNew() {
    if (resume) {
      setMode(resume.bouquet && resume.bouquet.flowers.length >= MAX_FLOWERS ? 'view' : resume.mode)
      setBouquet(resume.bouquet)
      setAdded(resume.added)
      setSignature(resume.signature)
      setWish(resume.wish)
      setResume(undefined)
      return
    }
    setBouquet(null)
    setMode('creator')
    setDraft(arrangements[0])
    setHistory([])
    setName('')
    setDedication('')
    setSignature('')
    setWish('')
    setAdded(undefined)
    inspiration.current = 0
  }
  async function submit() {
    if (busy) return
    if (!selectedFlowers.length) return setError('请先挑一枝花')
    if (!(contributing ? signature : name).trim()) return setError('请写下你的名字')
    setBusy('submit')
    try {
      if (creator) open(await createBouquet({ creatorName: name, dedication, ...draft }))
      else if (bouquet && added) open(await addFlowerToBouquet(bouquet.id, { flowerId: added, contributorName: signature, blessing: wish }))
    } catch (err) {
      setError(errorText(err))
    } finally {
      setBusy(undefined)
    }
  }
  // A preview, a save and a share always reuse the exact same PNG. Do not
  // keep a full set of base64 posters in memory while editing the next card.
  function printCard(source: Bouquet) {
    if (cache.current?.source !== source) {
      const render = renderBouquetPoster(source)
      cache.current = { source, render }
      render.catch(() => { if (cache.current?.render === render) cache.current = undefined })
    }
    return cache.current.render
  }
  useEffect(() => {
    if (!bouquet || mode !== 'view') {
      cache.current = undefined
      setPrint(undefined)
      return
    }
    let cancelled = false
    const timer = setTimeout(() => {
      printCard(bouquet).then(png => {
        if (!cancelled) setPrint({ source: bouquet, png })
      }).catch(() => { /* Retry explicitly when the user taps the preview. */ })
    }, 180)
    return () => { cancelled = true; clearTimeout(timer) }
  }, [mode, bouquet])

  async function exportCard(action: Exclude<Action, 'submit'>) {
    if (!bouquet || busy) return
    setBusy(action)
    setNotice('')
    try {
      setActive(undefined)
      const poster = await printCard(bouquet)
      if (action === 'preview') {
        setPrint({ source: bouquet, png: poster })
        setPanel('poster')
      }
      else if (action === 'share') await shareBouquetImage(poster)
      else if (action === 'note') await postBouquetNote(bouquet, poster)
      else {
        await saveImageToAlbum(poster)
        setNotice('花卡已保存')
      }
    } catch (err) {
      setNotice(errorText(err))
    } finally {
      setBusy(undefined)
    }
  }

  async function showGallery() {
    setActive(undefined)
    setPanel('gallery')
    setGallery(undefined)
    try { setGallery(await recentBouquets(setNotice)) }
    catch (err) { setPanel(undefined); setNotice(errorText(err)) }
  }

  const previewFlowers = selectedFlowers.map((flowerId, index) => ({
    id: 'draft-' + flowerId, flowerId, slotIndex: contributing ? bouquet?.flowers.length || 0 : index,
    contributorName: contributing ? signature : name, blessing: message, createdAt: 0
  }))
  const design = bouquet ? { ...bouquet, flowers: contributing ? [...bouquet.flowers, ...previewFlowers] : bouquet.flowers }
    : { ...draft, flowers: previewFlowers }
  const initial = bouquet?.flowers.filter(item => item.createdAt === bouquet.createdAt && item.contributorName === bouquet.creatorName && !item.blessing) || []
  const wishes = bouquet?.flowers.filter(item => !initial.includes(item)) || []
  const newest = wishes[wishes.length - 1]
  const latestMessage = wishes.slice().reverse().find(item => item.blessing)?.blessing
  const verse = message && (contributing || creator) ? message : latestMessage || bouquet?.dedication || moodById(design.moodId).verse
  const heading = fromGallery ? '花束手记' : newest
    ? <><span className='result-name'>{newest.contributorName}</span><span>添了{flowerName(newest.flowerId)}</span></>
    : '花束完成啦'
  const styling = insets ? { '--safe-top': insets.top + 'px', '--safe-bottom': insets.bottom + 'px' } as CSSProperties : undefined
  const viewing = mode === 'view' && bouquet
  const expand = () => { setActive(undefined); setPanel('preview') }
  const close = () => { setPanel(undefined); setActive(undefined) }
  const tapFlower = (item?: FlowerEntry) => {
    setNotice('')
    if (!item) return setActive(undefined)
    setActive(initial.includes(item) && bouquet?.dedication ? { ...item, blessing: bouquet.dedication } : item)
  }

  return <main className={'page page--' + mode} style={styling}>
    <div ref={scroll} className='page__scroll'>
      <div className='studio'>
        <header className='page__header'>
          <Brand />
          <button className='gallery-link' onClick={showGallery} disabled={!!busy || loading}>
            <Icon name='archive' size={18} />我的花束
          </button>
        </header>
        <div className='studio-layout'>
          <section className='preview-dock' aria-label='花束预览'>
            <BouquetStage design={design} active={panel ? undefined : active} onFlower={viewing ? tapFlower : undefined}
              onInspire={creator ? inspire : undefined} onUndo={creator && history.length ? undo : undefined}
              onExpand={busy ? undefined : expand} line={verse}/>
          </section>
          {loading ? <p className='loading' role='status'>正在打开花笺…</p> : viewing && bouquet ? (
            <section className='view-panel'>
              <div className='result-title'>
                <div className='result-intro'>
                  <h2>{heading}</h2>
                  <p className='result-owner'><span className='result-name'>{bouquet.creatorName}</span><span>的花束 · {bouquet.flowers.length} / {MAX_FLOWERS} 枝</span></p>
                </div>
                <button className='view-card' disabled={!!busy} onClick={() => exportCard('preview')}>
                  {print?.source === bouquet ? <img className='print-thumb' alt='' src={print.png}/> : <span className='print-thumb'><Icon name='mail' size={18}/></span>}
                  <span>{busy === 'preview' ? '正在绘制…' : '预览花卡'}</span><Icon name='right' size={14}/>
                </button>
              </div>
              <div className='view-panel__actions'>
                <button className='primary-button' disabled={!!busy} onClick={() => exportCard('save')}>
                  <Icon name='save' size={20}/><span>{busy === 'save' ? '正在保存…' : '保存图片'}</span><span className='ratio'>3:4 花卡</span>
                </button>
                <div className='view-panel__secondary'>
                  <button className='secondary-button' disabled={!!busy} onClick={() => exportCard('share')}><Icon name='share' size={18}/>{busy === 'share' ? '正在准备…' : '分享图片'}</button>
                  <button className='secondary-button' disabled={!!busy} onClick={() => exportCard('note')}><Icon name='edit' size={17}/>{busy === 'note' ? '正在准备…' : '发小红书笔记'}</button>
                </div>
              </div>
              <p className='result-help'>点花看心意 · 花束仅存于本机 · 私信与笔记使用花卡</p>
              <div className='view-panel__links'>
                <button disabled={!!busy} onClick={() => { setActive(undefined); setPanel('wishes') }}>花束心意 ({wishes.length + (initial.length ? 1 : 0)})</button>
                {bouquet.flowers.length < MAX_FLOWERS && <button disabled={!!busy} onClick={() => { setMode('contributor'); setAdded(undefined); setSignature('') }}>继续添花</button>}
                <button disabled={!!busy} onClick={startNew}>{resume ? '返回搭配' : '重新做一束'}</button>
              </div>
            </section>
          ) : <CreatorControls key={mode}
            recipient={contributing && bouquet ? (added ? `本次添 1 枝，共 ${design.flowers.length} 枝` : `${bouquet.creatorName}的花束 · 已有 ${bouquet.flowers.length} 枝`) : undefined}
            contributor={contributing} selectedFlowers={selectedFlowers} vaseId={draft.vaseId} greenId={draft.greenId}
            moodId={draft.moodId} name={contributing ? signature : name} message={message}
            busy={!!busy} error={error}
            onToggleFlower={toggleFlower} onVase={id => change({ vaseId: id })} onGreen={id => change({ greenId: id })}
            onMood={id => { if (id !== draft.moodId) change({ moodId: id }) }}
            onName={value => { (contributing ? setSignature : setName)(value); setError('') }}
            onSelection={() => setPanel('selection')}
            onWrite={() => { setWriting(message); setPanel('write') }} onSubmit={submit}
            onCancel={() => { setMode('view'); setAdded(undefined); setWish('') }}
          />}
        </div>
      </div>
    </div>
    {panel === 'replace' && <Sheet title={`用${flowerName(replacement)}替换哪一枝？`} variant='replacement-sheet' onClose={close}>
      <div className='replace-options'>
        {selectedFlowers.map(id => <button type='button' key={id} className='asset-tile' onClick={() => {
          change({ flowerIds: selectedFlowers.map(item => item === id ? replacement : item) })
          close()
        }}>
          <FlowerArt id={id} className='asset-tile__art' />
          <span className='option-caption'>{flowerName(id)}</span>
        </button>)}
      </div>
      <button className='cancel' onClick={close}>取消</button>
    </Sheet>}
    {panel === 'selection' && <Sheet title={`已选花材 · ${selectedFlowers.length} / ${contributing ? 1 : MAX_CREATOR_FLOWERS} 枝`} variant='chosen-sheet' onClose={close}>
      <p className='sheet-hint'>{selectedFlowers.length ? '点选一枝即可移除。' : '还没有选花，去挑一枝喜欢的吧。'}</p>
      <div className='replace-options'>
        {selectedFlowers.map(id => <button key={id} className='asset-tile' aria-label={`移除${flowerName(id)}`} onClick={() => toggleFlower(id)}>
          <FlowerArt id={id} className='asset-tile__art' />
          <span className='option-caption'>{flowerName(id)}</span>
          <span className='asset-tile__check'><Icon name='close' size={12}/></span>
        </button>)}
      </div>
      <button className='primary-button' onClick={close}>继续选花</button>
    </Sheet>}
    {panel === 'write' && <Sheet title='写一句祝福' variant='writing' onClose={close}>
      <p className='sheet-hint'>{creator ? '这句话会印在花卡上，留空则使用当前底色的短句。' : '花卡会显示最新一条祝福与署名。'}</p>
      <textarea aria-label='写一句祝福' value={writing} maxLength={limit * 2}
        onChange={e => setWriting((e.nativeEvent as InputEvent).isComposing ? e.target.value : Array.from(e.target.value).slice(0, limit).join(''))}
        onCompositionEnd={e => setWriting(Array.from(e.currentTarget.value).slice(0, limit).join(''))}
        placeholder={contributing ? '愿你有花可赏，也有闲坐的午后。' : moodById(draft.moodId).verse} />
      <div className='write-count'>{Array.from(writing).length} / {limit}</div>
      <button className='primary-button' onClick={() => {
        if (/[<>]/.test(writing)) return setNotice('请不要输入尖括号')
        ;(contributing ? setWish : setDedication)(writing.trim())
        setError('')
        close()
      }}><span>写好了</span><Icon name='check' size={18}/></button>
    </Sheet>}
    {panel === 'gallery' && <Sheet title='我的花束' variant='gallery' onClose={close}>
      {!gallery ? <p role='status'>正在翻开花册…</p> : !gallery.length ? <div className='empty-gallery'>
        <FlowerArt id='lisianthusPink' />
        <p>还没有花束，做好的作品会收在这里。</p>
        <button className='secondary-button' onClick={close}>去选花</button>
      </div> : <>
        <p className='sheet-hint'>本机最近制作的 {gallery.length} 束花</p>
        <div className='shelf'>{gallery.map(card => <button className='card-thumb' key={card.id} onClick={() => openFromGallery(card)}>
          <BouquetStage miniature design={card}/>
          <strong>{card.creatorName}的花束</strong>
          <span>{new Date(card.createdAt).getMonth() + 1} 月 {new Date(card.createdAt).getDate()} 日 · {card.flowers.length} 枝</span>
        </button>)}</div></>}
    </Sheet>}
    {panel === 'preview' && <Sheet title='花束预览' variant='large-preview' onClose={close}>
      <BouquetStage design={design} active={active} onFlower={viewing ? tapFlower : undefined} line={verse} />
    </Sheet>}
    {panel === 'wishes' && bouquet && <Sheet title='花束心意' onClose={close}>
      <div className='wish-list'>
        {!!initial.length && <div className='wish-list__item'><strong>{bouquet.creatorName} 创建了这束花</strong>
          <span>{initial.map(item => flowerName(item.flowerId)).join(' · ')}</span>
          {bouquet.dedication && <p>{bouquet.dedication}</p>}
        </div>}
        {wishes.map(item => <div key={item.id} className='wish-list__item'>
          <strong>{item.contributorName} · {flowerName(item.flowerId)}</strong>
          <p>{item.blessing || '添了一枝花，送来一份心意'}</p>
        </div>)}
      </div>
    </Sheet>}
    {panel === 'poster' && <Sheet title='花卡预览' variant='poster' onClose={close}>
      <img className='poster-img' src={print?.png} alt='将要保存的 1080 × 1440 水彩花束花卡'/>
      {wishes.filter(item => item.blessing).length > 1 && <p className='sheet-hint'>花卡保留主人的留言和最新一条祝福。</p>}
      <button className='primary-button' disabled={!!busy} onClick={() => exportCard('save')}><Icon name='save' size={19} />{busy === 'save' ? '正在保存…' : '保存图片'}</button>
    </Sheet>}
    {notice && <div className='notice' role='status'>{notice}</div>}
  </main>
}

