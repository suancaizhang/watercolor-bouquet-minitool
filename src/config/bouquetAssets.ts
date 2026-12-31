import dustyMillerImage from '../assets/botanical/dustyMiller.png'
import fountainGrassImage from '../assets/botanical/fountainGrass.png'
import solidagoImage from '../assets/botanical/solidago.png'
import leatherleafImage from '../assets/botanical/leatherleaf.png'
import gardeniaImage from '../assets/botanical/gardenia.png'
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
import eucalyptusImage from '../assets/botanical/silverDollar.png'
import blueBowlImage from '../assets/botanical/blueBowl.png'
import glassJarImage from '../assets/botanical/glassJar.png'
import celadonImage from '../assets/botanical/celadon.png'
import pinkRoundImage from '../assets/botanical/pinkRound.png'
import lilyImage from '../assets/flowers/lily-studio.png'
import tulipImage from '../assets/flowers/tulip-studio.png'
import roseImage from '../assets/flowers/rose.png'
import hydrangeaImage from '../assets/flowers/hydrangea-studio.png'
import sunflowerImage from '../assets/flowers/sunflower.png'
import ranunculusImage from '../assets/flowers/ranunculus-studio.png'
import daisyImage from '../assets/flowers/daisy-studio.png'
import peonyImage from '../assets/flowers/peony-studio.png'
import anemoneImage from '../assets/flowers/anemone.png'
import dahliaImage from '../assets/flowers/dahlia.png'
import forgetImage from '../assets/flowers/forgetMeNot.png'
import snapdragonImage from '../assets/flowers/snapdragon.png'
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
  /** dx/dy, width and mixed green at the join, in the 416×624 spray. */
  joint?: [number, number, string]
  featured?: boolean
}

export interface MoodOption {
  id: MoodId
  name: string
  verse: string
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
  { id: 'lisianthusWhite', imageUrl: lisianthusWhite, stemRoot: [195, 570], joint: [-0.16, 8, '#b0ba96'], name: '白洋桔梗', group: 'filler', form: 'spray', featured: true, hint: '柔软杯形花，填补空隙' },
  { id: 'lisianthusChampagne', imageUrl: lisianthusChampagne, stemRoot: [205, 575], joint: [0.18, 8, '#acb48a'], name: '香槟洋桔梗', group: 'filler', form: 'spray', hint: '奶油薄瓣，柔和花束边缘' },
  { id: 'lisianthusPink', imageUrl: lisianthusPink, stemRoot: [195, 569], joint: [-0.2, 8, '#b2bb96'], name: '粉洋桔梗', group: 'filler', form: 'spray', hint: '轻盈粉白，搭配主花' },
  { id: 'chamomile', imageUrl: chamomile, stemRoot: [196, 567], joint: [0.13, 5, '#818947'], name: '洋甘菊', group: 'filler', form: 'airy', featured: true, hint: '多头小白花，日系清新' },
  { id: 'gypsophila', imageUrl: gypsophila, stemRoot: [210, 567], joint: [0.25, 5, '#a5ae7f'], name: '满天星', group: 'filler', form: 'airy', featured: true, hint: '细枝白色花雾，增加留白' },
  { id: 'sprayRoseCandy', imageUrl: sprayRoseCandy, stemRoot: [208, 529], joint: [0.3, 9, '#afba8d'], name: '狂欢泡泡', group: 'filler', form: 'spray', featured: true, hint: '粉色多头玫瑰，增加层次' },
  { id: 'sprayRoseOrange', imageUrl: sprayRoseOrange, stemRoot: [198, 549], joint: [-0.13, 8, '#acac70'], name: '橙色芭比', group: 'filler', form: 'spray', hint: '杏橙多头玫瑰，小而蓬松' },
  { id: 'stock', imageUrl: stock, stemRoot: [203, 575], joint: [0.16, 7, '#aab68e'], name: '紫罗兰', group: 'line', form: 'line', featured: true, hint: '渐高花序，拉开花束层次' },
  { id: 'delphinium', imageUrl: delphinium, stemRoot: [206, 573], joint: [-0.2, 7, '#9ca681'], name: '小飞燕', group: 'line', form: 'line', featured: true, hint: '疏朗蓝紫花，勾勒轻盈轮廓' },
  { id: 'peony', name: '粉色牡丹', imageUrl: peonyImage, group: 'focal' },
  { id: 'daisy', name: '白雏菊', imageUrl: daisyImage, group: 'focal' },
  { id: 'ranunculus', name: '橘色洋牡丹', imageUrl: ranunculusImage, group: 'focal' },
  { id: 'sunflower', name: '向日葵', imageUrl: sunflowerImage, group: 'focal' },
  { id: 'hydrangea', name: '蓝绣球', imageUrl: hydrangeaImage, group: 'focal' },
  { id: 'rose', name: '红玫瑰', imageUrl: roseImage, group: 'focal' },
  { id: 'tulip', name: '郁金香', imageUrl: tulipImage, group: 'focal' },
  { id: 'lily', name: '百合', imageUrl: lilyImage, group: 'focal' },
  { id: 'anemone', name: '银莲花', imageUrl: anemoneImage, group: 'focal' },
  { id: 'dahlia', name: '大丽花', imageUrl: dahliaImage, group: 'focal' },
  { id: 'forgetMeNot', name: '勿忘我', imageUrl: forgetImage, group: 'filler', form: 'airy', stemRoot: [198, 546], joint: [-0.08, 6, '#858938'] },
  { id: 'snapdragon', name: '金鱼草', imageUrl: snapdragonImage, group: 'line', form: 'line', stemRoot: [210, 587], joint: [0.1, 10, '#868431'] }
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
  { id: 'dustyMiller', imageUrl: dustyMillerImage, name: '银叶菊', hint: '灰绿绒叶，搭配冷色与复古色' },
  { id: 'fountainGrass', imageUrl: fountainGrassImage, name: '喷泉草', hint: '弧形细叶与穗，增添空气感' },
  { id: 'solidago', imageUrl: solidagoImage, name: '黄莺', hint: '细碎金黄，搭配红玫瑰和向日葵' },
  { id: 'leatherleaf', imageUrl: leatherleafImage, name: '高山羊齿', hint: '深绿骨架，衬托花束轮廓' },
  { id: 'gardenia', imageUrl: gardeniaImage, name: '栀子叶', hint: '硬挺亮叶，勾勒清晰边缘' },
  { id: 'eucalyptus', name: '尤加利叶', imageUrl: eucalyptusImage },
  { id: 'fern', name: '蕨类', imageUrl: fernImage },
  { id: 'rosemary', name: '迷迭香', imageUrl: rosemaryImage },
  { id: 'none', name: '无配叶' }
]

