import { Image, Text, View } from '@tarojs/components'
import Taro from '@tarojs/taro'
import { moodById } from '../config/bouquetAssets'
import type { FlowerEntry, GreenId, MoodId, VaseId } from '../types/bouquet'
import BlessingBubble from './BlessingBubble'
import { slotFor } from './slotCalculator'
import { FlowerArt, GreenArt, VaseArt } from './WatercolorArt'
import { paintedStemSvg, vaseGeometry } from './bouquetGeometry'
import { svgDataUri } from './watercolorSvg'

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

const UNIT = 5
const FLOWER_LAYER_HALF_WIDTH = 300

export default function BouquetStage(props: Props) {
  const mood = moodById(props.moodId)
  const active = props.flowers.find(item => item.id === props.activeFlowerId)
  const vase = vaseGeometry(props.vaseId)
  const vaseStyle = { left: Taro.pxTransform(vase.left), top: Taro.pxTransform(vase.top) }
  return (
    <View className={`stage ${props.immersive ? 'stage--immersive' : ''}`} style={{ color: mood.ink }}>
      <View className='stage__bg' style={{ background: `linear-gradient(180deg, ${mood.top}, ${mood.bottom})` }}>
        <View className='stage__halo' />
      </View>
      <View className='stage__caption'><Text className='stage__edition'>THE LITTLE FLOWER STUDIO</Text><Text className='stage__caption-title'>{props.immersive ? '一束花，一份心意' : '今天，也为自己开一朵花'}</Text></View>
      <View className='stage__mouth'>
        <View className='stage__vase stage__vase--back' style={vaseStyle}><VaseArt id={props.vaseId} className='stage__vase-art' /></View>
        <View className='stage__greens'><GreenArt id={props.greenId} className='stage__green-art' /></View>
        <View className='stage__flowers'>
          {props.flowers.map(entry => {
            const slot = slotFor(entry.slotIndex, props.flowers.length)
            return (
              <View
                key={entry.id}
                className={`stem-flower ${entry.id === props.newestFlowerId ? 'stem-flower--new' : ''}`}
                style={{ left: Taro.pxTransform(FLOWER_LAYER_HALF_WIDTH + slot.x * UNIT), bottom: Taro.pxTransform(-slot.y * UNIT), transform: `translateX(-50%) rotate(${slot.rotate}deg) scale(${slot.scale})` }}
                onClick={() => props.onFlowerTap(entry)}
              >
                <View className='stem-flower__sway' style={{ animationDelay: `${entry.slotIndex * -0.37}s` }}>
                  <FlowerArt id={entry.flowerId} className='stem-flower__head' />
                  <Image className='stem-flower__stem' src={svgDataUri(paintedStemSvg(slot.stemLength * UNIT, entry.slotIndex))} style={{ height: Taro.pxTransform(slot.stemLength * UNIT) }} mode='scaleToFill' />
                </View>
              </View>
            )
          })}
        </View>
        <View className='stage__vase' style={{ ...vaseStyle, clipPath: vase.clip, WebkitClipPath: vase.clip }}><VaseArt id={props.vaseId} className='stage__vase-art' /></View>
      </View>
      {active && <View className='stage__bubble'><BlessingBubble entry={active} onClose={props.onCloseBubble} /></View>}
      {!props.flowers.length && <Text className='stage__empty'>挑一朵花，花束就从这里开始</Text>}
    </View>
  )
}
