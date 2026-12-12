import { useLayoutEffect, useRef } from 'react'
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
  compact?: boolean
  previewHeight?: number
  onFlowerTap: (entry: FlowerEntry) => void
  onCloseBubble: () => void
}

const UNIT = 5
const FLOWER_LAYER_HALF_WIDTH = 300

export default function BouquetStage(props: Props) {
  const stageRef = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const fit = () => {
      const stage = stageRef.current
      if (!stage) return
      const mouth = stage.querySelector<HTMLElement>('.stage__mouth')
      const vase = stage.querySelector<HTMLElement>('.stage__vase')
      if (!mouth || !vase) return
      if (window.innerWidth >= 900) { mouth.style.transform = ''; mouth.style.bottom = ''; return }
      const unit = parseFloat(getComputedStyle(vase).width) / 270
      if (!unit) return
      const top = props.previewHeight === undefined ? 45 : 12 + 33 * Math.max(0, Math.min(1, (props.previewHeight - 205) / 95))
      const bottom = 16
      const scale = Math.min((stage.clientHeight - top - bottom) / (850 * unit), (stage.clientWidth - 28) / (760 * unit))
      mouth.style.transform = `scale(${scale})`
      mouth.style.bottom = `${bottom + 270 * unit * scale}px`
    }
    fit()
    // Taro custom elements and responsive rem styles may finish after React layout.
    let frame = requestAnimationFrame(() => { fit(); frame = requestAnimationFrame(fit) })
    const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(fit) : undefined
    if (stageRef.current) {
      observer?.observe(stageRef.current)
      const vase = stageRef.current.querySelector('.stage__vase')
      if (vase) observer?.observe(vase)
    }
    window.addEventListener('resize', fit)
    return () => { cancelAnimationFrame(frame); observer?.disconnect(); window.removeEventListener('resize', fit) }
  }, [props.compact, props.immersive, props.previewHeight])
  const mood = moodById(props.moodId)
  const active = props.flowers.find(item => item.id === props.activeFlowerId)
  const vase = vaseGeometry(props.vaseId)
  const vaseStyle = { left: Taro.pxTransform(vase.left), top: Taro.pxTransform(vase.top) }
  const submerged = submergedStemsSvg(props.vaseId, props.flowers, props.greenId)
  const green = greenGeometry(props.greenId)
  return (
    <View ref={stageRef} className={`stage ${props.immersive ? 'stage--immersive' : ''}`} style={{ color: mood.ink }}>
      <View className='stage__bg' style={{ background: `linear-gradient(180deg, ${mood.top}, ${mood.bottom})` }}>
        <View className='stage__halo' />
        <View key={props.moodId} className='stage__decorations' aria-hidden='true'>
          {MOOD_CIRCLES.map((dot, index) => <View key={`circle-${index}`} className='stage__mood-circle' style={{ left: `${dot.x}%`, top: `${dot.y}%`, width: `${dot.size}%`, paddingTop: `${dot.size}%`, background: mood.glow[dot.color], opacity: dot.opacity }} />)}
          {MOOD_PETALS.map((petal, index) => <View key={`petal-${index}`} className='stage__mood-petal' style={{ left: `${petal.x}%`, top: `${petal.y}%`, width: `${petal.size}%`, paddingTop: `${petal.size * 32 / 24}%`, transform: `translate(-50%, -50%) rotate(${petal.rotate}deg)` }}><Image className='stage__petal-art' src={svgDataUri(petalSvg(mood.petal))} mode='aspectFit' style={{ animationDelay: `${index * -.8}s` }} /></View>)}
        </View>
      </View>
      <View className='stage__caption'><Text className='stage__caption-title'>{props.immersive ? '一束花，一份心意' : '今天，也为自己开一朵花'}</Text></View>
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
                  <FlowerArt id={entry.flowerId} className='stem-flower__head' style={{ left: Taro.pxTransform(slot.offsetX), width: Taro.pxTransform(slot.width), height: Taro.pxTransform(slot.height), marginBottom: Taro.pxTransform(-slot.overlap) }} />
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
