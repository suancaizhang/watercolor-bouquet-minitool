import { Text, View } from '@tarojs/components'
import Taro from '@tarojs/taro'
import { moodById } from '../config/bouquetAssets'
import type { FlowerEntry, GreenId, MoodId, VaseId } from '../types/bouquet'
import BlessingBubble from './BlessingBubble'
import { slotFor } from './slotCalculator'
import { FlowerArt, GreenArt, VaseArt } from './WatercolorArt'

interface Props {
  flowers: FlowerEntry[]
  vaseId: VaseId
  greenId: GreenId
  moodId: MoodId
  activeFlowerId?: string
  newestFlowerId?: string
  immersive?: boolean
  onFlowerTap: (entry: FlowerEntry) => void
  onCloseBubble: () => void
}

const PETALS = [[12, 18, -18], [83, 12, 24], [9, 70, 36], [88, 64, -28], [62, 88, 18]]
const UNIT = 5
const FLOWER_LAYER_HALF_WIDTH = 300

export default function BouquetStage(props: Props) {
  const mood = moodById(props.moodId)
  const active = props.flowers.find(item => item.id === props.activeFlowerId)
  return (
    <View className={`stage ${props.immersive ? 'stage--immersive' : ''}`} style={{ color: mood.ink }}>
      <View className='stage__bg' style={{ background: `linear-gradient(180deg, ${mood.top}, ${mood.bottom})` }}>
        {mood.glow.concat(mood.glow).slice(0, 5).map((color, index) => <View key={index} className={`stage__glow stage__glow--${index}`} style={{ background: color }} />)}
        {PETALS.map(([left, top, rotate], index) => <View key={index} className='stage__petal' style={{ left: `${left}%`, top: `${top}%`, background: mood.petal, transform: `rotate(${rotate}deg)` }} />)}
      </View>
      <View className='stage__mouth'>
        <View className='stage__greens'><GreenArt id={props.greenId} className='stage__green-art' /></View>
        <View className='stage__flowers'>
          {props.flowers.map(entry => {
            const slot = slotFor(entry.slotIndex)
            return (
              <View
                key={entry.id}
                className={`stem-flower ${entry.id === props.newestFlowerId ? 'stem-flower--new' : ''}`}
                style={{ left: Taro.pxTransform(FLOWER_LAYER_HALF_WIDTH + slot.x * UNIT), bottom: Taro.pxTransform(-slot.y * UNIT), transform: `translateX(-50%) rotate(${slot.rotate}deg) scale(${slot.scale})` }}
                onClick={() => props.onFlowerTap(entry)}
              >
                <View className='stem-flower__sway' style={{ animationDelay: `${entry.slotIndex * -0.37}s` }}>
                  <FlowerArt id={entry.flowerId} className='stem-flower__head' />
                  <View className='stem-flower__stem' style={{ height: Taro.pxTransform(slot.stemLength * UNIT) }} />
                </View>
              </View>
            )
          })}
        </View>
        <View className='stage__vase' style={props.vaseId === 'blueBowl' ? { top: Taro.pxTransform(-160) } : undefined}><VaseArt id={props.vaseId} className='stage__vase-art' /></View>
      </View>
      {active && <View className='stage__bubble'><BlessingBubble entry={active} onClose={props.onCloseBubble} /></View>}
      {!props.flowers.length && <Text className='stage__empty'>挑一朵花，花束就从这里开始</Text>}
    </View>
  )
}