export const MOOD_OPTIONS: MoodOption[] = [
  { id: 'blush', name: '浅粉', verse: '把春天，留在这束花里。', swatch: '#efadb3', top: '#fff8f2', bottom: '#f7e4df', glow: ['#f5c5c2', '#f8e3bf'], petal: '#e6a0a6', ink: '#713e40' },
  { id: 'cream', name: '奶油黄', verse: '今天的阳光，也分你一半。', swatch: '#ecbd61', top: '#fffbf0', bottom: '#f7eaca', glow: ['#f5d68d', '#f8dfc8'], petal: '#e8b275', ink: '#6b472c' },
  { id: 'lavender', name: '淡紫', verse: '晚风很轻，适合想你。', swatch: '#bfa9db', top: '#fbf8ff', bottom: '#eae4f3', glow: ['#d8c0df', '#f8dae1'], petal: '#bd8dbd', ink: '#51405f' },
  { id: 'mint', name: '薄荷绿', verse: '愿你有闲，听风吹过树梢。', swatch: '#95b99a', top: '#f8fcf6', bottom: '#dfeddf', glow: ['#b2d1ba', '#f3e7bf'], petal: '#dfae92', ink: '#294d41' },
  { id: 'coral', name: '珊瑚粉', verse: '你一笑，花就开了。', swatch: '#e6837c', top: '#fff5e9', bottom: '#f9d7cc', glow: ['#efa78f', '#ffdfb1'], petal: '#d9736c', ink: '#743c35' },
  { id: 'night', name: '静谧深蓝', verse: '晚安，做一个有花的梦。', swatch: '#2d405b', top: '#26374f', bottom: '#1a273d', glow: ['#53647e', '#695875'], petal: '#d2adc1', ink: '#faf1e6' }
]

export const MAX_FLOWERS = 12
export const MAX_CREATOR_FLOWERS = 3
export const MAX_DEDICATION_LENGTH = 40
export const MAX_BLESSING_LENGTH = 100
export const MAX_NAME_LENGTH = 20

export const flowerName = (id: FlowerId) => FLOWER_OPTIONS.find(item => item.id === id)?.name || '花朵'
export const moodById = (id: MoodId) => MOOD_OPTIONS.find(item => item.id === id) || MOOD_OPTIONS[0]
