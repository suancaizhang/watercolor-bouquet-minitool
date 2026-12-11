import { Button, Input, Text, Textarea, View } from '@tarojs/components'
import { useState } from 'react'
import { FLOWER_OPTIONS, GREEN_OPTIONS, MAX_BLESSING_LENGTH, MAX_NAME_LENGTH, MOOD_OPTIONS, VASE_OPTIONS } from '../config/bouquetAssets'
import type { FlowerId, GreenId, MoodId, PageMode, VaseId } from '../types/bouquet'
import { FlowerArt, GreenArt, VaseArt } from './WatercolorArt'

interface Props {
  mode: Exclude<PageMode, 'view'>
  selectedFlowers: FlowerId[]
  maxFlowers: number
  vaseId: VaseId
  greenId: GreenId
  moodId: MoodId
  name: string
  blessing: string
  busy: boolean
  onToggleFlower: (id: FlowerId) => void
  onVase: (id: VaseId) => void
  onGreen: (id: GreenId) => void
  onMood: (id: MoodId) => void
  onName: (value: string) => void
  onBlessing: (value: string) => void
  onSubmit: () => void
}

export default function CreatorControls(props: Props) {
  const [nameFocused, setNameFocused] = useState(false)
  const [section, setSection] = useState<'flowers' | 'vase' | 'greens' | 'mood'>('flowers')
  const [flowerGroup, setFlowerGroup] = useState<'focal' | 'filler' | 'line'>('focal')
  const full = props.selectedFlowers.length >= props.maxFlowers
  const creator = props.mode === 'creator'
  const groups = [{ id: 'focal', name: '主花' }, { id: 'filler', name: '配花' }, { id: 'line', name: '线条' }] as const
  const visibleFlowers = FLOWER_OPTIONS.filter(option => option.group === flowerGroup)
  const vase = VASE_OPTIONS.find(option => option.id === props.vaseId)
  const green = GREEN_OPTIONS.find(option => option.id === props.greenId)
  return (
    <View className='controls'>
      <View className='controls__heading'><Text className='controls__strong'>搭配你的花束</Text><Text className='selection-count'>已选 {props.selectedFlowers.length} / {props.maxFlowers}</Text></View>
      <Text className='controls__intro'>{creator ? '一枝主花、几朵小花，再添一点高低错落。最多选 3 枝，多头花也算一枝。' : '挑一枝花，留下想说的话。'}</Text>
      {creator && <View className='material-tabs' aria-label='搭配分类'>
        {([{ id: 'flowers', name: '花材' }, { id: 'vase', name: '花瓶' }, { id: 'greens', name: '配叶' }, { id: 'mood', name: '氛围' }] as const).map(item => <Button key={item.id} aria-pressed={section === item.id} aria-controls='material-panel' className={`material-tab ${section === item.id ? 'is-active' : ''}`} onClick={() => setSection(item.id)}>{item.name}</Button>)}
      </View>}
      <View id='material-panel' key={creator ? section : 'flowers'} className='material-panel'>
      {(!creator || section === 'flowers') && <View>
      <View className='flower-filters'>
        {groups.map(group => <Button key={group.id} aria-label={`${group.name}${flowerGroup === group.id ? '，当前分类' : ''}`} aria-pressed={flowerGroup === group.id} className={`flower-filter ${flowerGroup === group.id ? 'is-active' : ''}`} onClick={() => setFlowerGroup(group.id)}>{group.name}<Text className='flower-filter__count'>{FLOWER_OPTIONS.filter(option => option.group === group.id).length}</Text></Button>)}
      </View>
      <Text className='flower-group-hint'>{flowerGroup === 'focal' ? '决定花束的主色，留一枝位置给轻盈配花。' : flowerGroup === 'filler' ? '小花成簇、细枝留白，让花束边缘柔和起来。' : '向上生长的花序，打破圆球形的花束轮廓。'}</Text>
      <View className='flower-selection' aria-live='polite'>
        <Text className={`flower-selection__label ${full && creator ? 'flower-selection__label--full' : ''}`}>{full && creator ? '已选满 3 枝，先移除一枝再替换' : props.selectedFlowers.length ? '已放进花束 · 轻点移除' : '花束还空着，挑一枝喜欢的吧'}</Text>
        <View className='flower-selection__items'>{props.selectedFlowers.map(id => <Button key={id} className='selected-flower' aria-label={`移除${FLOWER_OPTIONS.find(option => option.id === id)?.name}`} onClick={() => props.onToggleFlower(id)}>{FLOWER_OPTIONS.find(option => option.id === id)?.name}<Text className='selected-flower__remove'>×</Text></Button>)}</View>
      </View>
      <View className='flower-grid'>
        {visibleFlowers.map(option => {
          const selected = props.selectedFlowers.includes(option.id)
          const unavailable = creator && full && !selected
          return (
            <Button disabled={unavailable} aria-label={`${option.name}${selected ? '，已选中' : unavailable ? '，已达上限，请先移除已选花材' : ''}${option.hint ? `，${option.hint}` : ''}`} aria-pressed={selected} key={option.id} className={`asset-tile ${selected ? 'is-selected' : ''} ${unavailable ? 'is-muted' : ''}`} onClick={() => props.onToggleFlower(option.id)}>
              <FlowerArt id={option.id} className='asset-tile__art' />
              <Text className='asset-tile__label'>{option.name}</Text>
              {selected && <Text className='asset-tile__check'>✓</Text>}
            </Button>
          )
        })}
      </View>
      </View>}
      {creator && section === 'vase' && (
        <View>
          <View className='option-row'>
            <Text className='option-row__label'>花瓶</Text>
            <View className='flower-selection' aria-live='polite'>
              <Text className='flower-selection__label'>{vase ? '已选花瓶 · 再点一次或点标签移除' : '未选花瓶 · 花束也可以自由盛开'}</Text>
              {vase && <Button className='selected-flower' aria-label={`移除${vase.name}`} onClick={() => props.onVase(vase.id)}>{vase.name}<Text className='selected-flower__remove'>×</Text></Button>}
            </View>
            <View className='option-row__items option-row__items--catalog'>
              {VASE_OPTIONS.map(option => <Button aria-label={`${option.name}${props.vaseId === option.id ? '，已选中' : ''}`} aria-pressed={props.vaseId === option.id} key={option.id} className={`asset-tile asset-tile--small ${props.vaseId === option.id ? 'is-selected' : ''}`} onClick={() => props.onVase(option.id)}><VaseArt id={option.id} className='asset-tile__art asset-tile__art--vase' /><Text className='option-caption'>{option.name}</Text>{props.vaseId === option.id && <Text className='asset-tile__check'>✓</Text>}</Button>)}
            </View>
          </View>
          {vase?.hint && <Text className='option-hint'>{vase.name} · {vase.hint}</Text>}
        </View>
      )}
      {creator && section === 'greens' && (
        <View>
          <View className='option-row'>
            <Text className='option-row__label'>配叶</Text>
            <View className='flower-selection' aria-live='polite'>
              <Text className='flower-selection__label'>{props.greenId === 'none' ? '未选配叶 · 保留花朵本来的样子' : '已选配叶 · 再点一次或点标签移除'}</Text>
              {green && props.greenId !== 'none' && <Button className='selected-flower' aria-label={`移除${green.name}`} onClick={() => props.onGreen(green.id)}>{green.name}<Text className='selected-flower__remove'>×</Text></Button>}
            </View>
            <View className='option-row__items option-row__items--catalog'>
              {GREEN_OPTIONS.map(option => <Button aria-label={`${option.name}${props.greenId === option.id ? '，已选中' : ''}`} aria-pressed={props.greenId === option.id} key={option.id} className={`asset-tile asset-tile--small ${props.greenId === option.id ? 'is-selected' : ''}`} onClick={() => props.onGreen(option.id)}>{option.id === 'none' ? <Text className='asset-tile__none'>-</Text> : <GreenArt id={option.id} className='asset-tile__art' />}<Text className='option-caption'>{option.name}</Text>{props.greenId === option.id && <Text className='asset-tile__check'>✓</Text>}</Button>)}
            </View>
          </View>
          {green?.hint && <Text className='option-hint'>{green.name} · {green.hint}</Text>}
        </View>
      )}
      {creator && section === 'mood' && (
        <View>
          <View className='option-row'>
            <Text className='option-row__label'>氛围 · {MOOD_OPTIONS.find(option => option.id === props.moodId)?.name}</Text>
            <View className='option-row__items'>
              {MOOD_OPTIONS.map(option => <Button aria-label={option.name} aria-pressed={props.moodId === option.id} key={option.id} className={`mood-dot ${props.moodId === option.id ? 'is-selected' : ''}`} onClick={() => props.onMood(option.id)}><View className='mood-dot__fill' style={{ background: option.swatch }} /></Button>)}
            </View>
          </View>
        </View>
      )}
      </View>
      <Text className='material-scroll-hint'>上下滑动选项 · 切换分类保留当前搭配</Text>
      <View className='field-head name-field-head'><Text className='field-label'>{creator ? '为这束花署名' : '你的名字'}</Text><Text className='name-field-count'>{Array.from(props.name).length} / {MAX_NAME_LENGTH}</Text></View>
      <Input className={`text-input ${nameFocused ? 'is-focused' : ''}`} aria-label={creator ? '为这束花署名' : '你的名字'} type='text' confirmType='done' value={props.name} maxlength={MAX_NAME_LENGTH} placeholder='输入好友认识你的名字' onFocus={() => setNameFocused(true)} onBlur={() => setNameFocused(false)} onInput={event => props.onName(event.detail.value)} />
      {!creator && (
        <View>
          <View className='field-head'><Text className='field-label'>写一句祝福</Text><Text className='field-count'>{Array.from(props.blessing).length}/{MAX_BLESSING_LENGTH}</Text></View>
          <Textarea className='text-area' value={props.blessing} maxlength={MAX_BLESSING_LENGTH} placeholder='比如：愿你被温柔的事包围' onInput={event => props.onBlessing(event.detail.value)} />
        </View>
      )}
      <Button disabled={props.busy} className={`primary-button ${props.busy ? 'is-busy' : ''}`} onClick={props.onSubmit}>{props.busy ? '正在收好你的心意…' : creator ? '制作我的花束 →' : '把我的花插进去'}</Button>
      <Text className='controls__footnote'>把日常的小小心意，装进一束花里。</Text>
    </View>
  )
}
