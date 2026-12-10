import rosemaryImage from '../assets/botanical/rosemary.png'
import fernImage from '../assets/botanical/fern.png'
import eucalyptusImage from '../assets/botanical/eucalyptus.png'
import blueBowlImage from '../assets/botanical/blueBowl.png'
import glassJarImage from '../assets/botanical/glassJar.png'
import celadonImage from '../assets/botanical/celadon.png'
import pinkRoundImage from '../assets/botanical/pinkRound.png'
import lilyImage from '../assets/flowers/lily.png'
import tulipImage from '../assets/flowers/tulip.png'
import roseImage from '../assets/flowers/rose.png'
import hydrangeaImage from '../assets/flowers/hydrangea.png'
import sunflowerImage from '../assets/flowers/sunflower.png'
import ranunculusImage from '../assets/flowers/ranunculus.png'
import daisyImage from '../assets/flowers/daisy.png'
import peonyImage from '../assets/flowers/peony.png'
import type { FlowerId, GreenId, MoodId, VaseId } from '../types/bouquet'

export interface AssetOption<T extends string> {
  id: T
  name: string
  imageUrl?: string
}

export interface MoodOption {
  id: MoodId
  name: string
  swatch: string
  top: string
  bottom: string
  glow: string[]
  petal: string
  ink: string
}

/**
 * Leave imageUrl empty to use the bundled watercolor SVG components.
 * Mini Tool pages cannot load external images, so every replacement must be a
 * bundled asset path such as "./assets/flowers/rose.png" or a data URI.
 */
export const FLOWER_OPTIONS: AssetOption<FlowerId>[] = [
  { id: 'peony', name: '粉色牡丹', imageUrl: peonyImage },
  { id: 'daisy', name: '白雏菊', imageUrl: daisyImage },
  { id: 'ranunculus', name: '橘色洋牡丹', imageUrl: ranunculusImage },
  { id: 'sunflower', name: '向日葵', imageUrl: sunflowerImage },
  { id: 'hydrangea', name: '蓝绣球', imageUrl: hydrangeaImage },
  { id: 'rose', name: '红玫瑰', imageUrl: roseImage },
  { id: 'tulip', name: '郁金香', imageUrl: tulipImage },
  { id: 'lily', name: '百合', imageUrl: lilyImage }
]

export const VASE_OPTIONS: AssetOption<VaseId>[] = [
  { id: 'pinkRound', name: '粉色圆瓶', imageUrl: pinkRoundImage },
  { id: 'celadon', name: '青瓷筒瓶', imageUrl: celadonImage },
  { id: 'glassJar', name: '玻璃罐', imageUrl: glassJarImage },
  { id: 'blueBowl', name: '蓝色矮钵', imageUrl: blueBowlImage }
]

export const GREEN_OPTIONS: AssetOption<GreenId>[] = [
  { id: 'eucalyptus', name: '尤加利叶', imageUrl: eucalyptusImage },
  { id: 'fern', name: '蕨类', imageUrl: fernImage },
  { id: 'rosemary', name: '迷迭香', imageUrl: rosemaryImage },
  { id: 'none', name: '无配叶' }
]

export const MOOD_OPTIONS: MoodOption[] = [
  { id: 'blush', name: '浅粉', swatch: '#ffd2e7', top: '#fff8fb', bottom: '#ffe8f2', glow: ['#ffd8e8', '#fff1c7', '#eee5ff'], petal: '#ffb7d2', ink: '#5a2741' },
  { id: 'cream', name: '奶油黄', swatch: '#ffd27c', top: '#fffbed', bottom: '#fff0c9', glow: ['#ffe6a3', '#ffd7c2', '#fff6d8'], petal: '#ffc49a', ink: '#5d3e1f' },
  { id: 'lavender', name: '淡紫', swatch: '#c7b2ef', top: '#fbf8ff', bottom: '#eee6ff', glow: ['#ded1ff', '#ffd8eb', '#ecf0ff'], petal: '#d6c4ff', ink: '#3f315f' },
  { id: 'mint', name: '薄荷绿', swatch: '#aee59e', top: '#f8fff7', bottom: '#e4f8e6', glow: ['#c9f2cf', '#fff1c7', '#d7f2ef'], petal: '#bce7c0', ink: '#24452f' },
  { id: 'coral', name: '珊瑚粉', swatch: '#f497b8', top: '#fff8f6', bottom: '#ffe1e7', glow: ['#ffc8d6', '#ffd9bd', '#ffe8f2'], petal: '#ff9fb9', ink: '#5d2534' },
  { id: 'night', name: '静谧深蓝', swatch: '#151d45', top: '#28335f', bottom: '#111a3d', glow: ['#4c5c99', '#7f689e', '#243e74'], petal: '#a7b8ff', ink: '#f7f2ff' }
]

export const MAX_FLOWERS = 12
export const MAX_CREATOR_FLOWERS = 3
export const MAX_BLESSING_LENGTH = 100
export const MAX_NAME_LENGTH = 20

export const flowerName = (id: FlowerId) => FLOWER_OPTIONS.find(item => item.id === id)?.name || '花朵'
export const moodById = (id: MoodId) => MOOD_OPTIONS.find(item => item.id === id) || MOOD_OPTIONS[0]
