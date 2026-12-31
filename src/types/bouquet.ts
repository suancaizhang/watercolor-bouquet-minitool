export type FlowerId = 'peony' | 'daisy' | 'ranunculus' | 'sunflower' | 'hydrangea' | 'rose' | 'tulip' | 'lily'
  | 'carnationPink' | 'carnationRed' | 'carnationChampagne'
  | 'lisianthusWhite' | 'lisianthusChampagne' | 'lisianthusPink'
  | 'chamomile' | 'gypsophila' | 'sprayRoseCandy' | 'sprayRoseOrange'
  | 'roseChampagne' | 'rosePink' | 'stock' | 'delphinium'
  | 'anemone' | 'dahlia' | 'forgetMeNot' | 'snapdragon'
export type VaseId = 'none' | 'pinkRound' | 'celadon' | 'glassJar' | 'blueBowl' | 'glassCylinder' | 'glassWaist' | 'glassFlared' | 'tallSlender'
export type GreenId = 'eucalyptus' | 'fern' | 'rosemary' | 'dustyMiller' | 'fountainGrass' | 'solidago' | 'leatherleaf' | 'gardenia' | 'none'
export type MoodId = 'blush' | 'cream' | 'lavender' | 'mint' | 'coral' | 'night'
export type StudioTab = 'cake' | 'pets' | 'flowers'
export type PageMode = 'creator' | 'contributor' | 'view'

export interface FlowerEntry {
  id: string
  flowerId: FlowerId
  slotIndex: number
  contributorName: string
  blessing: string
  createdAt: number
}

export interface Bouquet {
  id: string
  version: 1
  creatorName: string
  dedication?: string
  vaseId: VaseId
  greenId: GreenId
  moodId: MoodId
  flowers: FlowerEntry[]
  createdAt: number
  updatedAt: number
}

export interface CreateBouquetInput {
  creatorName: string
  dedication?: string
  flowerIds: FlowerId[]
  vaseId: VaseId
  greenId: GreenId
  moodId: MoodId
}

export interface AddFlowerInput {
  flowerId: FlowerId
  contributorName: string
  blessing: string
}

export interface FlowerSlot {
  x: number
  y: number
  rotate: number
  scale: number
  stemLength: number
}
