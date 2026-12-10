import { Button, Input, Text, Textarea, View } from '@tarojs/components'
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
  const full = props.selectedFlowers.length >= props.maxFlowers
  const creator = props.mode === 'creator'
  return (
    <View className='controls'>
      <View className='controls__heading'><Text className='controls__strong'>01 / 挑选心意</Text><Text className='selection-count'>已选 {props.selectedFlowers.length} / {props.maxFlowers}</Text></View>
      <Text className='controls__intro'>{creator ? '最多挑选 3 朵，再次轻点即可放回。' : '挑一朵花，留下想说的话。'}</Text>
      <View className='flower-grid'>
        {FLOWER_OPTIONS.map(option => {
          const selected = props.selectedFlowers.includes(option.id)
          return (
            <Button aria-label={`${option.name}${selected ? '，已选中' : ''}`} key={option.id} className={`asset-tile ${selected ? 'is-selected' : ''} ${full && !selected ? 'is-muted' : ''}`} onClick={() => props.onToggleFlower(option.id)}>
              <FlowerArt id={option.id} className='asset-tile__art' />
              <Text className='asset-tile__label'>{option.name}</Text>
              {selected && <Text className='asset-tile__check'>✓</Text>}
            </Button>
          )
        })}
      </View>
      {creator && (
        <View>
          <Text className='controls__section'>02 / 搭配一点温柔</Text>
          <View className='option-row'>
            <Text className='option-row__label'>花瓶</Text>
            <View className='option-row__items'>
              {VASE_OPTIONS.map(option => <Button aria-label={option.name} key={option.id} className={`asset-tile asset-tile--small ${props.vaseId === option.id ? 'is-selected' : ''}`} onClick={() => props.onVase(option.id)}><VaseArt id={option.id} className='asset-tile__art' /><Text className='option-caption'>{option.name}</Text></Button>)}
            </View>
          </View>
          <View className='option-row'>
            <Text className='option-row__label'>配叶</Text>
            <View className='option-row__items'>
              {GREEN_OPTIONS.map(option => <Button aria-label={option.name} key={option.id} className={`asset-tile asset-tile--small ${props.greenId === option.id ? 'is-selected' : ''}`} onClick={() => props.onGreen(option.id)}>{option.id === 'none' ? <Text className='asset-tile__none'>-</Text> : <GreenArt id={option.id} className='asset-tile__art' />}<Text className='option-caption'>{option.name}</Text></Button>)}
            </View>
          </View>
          <View className='option-row'>
            <Text className='option-row__label'>氛围</Text>
            <View className='option-row__items'>
              {MOOD_OPTIONS.map(option => <Button aria-label={option.name} key={option.id} className={`mood-dot ${props.moodId === option.id ? 'is-selected' : ''}`} onClick={() => props.onMood(option.id)}><View className='mood-dot__fill' style={{ background: option.swatch }} /></Button>)}
            </View>
          </View>
        </View>
      )}
      <Text className='field-label'>{creator ? '03 / 为这束花署名' : '你的名字'}</Text>
      <Input className='text-input' value={props.name} maxlength={MAX_NAME_LENGTH} placeholder='输入好友认识你的名字' onInput={event => props.onName(event.detail.value)} />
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
