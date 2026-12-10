export type FlowerId = 'peony' | 'daisy' | 'ranunculus' | 'sunflower' | 'hydrangea' | 'rose' | 'tulip' | 'lily'
export type VaseId = 'pinkRound' | 'celadon' | 'glassJar' | 'blueBowl'
export type GreenId = 'eucalyptus' | 'fern' | 'rosemary' | 'none'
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
  vaseId: VaseId
  greenId: GreenId
  moodId: MoodId
  flowers: FlowerEntry[]
  createdAt: number
  updatedAt: number
}

export interface CreateBouquetInput {
  creatorName: string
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
