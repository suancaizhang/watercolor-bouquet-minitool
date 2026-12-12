import lisianthusWhite from '../assets/flowers/lisianthusWhite.png'
import lisianthusChampagne from '../assets/flowers/lisianthusChampagne.png'
import lisianthusPink from '../assets/flowers/lisianthusPink.png'
import chamomile from '../assets/flowers/chamomile.png'
import gypsophila from '../assets/flowers/gypsophila.png'
import sprayRoseCandy from '../assets/flowers/sprayRoseCandy.png'
import sprayRoseOrange from '../assets/flowers/sprayRoseOrange.png'
import stock from '../assets/flowers/stock.png'
import delphinium from '../assets/flowers/delphinium.png'
import carnationChampagneImage from '../assets/flowers/carnationChampagne.png'
import carnationRedImage from '../assets/flowers/carnationRed.png'
import rosePinkImage from '../assets/flowers/rosePink.png'
import carnationPinkImage from '../assets/flowers/carnationPink.png'
import roseChampagneImage from '../assets/flowers/roseChampagne.png'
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
  hint?: string
}

export interface FlowerOption extends AssetOption<FlowerId> {
  group: 'focal' | 'filler' | 'line'
  form?: 'single' | 'spray' | 'airy' | 'line'
  stemRoot?: [number, number]
  featured?: boolean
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
export const FLOWER_OPTIONS: FlowerOption[] = [
  { id: 'roseChampagne', imageUrl: roseChampagneImage, name: '香槟玫瑰', group: 'focal', featured: true, hint: '温柔奶油色，日常送礼' },
  { id: 'rosePink', imageUrl: rosePinkImage, name: '粉玫瑰', group: 'focal', hint: '柔粉花瓣，浪漫不浓烈' },
  { id: 'carnationPink', imageUrl: carnationPinkImage, name: '粉康乃馨', group: 'focal', featured: true, hint: '细碎褶边，温柔百搭' },
  { id: 'carnationRed', imageUrl: carnationRedImage, name: '红康乃馨', group: 'focal', hint: '一抹暖红，点亮花束' },
  { id: 'carnationChampagne', imageUrl: carnationChampagneImage, name: '香槟康乃馨', group: 'focal', hint: '浅杏色，适合复古配色' },
  { id: 'lisianthusWhite', imageUrl: lisianthusWhite, stemRoot: [192, 578], name: '白洋桔梗', group: 'filler', form: 'spray', featured: true, hint: '柔软杯形花，填补空隙' },
  { id: 'lisianthusChampagne', imageUrl: lisianthusChampagne, stemRoot: [207, 583], name: '香槟洋桔梗', group: 'filler', form: 'spray', hint: '奶油薄瓣，柔和花束边缘' },
  { id: 'lisianthusPink', imageUrl: lisianthusPink, stemRoot: [192, 577], name: '粉洋桔梗', group: 'filler', form: 'spray', hint: '轻盈粉白，搭配主花' },
  { id: 'chamomile', imageUrl: chamomile, stemRoot: [198, 576], name: '洋甘菊', group: 'filler', form: 'airy', featured: true, hint: '多头小白花，日系清新' },
  { id: 'gypsophila', imageUrl: gypsophila, stemRoot: [211, 575], name: '满天星', group: 'filler', form: 'airy', featured: true, hint: '细枝白色花雾，增加留白' },
  { id: 'sprayRoseCandy', imageUrl: sprayRoseCandy, stemRoot: [209, 530], name: '狂欢泡泡', group: 'filler', form: 'spray', featured: true, hint: '粉色多头玫瑰，增加层次' },
  { id: 'sprayRoseOrange', imageUrl: sprayRoseOrange, stemRoot: [197, 546], name: '橙色芭比', group: 'filler', form: 'spray', hint: '杏橙多头玫瑰，小而蓬松' },
  { id: 'stock', imageUrl: stock, stemRoot: [206, 583], name: '紫罗兰', group: 'line', form: 'line', featured: true, hint: '渐高花序，拉开花束层次' },
  { id: 'delphinium', imageUrl: delphinium, stemRoot: [205, 581], name: '小飞燕', group: 'line', form: 'line', featured: true, hint: '疏朗蓝紫花，勾勒轻盈轮廓' },
  { id: 'peony', name: '粉色牡丹', imageUrl: peonyImage, group: 'focal' },
  { id: 'daisy', name: '白雏菊', imageUrl: daisyImage, group: 'focal' },
  { id: 'ranunculus', name: '橘色洋牡丹', imageUrl: ranunculusImage, group: 'focal' },
  { id: 'sunflower', name: '向日葵', imageUrl: sunflowerImage, group: 'focal' },
  { id: 'hydrangea', name: '蓝绣球', imageUrl: hydrangeaImage, group: 'focal' },
  { id: 'rose', name: '红玫瑰', imageUrl: roseImage, group: 'focal' },
  { id: 'tulip', name: '郁金香', imageUrl: tulipImage, group: 'focal' },
  { id: 'lily', name: '百合', imageUrl: lilyImage, group: 'focal' }
]

export const VASE_OPTIONS: AssetOption<VaseId>[] = [
  { id: 'glassCylinder', name: '透明直筒', hint: '基础百搭，清楚看见水位' },
  { id: 'glassWaist', name: '透明收腰', hint: '收拢软杆，适合郁金香、洋牡丹' },
  { id: 'glassFlared', name: '透明广口', hint: '舒展花束，适合绣球、多头玫瑰' },
  { id: 'tallSlender', name: '细长高瓶', hint: '托起线条花，适合紫罗兰、小飞燕' },
  { id: 'pinkRound', name: '粉色圆瓶', imageUrl: pinkRoundImage },
  { id: 'celadon', name: '青瓷筒瓶', imageUrl: celadonImage },
  { id: 'glassJar', name: '玻璃罐', imageUrl: glassJarImage },
  { id: 'blueBowl', name: '蓝色矮钵', imageUrl: blueBowlImage }
]

export const GREEN_OPTIONS: AssetOption<GreenId>[] = [
  { id: 'dustyMiller', name: '银叶菊', hint: '灰绿绒叶，搭配冷色与复古色' },
  { id: 'fountainGrass', name: '喷泉草', hint: '弧形细叶与穗，增添空气感' },
  { id: 'solidago', name: '黄莺', hint: '细碎金黄，搭配红玫瑰和向日葵' },
  { id: 'leatherleaf', name: '高山羊齿', hint: '深绿骨架，衬托花束轮廓' },
  { id: 'gardenia', name: '栀子叶', hint: '硬挺亮叶，勾勒清晰边缘' },
  { id: 'eucalyptus', name: '尤加利叶', imageUrl: eucalyptusImage },
  { id: 'fern', name: '蕨类', imageUrl: fernImage },
  { id: 'rosemary', name: '迷迭香', imageUrl: rosemaryImage },
  { id: 'none', name: '无配叶' }
]

export const MOOD_OPTIONS: MoodOption[] = [
  { id: 'blush', name: '浅粉', swatch: '#ffd2e7', top: '#fff8fb', bottom: '#ffe8f2', glow: ['#ffd8e8', '#fff1c7', '#eee5ff'], petal: '#ffb7d2', ink: '#5a2741' },
  { id: 'cream', name: '奶油黄', swatch: '#ffd27c', top: '#fffbed', bottom: '#fff0c9', glow: ['#ffe6a3', '#ffd7c2', '#fff6d8'], petal: '#ffc49a', ink: '#5d3e1f' },
  { id: 'lavender', name: '淡紫', swatch: '#c7b2ef', top: '#fbf8ff', bottom: '#eee6ff', glow: ['#ded1ff', '#ffd8eb', '#ecf0ff'], petal: '#e2abc9', ink: '#3f315f' },
  { id: 'mint', name: '薄荷绿', swatch: '#aee59e', top: '#f8fff7', bottom: '#e4f8e6', glow: ['#c9f2cf', '#fff1c7', '#d7f2ef'], petal: '#e7aac3', ink: '#24452f' },
  { id: 'coral', name: '珊瑚粉', swatch: '#f497b8', top: '#fff8f6', bottom: '#ffe1e7', glow: ['#ffc8d6', '#ffd9bd', '#ffe8f2'], petal: '#ff9fb9', ink: '#5d2534' },
  { id: 'night', name: '静谧深蓝', swatch: '#151d45', top: '#28335f', bottom: '#111a3d', glow: ['#4c5c99', '#7f689e', '#243e74'], petal: '#d3b4de', ink: '#f7f2ff' }
]

export const MAX_FLOWERS = 12
export const MAX_CREATOR_FLOWERS = 3
export const MAX_BLESSING_LENGTH = 100
export const MAX_NAME_LENGTH = 20

export const flowerName = (id: FlowerId) => FLOWER_OPTIONS.find(item => item.id === id)?.name || '花朵'
export const moodById = (id: MoodId) => MOOD_OPTIONS.find(item => item.id === id) || MOOD_OPTIONS[0]
