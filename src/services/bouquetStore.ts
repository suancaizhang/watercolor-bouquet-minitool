import Taro from '@tarojs/taro'
import { MAX_CREATOR_FLOWERS, MAX_FLOWERS } from '../config/bouquetAssets'
import { nextFreeSlot } from '../components/slotCalculator'
import type { AddFlowerInput, Bouquet, CreateBouquetInput } from '../types/bouquet'
import { checkTextSafety, getContainerStorage, isMiniToolRuntime, setContainerStorage } from './xhsPlatform'

export type DataSource = 'local' | 'rest'
export type RestTransport = <T>(path: string, method: 'GET' | 'POST', data?: unknown) => Promise<T>

/**
 * Mini Tool pages cannot call fetch/XMLHttpRequest. Keep "local" for the Mini
 * Tool package; switch to "rest" only after registering a transport for a
 * runtime that allows network access.
 */
export const STORE_CONFIG: { dataSource: DataSource; restBaseUrl: string } = {
  dataSource: 'local',
  restBaseUrl: ''
}

let restTransport: RestTransport | undefined

export function registerRestTransport(transport: RestTransport) {
  restTransport = transport
}

const keyFor = (id: string) => `watercolor-bouquet:${id}`
const INDEX_KEY = 'watercolor-bouquet:index'
const DEV_BROWSER_STORAGE = process.env.NODE_ENV !== 'production'

async function writeLocal(key: string, value: unknown) {
  if (isMiniToolRuntime() || !DEV_BROWSER_STORAGE) return setContainerStorage(key, value)
  Taro.setStorageSync(key, value)
}

async function readLocal<T>(key: string): Promise<T | null> {
  if (isMiniToolRuntime() || !DEV_BROWSER_STORAGE) return getContainerStorage<T>(key)
  const value = Taro.getStorageSync(key)
  return value ? value as T : null
}

async function rest<T>(path: string, method: 'GET' | 'POST', data?: unknown): Promise<T> {
  if (isMiniToolRuntime()) throw new Error('小红书小工具页面不能直接联网，请使用 local 数据源')
  if (!STORE_CONFIG.restBaseUrl || !restTransport) throw new Error('请先配置 restBaseUrl 并注册 REST transport')
  return restTransport<T>(`${STORE_CONFIG.restBaseUrl}${path}`, method, data)
}

function createId() {
  return `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`
}

async function assertSafe(text: string, scene: 'nickname' | 'blessing') {
  const result = await checkTextSafety(text, scene)
  if (!result.safe) throw new Error(result.reason || '内容未通过检测')
}

async function rememberId(id: string) {
  const ids = (await readLocal<string[]>(INDEX_KEY)) || []
  await writeLocal(INDEX_KEY, [id, ...ids.filter(item => item !== id)].slice(0, 20))
}

export async function createBouquet(input: CreateBouquetInput): Promise<Bouquet> {
  const creatorName = input.creatorName.trim()
  if (!input.flowerIds.length || input.flowerIds.length > MAX_CREATOR_FLOWERS) throw new Error('请选择 1 到 3 朵花')
  await assertSafe(creatorName, 'nickname')
  if (STORE_CONFIG.dataSource === 'rest') return rest<Bouquet>('/bouquets', 'POST', { ...input, creatorName })
  const now = Date.now()
  const bouquet: Bouquet = {
    id: createId(),
    version: 1,
    creatorName,
    vaseId: input.vaseId,
    greenId: input.greenId,
    moodId: input.moodId,
    flowers: input.flowerIds.map((flowerId, slotIndex) => ({ id: createId(), flowerId, slotIndex, contributorName: creatorName, blessing: '', createdAt: now })),
    createdAt: now,
    updatedAt: now
  }
  await writeLocal(keyFor(bouquet.id), bouquet)
  await rememberId(bouquet.id)
  return bouquet
}

export async function getBouquetById(id: string): Promise<Bouquet | null> {
  if (!/^[a-z0-9]{6,32}$/i.test(id)) return null
  if (STORE_CONFIG.dataSource === 'rest') return rest<Bouquet>(`/bouquets/${encodeURIComponent(id)}`, 'GET')
  return readLocal<Bouquet>(keyFor(id))
}

export async function getLatestBouquet(): Promise<Bouquet | null> {
  if (STORE_CONFIG.dataSource === 'rest') return null
  const ids = (await readLocal<string[]>(INDEX_KEY)) || []
  return ids[0] ? getBouquetById(ids[0]) : null
}

export async function addFlowerToBouquet(id: string, input: AddFlowerInput): Promise<Bouquet> {
  const contributorName = input.contributorName.trim()
  const blessing = input.blessing.trim()
  await assertSafe(contributorName, 'nickname')
  await assertSafe(blessing, 'blessing')
  if (STORE_CONFIG.dataSource === 'rest') return rest<Bouquet>(`/bouquets/${encodeURIComponent(id)}/flowers`, 'POST', { ...input, contributorName, blessing })
  const bouquet = await getBouquetById(id)
  if (!bouquet) throw new Error('没有找到这束花')
  if (bouquet.flowers.length >= MAX_FLOWERS) throw new Error('这束花已经满 12 朵啦')
  const slotIndex = nextFreeSlot(bouquet.flowers)
  if (slotIndex < 0) throw new Error('这束花已经满 12 朵啦')
  const now = Date.now()
  const next: Bouquet = {
    ...bouquet,
    flowers: [...bouquet.flowers, { id: createId(), flowerId: input.flowerId, slotIndex, contributorName, blessing, createdAt: now }],
    updatedAt: now
  }
  await writeLocal(keyFor(id), next)
  return next
}
