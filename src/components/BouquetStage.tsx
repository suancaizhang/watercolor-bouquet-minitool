import { Image, Text, View } from '@tarojs/components'
import Taro from '@tarojs/taro'
import { moodById } from '../config/bouquetAssets'
import type { FlowerEntry, GreenId, MoodId, VaseId } from '../types/bouquet'
import BlessingBubble from './BlessingBubble'
import { FlowerArt, GreenArt, VaseArt } from './WatercolorArt'
import { flowerGeometry, greenGeometry, paintedStemSvg, vaseGeometry } from './bouquetGeometry'
import { submergedStemsSvg } from './glassStems'
import { MOOD_CIRCLES, MOOD_PETALS, petalSvg } from './moodDecorations'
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
  const submerged = submergedStemsSvg(props.vaseId, props.flowers, props.greenId)
  const green = greenGeometry(props.greenId)
  return (
    <View className={`stage ${props.immersive ? 'stage--immersive' : ''}`} style={{ color: mood.ink }}>
      <View className='stage__bg' style={{ background: `linear-gradient(180deg, ${mood.top}, ${mood.bottom})` }}>
        <View className='stage__halo' />
        <View key={props.moodId} className='stage__decorations' aria-hidden='true'>
          {MOOD_CIRCLES.map((dot, index) => <View key={`circle-${index}`} className='stage__mood-circle' style={{ left: `${dot.x}%`, top: `${dot.y}%`, width: `${dot.size}%`, paddingTop: `${dot.size}%`, background: mood.glow[dot.color], opacity: dot.opacity }} />)}
          {MOOD_PETALS.map((petal, index) => <View key={`petal-${index}`} className='stage__mood-petal' style={{ left: `${petal.x}%`, top: `${petal.y}%`, width: `${petal.size}%`, paddingTop: `${petal.size * 32 / 24}%`, transform: `translate(-50%, -50%) rotate(${petal.rotate}deg)` }}><Image className='stage__petal-art' src={svgDataUri(petalSvg(mood.petal))} mode='aspectFit' style={{ animationDelay: `${index * -.8}s` }} /></View>)}
        </View>
      </View>
      <View className='stage__caption'><Text className='stage__edition'>THE LITTLE FLOWER STUDIO</Text><Text className='stage__caption-title'>{props.immersive ? '一束花，一份心意' : '今天，也为自己开一朵花'}</Text></View>
      <View className='stage__mouth'>
        {props.vaseId !== 'none' && <View className='stage__ground-shadow' style={{ left: Taro.pxTransform(vase.shadow.x - vase.shadow.width / 2), top: Taro.pxTransform(vase.shadow.y - vase.shadow.height / 2), width: Taro.pxTransform(vase.shadow.width), height: Taro.pxTransform(vase.shadow.height) }} />}
        <View className='stage__vase stage__vase--back' style={vaseStyle}><VaseArt id={props.vaseId} className='stage__vase-art' /></View>
        <View className='stage__greens' style={{ left: Taro.pxTransform(green.left), top: Taro.pxTransform(green.top), bottom: 'auto', width: Taro.pxTransform(green.width), height: Taro.pxTransform(green.height), transformOrigin: `${Taro.pxTransform(green.pivotX)} ${Taro.pxTransform(green.pivotY)}`, transform: `rotate(${green.rotate}deg)` }}><GreenArt id={props.greenId} className='stage__green-art' /></View>
        <View className='stage__flowers'>
          {props.flowers.map(entry => {
            const slot = flowerGeometry(entry.flowerId, entry.slotIndex, props.flowers.length)
            return (
              <View
                key={entry.id}
                className={`stem-flower ${entry.id === props.newestFlowerId ? 'stem-flower--new' : ''}`}
                style={{ left: Taro.pxTransform(FLOWER_LAYER_HALF_WIDTH + slot.x * UNIT), bottom: Taro.pxTransform(-slot.y * UNIT), transform: `translateX(-50%) rotate(${slot.rotate}deg) scale(${slot.scale})` }}
                onClick={() => props.onFlowerTap(entry)}
              >
                <View className='stem-flower__sway' style={{ animationDelay: `${entry.slotIndex * -0.37}s` }}>
                  <FlowerArt id={entry.flowerId} className='stem-flower__head' style={{ width: Taro.pxTransform(slot.width), height: Taro.pxTransform(slot.height), marginBottom: Taro.pxTransform(-slot.overlap) }} />
                  <Image className='stem-flower__stem' src={svgDataUri(paintedStemSvg(slot.stemHeight, entry.slotIndex))} style={{ width: Taro.pxTransform(72), height: Taro.pxTransform(slot.stemHeight) }} mode='scaleToFill' />
                </View>
              </View>
            )
          })}
        </View>
        {submerged && <Image className='stage__vase stage__vase--stems' style={vaseStyle} src={svgDataUri(submerged)} mode='scaleToFill' />}
        <View className='stage__vase' style={{ ...vaseStyle, clipPath: vase.clip, WebkitClipPath: vase.clip }}><VaseArt id={props.vaseId} className='stage__vase-art' /></View>
      </View>
      {active && <View className='stage__bubble'><BlessingBubble entry={active} onClose={props.onCloseBubble} /></View>}
      {!props.flowers.length && <Text className='stage__empty'>挑一朵花，花束就从这里开始</Text>}
    </View>
  )
}
