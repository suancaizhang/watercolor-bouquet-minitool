import { useEffect, useMemo, useState } from 'react'
import { Button, Text, View } from '@tarojs/components'
import Taro, { useRouter } from '@tarojs/taro'
import BouquetStage from '../../components/BouquetStage'
import CreatorControls from '../../components/CreatorControls'
import { renderBouquetPoster } from '../../components/posterGenerator'
import { MAX_CREATOR_FLOWERS, MAX_FLOWERS, flowerName } from '../../config/bouquetAssets'
import { addFlowerToBouquet, createBouquet, getBouquetById, getLatestBouquet } from '../../services/bouquetStore'
import { buildShareTitle, checkTextSafety, saveImageToAlbum, shareBouquetImage, readQueryValue, getLayoutInsets } from '../../services/xhsPlatform'
import type { Bouquet, FlowerEntry, FlowerId, GreenId, MoodId, PageMode, StudioTab, VaseId } from '../../types/bouquet'
import './index.scss'

const TABS: { id: StudioTab; label: string; icon: string }[] = [
  { id: 'cake', label: 'Cake', icon: '🎂' },
  { id: 'pets', label: 'Pets', icon: '🐱' },
  { id: 'flowers', label: 'Flowers', icon: '💐' }
]

function toast(title: string) {
  Taro.showToast({ title, icon: 'none', duration: 2200 })
}

function errorText(error: unknown) {
  return error instanceof Error ? error.message : '操作失败，请稍后重试'
}

export default function Index() {
  const router = useRouter()
  const [tab, setTab] = useState<StudioTab>('flowers')
  const [mode, setMode] = useState<PageMode>('creator')
  const [bouquet, setBouquet] = useState<Bouquet | null>(null)
  const [selectedFlowers, setSelectedFlowers] = useState<FlowerId[]>(['daisy', 'peony', 'ranunculus'])
  const [vaseId, setVaseId] = useState<VaseId>('pinkRound')
  const [greenId, setGreenId] = useState<GreenId>('eucalyptus')
  const [moodId, setMoodId] = useState<MoodId>('blush')
  const [name, setName] = useState('')
  const [blessing, setBlessing] = useState('')
  const [activeFlowerId, setActiveFlowerId] = useState<string>()
  const [newestFlowerId, setNewestFlowerId] = useState<string>()
  const [showWishes, setShowWishes] = useState(false)
  const [busy, setBusy] = useState(false)
  const [posterAction, setPosterAction] = useState<'share' | 'save'>()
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
    setSelectedFlowers(current => {
      if (current.includes(id)) return current.filter(item => item !== id)
      if (maxSelectable === 1) return [id]
      if (current.length >= maxSelectable) {
        toast('最多选择 3 朵花')
        return current
      }
      return [...current, id]
    })
  }

  async function submit() {
    if (busy) return
    if (!selectedFlowers.length) return toast(mode === 'creator' ? '先挑选至少 1 朵花吧' : '先挑选 1 朵你的花吧')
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
    setSelectedFlowers(['daisy', 'peony', 'ranunculus'])
    setName('')
    setBlessing('')
    setActiveFlowerId(undefined)
  }

  const stageMood = bouquet?.moodId || moodId
  const isComingSoon = tab !== 'flowers'

  return (
    <View className='page' style={insets ? { paddingTop: `${insets.top + 20}px`, paddingBottom: `${insets.bottom + 24}px` } : undefined}>
      <View className='page__header'>
        <View>
          <Text className='page__eyebrow'>A LITTLE BLOOM, A LITTLE LOVE</Text>
          <Text className='page__title'>{mode === 'creator' ? '把心意，慢慢插成花' : mode === 'contributor' ? '一起添一朵花' : '花束完成啦'}</Text>
        </View>
        <Text className='page__link' onClick={openLatest}>我的花束</Text>
      </View>
      <View className='tabs'>
        {TABS.map(item => <View key={item.id} className={`tabs__item ${tab === item.id ? 'is-active' : ''}`} onClick={() => setTab(item.id)}><Text>{item.label}</Text></View>)}
      </View>

      {isComingSoon ? (
        <View className='coming-soon'>
          <Text className='coming-soon__icon'>soon</Text>
          <Text className='coming-soon__title'>{tab === 'cake' ? '水彩蛋糕' : '水彩萌宠'} · Coming Soon</Text>
          <Text className='coming-soon__text'>这里正在慢慢上色，先送一束花吧。</Text>
          <Button className='secondary-button' onClick={() => setTab('flowers')}>回到花束</Button>
        </View>
      ) : (
        <View className='studio-layout'>
          {mode !== 'creator' && bouquet && <Text className='invite'>{bouquet.creatorName} 的花束 · {bouquet.flowers.length}/{MAX_FLOWERS}</Text>}
          <BouquetStage
            flowers={stageFlowers}
            vaseId={bouquet?.vaseId || vaseId}
            greenId={bouquet?.greenId || greenId}
            moodId={stageMood}
            activeFlowerId={activeFlowerId}
            newestFlowerId={newestFlowerId}
            immersive={mode === 'view'}
            onFlowerTap={entry => setActiveFlowerId(current => current === entry.id ? undefined : entry.id)}
            onCloseBubble={() => setActiveFlowerId(undefined)}
          />
          {loading ? <Text className='loading'>正在打开花束…</Text> : mode === 'view' && bouquet ? (
            <View className='view-panel'>
              <Text className='view-panel__title'>{buildShareTitle(bouquet)}</Text>
              <Text className='view-panel__hint'>{bouquet.flowers.length >= MAX_FLOWERS ? '12 朵花已经插满，点花朵可以看祝福' : `点花朵可以看祝福，还可以加入 ${MAX_FLOWERS - bouquet.flowers.length} 朵花`}</Text>
              <View className='view-panel__actions'>
                <Button className='primary-button' disabled={busy || undefined} onClick={share}><Text className='action-label'>{posterAction === 'share' ? '正在准备分享…' : '分享花束图片'}</Text></Button>
                <Button className='secondary-button' disabled={busy || undefined} onClick={savePoster}><Text className='action-label'>{posterAction === 'save' ? '正在生成配图…' : '保存 3:4 笔记配图'}</Text></Button>
              </View>
              <Text className='view-panel__note'>花束保存在当前设备；分享的是图片。</Text>
              <View className='view-panel__links'>
                <Text onClick={() => setShowWishes(value => !value)}>{showWishes ? '收起祝福' : `祝福列表 (${bouquet.flowers.length})`}</Text>
                {bouquet.flowers.length < MAX_FLOWERS && <Text onClick={() => { setMode('contributor'); setSelectedFlowers([]) }}>继续添花</Text>}
                <Text onClick={startNew}>重新做一束</Text>
              </View>
              {showWishes && <View className='wish-list'>{bouquet.flowers.map(item => <View key={item.id} className='wish-list__item'><Text className='wish-list__name'>{item.contributorName} · {flowerName(item.flowerId)}</Text><Text className='wish-list__text'>{item.blessing || '发起了这束花'}</Text></View>)}</View>}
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
              onVase={setVaseId}
              onGreen={setGreenId}
              onMood={setMoodId}
              onName={setName}
              onBlessing={setBlessing}
              onSubmit={submit}
            />
          )}
        </View>
      )}
    </View>
  )
}
