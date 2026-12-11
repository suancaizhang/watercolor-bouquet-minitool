import type { CSSProperties } from 'react'
import { useEffect, useMemo, useState } from 'react'
import { Button, Text, View } from '@tarojs/components'
import Taro, { useRouter } from '@tarojs/taro'
import BouquetStage from '../../components/BouquetStage'
import CreatorControls from '../../components/CreatorControls'
import { renderBouquetPoster } from '../../components/posterGenerator'
import { MAX_CREATOR_FLOWERS, MAX_FLOWERS, flowerName } from '../../config/bouquetAssets'
import { addFlowerToBouquet, createBouquet, getBouquetById, getLatestBouquet } from '../../services/bouquetStore'
import { buildShareTitle, postBouquetNote, checkTextSafety, saveImageToAlbum, shareBouquetImage, readQueryValue, getLayoutInsets } from '../../services/xhsPlatform'
import type { Bouquet, FlowerEntry, FlowerId, GreenId, MoodId, PageMode, VaseId } from '../../types/bouquet'
import './index.scss'

function toast(title: string) {
  Taro.showToast({ title, icon: 'none', duration: 2200 })
}

function errorText(error: unknown) {
  return error instanceof Error ? error.message : '操作失败，请稍后重试'
}

export default function Index() {
  const router = useRouter()
  const [mode, setMode] = useState<PageMode>('creator')
  const [bouquet, setBouquet] = useState<Bouquet | null>(null)
  const [selectedFlowers, setSelectedFlowers] = useState<FlowerId[]>(['peony', 'daisy', 'ranunculus'])
  const [vaseId, setVaseId] = useState<VaseId>('pinkRound')
  const [greenId, setGreenId] = useState<GreenId>('eucalyptus')
  const [moodId, setMoodId] = useState<MoodId>('blush')
  const [name, setName] = useState('')
  const [blessing, setBlessing] = useState('')
  const [activeFlowerId, setActiveFlowerId] = useState<string>()
  const [newestFlowerId, setNewestFlowerId] = useState<string>()
  const [showWishes, setShowWishes] = useState(false)
  const [busy, setBusy] = useState(false)
  const [posterAction, setPosterAction] = useState<'share' | 'save' | 'note'>()
  const [previewHeight, setPreviewHeight] = useState(300)
  const [previewMinimum, setPreviewMinimum] = useState(180)
  const compact = previewHeight < 270
  const [replacement, setReplacement] = useState<FlowerId>()
  const [loading, setLoading] = useState(true)
  const [insets, setInsets] = useState<{ top: number; bottom: number }>()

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
        const bouquetId = await readQueryValue('bouquetId', router.params)
        const found = bouquetId ? await getBouquetById(bouquetId) : null
        if (cancelled) return
        if (bouquetId && !found) toast('没有找到这束花，先做一束新的吧')
        if (found) {
          setBouquet(found)
          setMode(found.flowers.length >= MAX_FLOWERS ? 'view' : 'contributor')
          setSelectedFlowers([])
        }
      } catch (error) {
        if (!cancelled) toast(errorText(error))
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    load()
    return () => { cancelled = true }
  }, [router.params])

  const draftFlowers = useMemo<FlowerEntry[]>(() => selectedFlowers.map((flowerId, slotIndex) => ({
    id: `draft-${flowerId}`,
    flowerId,
    slotIndex,
    contributorName: name.trim() || '你',
    blessing: '',
    createdAt: 0
  })), [selectedFlowers, name])

  const stageFlowers = useMemo(() => {
    if (!bouquet) return draftFlowers
    if (mode !== 'contributor' || !selectedFlowers[0]) return bouquet.flowers
    return [...bouquet.flowers, { ...draftFlowers[0], id: 'draft-contributor', slotIndex: bouquet.flowers.length, contributorName: name.trim() || '你', blessing: blessing.trim() }]
  }, [bouquet, draftFlowers, mode, selectedFlowers, name, blessing])

  const maxSelectable = mode === 'creator' ? MAX_CREATOR_FLOWERS : 1

  function toggleFlower(id: FlowerId) {
    if (selectedFlowers.includes(id)) {
      setSelectedFlowers(current => current.filter(item => item !== id))
    } else if (maxSelectable === 1) {
      setSelectedFlowers([id])
    } else if (selectedFlowers.length >= maxSelectable) {
      setReplacement(id)
    } else {
      setSelectedFlowers(current => [...current, id])
    }
  }

  useEffect(() => {
    setPreviewHeight(300)
    setReplacement(undefined)
    setShowWishes(false)
    Taro.pageScrollTo({ scrollTop: 0, duration: 0 })
  }, [mode])

  useEffect(() => {
    if (mode === 'view') return
    const update = () => {
      if (window.innerWidth >= 900) { setPreviewHeight(300); return }
      const dock = document.querySelector<HTMLElement>('.preview-dock')
      if (!dock) return
      const minimum = Math.max(155, Math.min(205, window.innerHeight * .26))
      setPreviewMinimum(minimum)
      let scrollportTop = 0
      let parent = dock.parentElement
      while (parent && parent !== document.body) {
        if (/(auto|scroll)/.test(getComputedStyle(parent).overflowY)) {
          scrollportTop = parent.getBoundingClientRect().top + parent.clientTop
          break
        }
        parent = parent.parentElement
      }
      const safeInset = insets ? insets.top + 8 : (parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--safe-area-inset-top')) || 0) + 8
      // The dock always occupies 300px: shrinking its bottom-aligned content
      // cannot move the page, alter scrollHeight or retrigger scroll anchoring.
      const hidden = Math.max(0, scrollportTop + safeInset - dock.getBoundingClientRect().top)
      setPreviewHeight(Math.max(minimum, Math.min(300, 300 - hidden)))
    }
    const onScroll = (event: Event) => {
      const page = document.querySelector('.page')
      if (event.target instanceof Element && page && !event.target.contains(page)) return
      update()
    }
    update()
    window.addEventListener('scroll', onScroll, true)
    window.addEventListener('resize', update)
    return () => { window.removeEventListener('scroll', onScroll, true); window.removeEventListener('resize', update) }
  }, [insets, mode])

  const initialFlowers = bouquet?.flowers.filter(item => item.createdAt === bouquet.createdAt && item.contributorName === bouquet.creatorName && !item.blessing) || []
  const wishes = bouquet?.flowers.filter(item => !initialFlowers.includes(item)) || []

  async function submit() {
    if (busy) return
    if (!selectedFlowers.length) return toast(mode === 'creator' ? '先挑选至少 1 枝花吧' : '先挑选 1 枝你的花吧')
    if (!name.trim()) return toast('请输入好友认识你的名字')
    const nameCheck = await checkTextSafety(name, 'nickname')
    if (!nameCheck.safe) return toast(nameCheck.reason || '名字未通过检测')
    if (mode === 'contributor') {
      const blessingCheck = await checkTextSafety(blessing, 'blessing')
      if (!blessingCheck.safe) return toast(blessingCheck.reason || '祝福未通过检测')
    }
    setBusy(true)
    try {
      if (mode === 'creator') {
        const created = await createBouquet({ creatorName: name, flowerIds: selectedFlowers, vaseId, greenId, moodId })
        setBouquet(created)
        setMode('view')
        toast('花束已生成')
      } else if (bouquet) {
        const updated = await addFlowerToBouquet(bouquet.id, { flowerId: selectedFlowers[0], contributorName: name, blessing })
        const added = updated.flowers[updated.flowers.length - 1]
        setBouquet(updated)
        setNewestFlowerId(added.id)
        setSelectedFlowers([])
        setBlessing('')
        setMode('view')
        toast(updated.flowers.length >= MAX_FLOWERS ? '这束花完成啦' : '你的花已插进花束')
      }
    } catch (error) {
      toast(errorText(error))
    } finally {
      setBusy(false)
    }
  }

  async function share() {
    if (!bouquet || busy) return
    setBusy(true)
    setPosterAction('share')
    try {
      await shareBouquetImage(await renderBouquetPoster(bouquet))
    } catch (error) {
      toast(errorText(error))
    } finally {
      setBusy(false)
      setPosterAction(undefined)
    }
  }

  async function postNote() {
    if (!bouquet || busy) return
    setBusy(true)
    setPosterAction('note')
    try {
      const poster = await renderBouquetPoster(bouquet)
      await postBouquetNote(bouquet, poster)
    } catch (error) {
      toast(errorText(error))
    } finally {
      setBusy(false)
      setPosterAction(undefined)
    }
  }

  async function savePoster() {
    if (!bouquet || busy) return
    setBusy(true)
    setPosterAction('save')
    Taro.showLoading({ title: '正在生成海报' })
    try {
      await saveImageToAlbum(await renderBouquetPoster(bouquet))
      Taro.hideLoading()
      toast('3:4 笔记配图已保存')
    } catch (error) {
      Taro.hideLoading()
      toast(errorText(error))
    } finally {
      setBusy(false)
      setPosterAction(undefined)
    }
  }

  async function openLatest() {
    let latest: Bouquet | null
    try { latest = await getLatestBouquet() } catch (error) { toast(errorText(error)); return }
    if (!latest) return toast('还没有保存的花束')
    setBouquet(latest)
    setMode('view')
    setSelectedFlowers([])
  }

  function startNew() {
    setBouquet(null)
    setMode('creator')
    setSelectedFlowers(['peony', 'daisy', 'ranunculus'])
    setVaseId('pinkRound')
    setGreenId('eucalyptus')
    setMoodId('blush')
    setName('')
    setBlessing('')
    setActiveFlowerId(undefined)
  }

  const stageMood = bouquet?.moodId || moodId

  return (
    <View className='page' style={{ '--preview-height': `${previewHeight}px`, '--preview-minimum': `${previewMinimum}px`, '--studio-top': insets ? `${insets.top + 8}px` : 'calc(var(--safe-area-inset-top, env(safe-area-inset-top, 0px)) + 8px)', ...(insets ? { paddingTop: `${insets.top + 12}px`, paddingBottom: `${insets.bottom + 24}px` } : {}) } as CSSProperties}>
      <View className='page__header'>
        <View>
          <Text className='page__title'>{mode === 'creator' ? '把心意，慢慢插成花' : mode === 'contributor' ? '一起添一朵花' : '花束完成啦'}</Text>
        </View>
        <Text className='page__link' onClick={openLatest}>我的花束</Text>
      </View>
        <View className={`studio-layout ${mode !== 'view' ? 'studio-layout--editing' : ''}`}>
          {mode !== 'creator' && bouquet && <Text className='invite'>{bouquet.creatorName} 的花束 · {bouquet.flowers.length}/{MAX_FLOWERS}</Text>}
          <View className={`preview-dock ${compact && mode !== 'view' ? 'preview-dock--compact' : ''}`}>
          <BouquetStage
            flowers={stageFlowers}
            vaseId={bouquet?.vaseId || vaseId}
            greenId={bouquet?.greenId || greenId}
            moodId={stageMood}
            activeFlowerId={activeFlowerId}
            newestFlowerId={newestFlowerId}
            immersive={mode === 'view'}
            compact={compact && mode !== 'view'}
            previewHeight={mode !== 'view' ? previewHeight : undefined}
            onFlowerTap={entry => setActiveFlowerId(current => current === entry.id ? undefined : entry.id)}
            onCloseBubble={() => setActiveFlowerId(undefined)}
          />
          </View>
          {loading ? <Text className='loading'>正在打开花束…</Text> : mode === 'view' && bouquet ? (
            <View className='view-panel'>
              <Text className='view-panel__title'>{buildShareTitle(bouquet)}</Text>
              <Text className='view-panel__hint'>{bouquet.flowers.length >= MAX_FLOWERS ? '12 枝花材已经插满，点花朵可以看祝福' : '花束做好了，点花朵看看心意'}</Text>
              <View className='view-panel__actions'>
                <Button className='primary-button' disabled={busy || undefined} onClick={postNote}><Text className='action-label'>{posterAction === 'note' ? '正在准备笔记…' : '发小红书笔记'}</Text></Button>
                <View className='view-panel__secondary'><Button className='secondary-button' disabled={busy || undefined} onClick={share}><Text className='action-label'>{posterAction === 'share' ? '正在准备分享…' : '分享图片'}</Text></Button>
                <Button className='secondary-button' disabled={busy || undefined} onClick={savePoster}><Text className='action-label'>{posterAction === 'save' ? '正在生成配图…' : '保存图片'}</Text></Button>
                </View>
              </View>
              <Text className='view-panel__format'>3:4 高清花卡 · 保存后可用作笔记配图</Text>
              <Text className='view-panel__note'>发笔记将带入花束配图与文案，可在小红书编辑后确认发布。花束保存在当前设备。</Text>
              <View className='view-panel__links'>
                <Text onClick={() => setShowWishes(value => !value)}>{showWishes ? '收起祝福' : `花束心意 (${wishes.length + (initialFlowers.length ? 1 : 0)})`}</Text>
                {bouquet.flowers.length < MAX_FLOWERS && <Text onClick={() => { setMode('contributor'); setSelectedFlowers([]) }}>继续添花（还可添 {MAX_FLOWERS - bouquet.flowers.length} 枝）</Text>}
                <Text onClick={() => Taro.pageScrollTo({ scrollTop: 0, duration: 250 })}>查看完整花束</Text>
                <Text onClick={startNew}>重新做一束</Text>
              </View>
              {showWishes && <View className='wish-list'>
                {!!initialFlowers.length && <View className='wish-list__item'><Text className='wish-list__name'>{bouquet.creatorName} 创建了这束花</Text><Text className='wish-list__text'>{initialFlowers.map(item => flowerName(item.flowerId)).join(' · ')}</Text></View>}
                {wishes.map(item => <View key={item.id} className='wish-list__item'><Text className='wish-list__name'>{item.contributorName} · {flowerName(item.flowerId)}</Text><Text className='wish-list__text'>{item.blessing || '添了一枝花，送来一份心意'}</Text></View>)}
              </View>}
            </View>
          ) : (
            <CreatorControls
              mode={mode === 'contributor' ? 'contributor' : 'creator'}
              selectedFlowers={selectedFlowers}
              maxFlowers={maxSelectable}
              vaseId={vaseId}
              greenId={greenId}
              moodId={moodId}
              name={name}
              blessing={blessing}
              busy={busy}
              onToggleFlower={toggleFlower}
              onVase={id => { setVaseId(current => current === id ? 'none' : id) }}
              onGreen={id => { setGreenId(current => current === id ? 'none' : id) }}
              onMood={setMoodId}
              onName={setName}
              onBlessing={setBlessing}
              onSubmit={submit}
            />
          )}
        </View>
      {replacement && <View className='replacement-backdrop' onClick={() => setReplacement(undefined)}>
        <View className='replacement-sheet' role='dialog' aria-modal='true' aria-label='选择要替换的花材' onClick={event => event.stopPropagation()}>
          <Text className='controls__strong'>用{flowerName(replacement)}替换哪一枝？</Text>
          {selectedFlowers.map(id => <Button className='secondary-button' key={id} onClick={() => { setSelectedFlowers(current => current.map(item => item === id ? replacement : item)); setReplacement(undefined) }}>{flowerName(id)}</Button>)}
          <Button className='secondary-button' onClick={() => setReplacement(undefined)}>取消</Button>
        </View>
      </View>}
    </View>
  )
}
