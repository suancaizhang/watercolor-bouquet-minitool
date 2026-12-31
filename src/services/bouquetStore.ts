import {
  FLOWER_OPTIONS, GREEN_OPTIONS, MOOD_OPTIONS, VASE_OPTIONS,
  MAX_CREATOR_FLOWERS, MAX_DEDICATION_LENGTH, MAX_FLOWERS
} from '../config/bouquetAssets'
import { nextFreeSlot } from '../components/slotCalculator'
import type { AddFlowerInput, Bouquet, CreateBouquetInput, FlowerEntry } from '../types/bouquet'
import { checkTextSafety, getContainerStorage, isMiniToolRuntime, setContainerStorage, StorageFormatError } from './xhsPlatform'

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
const HISTORY_LIMIT = 20
const validId = (id: unknown): id is string => typeof id === 'string' && /^[a-z0-9]{6,32}$/i.test(id)
const validFlower = (id: unknown) => FLOWER_OPTIONS.some(option => option.id === id)

// One ordered queue for the current page. Readers can't observe a half-written
// index and two overlapping contributions cannot pick the same free slot.
let pending = Promise.resolve()
const reads = new Map<string, Promise<unknown>>()
function ordered<T>(operation: () => Promise<T>, readKey?: string) {
  if (!readKey) reads.clear()
  else if (reads.has(readKey)) return reads.get(readKey) as Promise<T>
  const result = pending.then(operation)
  const done = () => {
    if (readKey && reads.get(readKey) === result) reads.delete(readKey)
  }
  pending = result.then(done, done)
  if (readKey) reads.set(readKey, result)
  return result
}

async function rest<T>(path: string, method: 'GET' | 'POST', data?: unknown): Promise<T> {
  if (isMiniToolRuntime()) throw new Error('小红书小工具页面不能直接联网，请使用 local 数据源')
  if (!STORE_CONFIG.restBaseUrl || !restTransport) throw new Error('请先配置 restBaseUrl 并注册 REST transport')
  return restTransport<T>(`${STORE_CONFIG.restBaseUrl}${path}`, method, data)
}

// Entries added in the same clock tick as creation still need a distinct
// timestamp so the wishes panel can tell contributions from original flowers.
let lastChange = 0
function changeTime(previous = 0) {
  lastChange = Math.max(Date.now(), lastChange + 1, previous + 1)
  return lastChange
}

function createId(time: number) {
  return `${time.toString(36)}${Math.random().toString(36).slice(2, 8)}`
}

async function assertSafe(text: string, scene: 'nickname' | 'blessing') {
  const result = await checkTextSafety(text, scene)
  if (!result.safe) throw new Error(result.reason || '内容未通过检测')
}

async function readIndex() {
  const value = await getContainerStorage<unknown[]>(INDEX_KEY, Array.isArray)
  if (value === null) return []
  const ids = Array.from(new Set(value.filter(validId)))
  if (value.length && !ids.length) throw new StorageFormatError()
  return ids.slice(0, HISTORY_LIMIT)
}

function knownDesign(card: Pick<Bouquet, 'vaseId' | 'greenId' | 'moodId'>) {
  return (card.vaseId === 'none' || VASE_OPTIONS.some(option => option.id === card.vaseId)) &&
    GREEN_OPTIONS.some(option => option.id === card.greenId) &&
    MOOD_OPTIONS.some(option => option.id === card.moodId)
}

const validTime = (time: number) => Number.isSafeInteger(time) && time >= 0 && Number.isFinite(new Date(time).getTime())
function validEntry(item: FlowerEntry) {
  return !!item && typeof item.id === 'string' && !!item.id && validFlower(item.flowerId) &&
    Number.isInteger(item.slotIndex) && item.slotIndex >= 0 && item.slotIndex < MAX_FLOWERS &&
    typeof item.contributorName === 'string' && typeof item.blessing === 'string' && validTime(item.createdAt)
}

/** Both v1 formats use the same keys and slots. Early v1 cards have no dedication. */
function readCard(id: string) {
  return getContainerStorage<Bouquet>(keyFor(id), value => {
    const card = value as Bouquet
    return card?.id === id && card.version === 1 && knownDesign(card) &&
      typeof card.creatorName === 'string' && (card.dedication === undefined || typeof card.dedication === 'string') &&
      validTime(card.createdAt) && validTime(card.updatedAt) &&
      Array.isArray(card.flowers) && card.flowers.length > 0 && card.flowers.length <= MAX_FLOWERS &&
      card.flowers.every(validEntry) &&
      new Set(card.flowers.map(item => item.slotIndex)).size === card.flowers.length &&
      new Set(card.flowers.map(item => item.id)).size === card.flowers.length
  })
}

class UnconfirmedWrite extends Error {
  constructor() { super('未能确认保存结果，请先到「我的花束」查看') }
}

// A rejected bridge call can still have committed. Read back just this key
// before retrying or compensating, so a retry won't add the same flower twice.
async function writeConfirmed(key: string, value: Bouquet | string[]) {
  try { await setContainerStorage(key, value) }
  catch (error) {
    let stored: unknown
    try { stored = await getContainerStorage(key) }
    catch { throw new UnconfirmedWrite() }
    if (JSON.stringify(stored) !== JSON.stringify(value)) throw error
  }
}

async function saveCard(card: Bouquet, previous: string[]) {
  const next = [card.id, ...previous.filter(id => id !== card.id)].slice(0, HISTORY_LIMIT)
  const reordered = previous[0] !== card.id
  // Reserve the slot first. Index failure must never create an orphan card.
  if (reordered) await writeConfirmed(INDEX_KEY, next)
  try {
    await writeConfirmed(keyFor(card.id), card)
  } catch (error) {
    if (reordered && !(error instanceof UnconfirmedWrite)) {
      // Restore only our own reservation, leaving later changes intact.
      try {
        const current = await readIndex()
        if (JSON.stringify(current) === JSON.stringify(next)) await writeConfirmed(INDEX_KEY, previous)
      } catch { throw new UnconfirmedWrite() }
    }
    throw error
  }
  return card
}

export async function createBouquet(input: CreateBouquetInput): Promise<Bouquet> {
  const creatorName = input.creatorName.trim()
  const dedication = input.dedication?.trim()
  if (!input.flowerIds.length || input.flowerIds.length > MAX_CREATOR_FLOWERS) throw new Error('请选择 1 到 3 枝花材')
  if (!knownDesign(input) || !input.flowerIds.every(validFlower)) throw new Error('请重新选择花材、花器或底色')
  await assertSafe(creatorName, 'nickname')
  if (dedication) {
    if (Array.from(dedication).length > MAX_DEDICATION_LENGTH) throw new Error(`花笺最多写 ${MAX_DEDICATION_LENGTH} 个字`)
    await assertSafe(dedication, 'blessing')
  }
  if (STORE_CONFIG.dataSource === 'rest') return rest<Bouquet>('/bouquets', 'POST', { ...input, creatorName, dedication })
  return ordered(async () => {
    const ids = await readIndex()
    const now = changeTime()
    const id = createId(now)
    if (ids.includes(id)) throw new Error('花束编号重复，请重试')
    return saveCard({
      id, version: 1, creatorName, dedication,
      vaseId: input.vaseId, greenId: input.greenId, moodId: input.moodId,
      flowers: input.flowerIds.map((flowerId, slotIndex) => ({
        id: createId(now) + slotIndex, flowerId, slotIndex, contributorName: creatorName, blessing: '', createdAt: now
      })),
      createdAt: now, updatedAt: now
    }, ids)
  })
}

export async function getBouquetById(id: string): Promise<Bouquet | null> {
  if (!validId(id)) return null
  if (STORE_CONFIG.dataSource === 'rest') return rest<Bouquet>(`/bouquets/${encodeURIComponent(id)}`, 'GET')
  return ordered(() => readCard(id), keyFor(id))
}

export async function getLatestBouquet(): Promise<Bouquet | null> {
  return (await recentBouquets())[0] || null
}

async function readHistory() {
  const ids = await readIndex()
  const found: Bouquet[] = []
  let damaged = false
  // Limit pressure on the bridge. Missing keys and damaged individual cards
  // don't hide other work. Native read failures are surfaced to the caller.
  for (let i = 0; i < ids.length; i += 4) {
    const group = await Promise.all(ids.slice(i, i + 4).map(async id => {
      try { return await readCard(id) }
      catch (error) {
        if (!(error instanceof StorageFormatError)) throw error
        damaged = true
        return null
      }
    }))
    group.forEach(card => { if (card) found.push(card) })
  }
  if (!found.length && damaged) throw new StorageFormatError()
  found.sort((a, b) => b.updatedAt - a.updatedAt || ids.indexOf(a.id) - ids.indexOf(b.id))
  return { found, damaged }
}

export async function recentBouquets(onPartialRead?: (message: string) => void): Promise<Bouquet[]> {
  if (STORE_CONFIG.dataSource !== 'local') return []
  const { found, damaged } = await ordered(readHistory, INDEX_KEY)
  if (damaged) onPartialRead?.('部分花束无法读取，原记录已保留')
  return found
}

export async function addFlowerToBouquet(id: string, input: AddFlowerInput): Promise<Bouquet> {
  const contributorName = input.contributorName.trim()
  const blessing = input.blessing.trim()
  if (!validId(id)) throw new Error('没有找到这束花')
  if (!validFlower(input.flowerId)) throw new Error('请重新选择花材')
  await assertSafe(contributorName, 'nickname')
  await assertSafe(blessing, 'blessing')
  if (STORE_CONFIG.dataSource === 'rest') return rest<Bouquet>(`/bouquets/${encodeURIComponent(id)}/flowers`, 'POST', { ...input, contributorName, blessing })
  return ordered(async () => {
    const bouquet = await readCard(id)
    if (!bouquet) throw new Error('没有找到这束花')
    const slotIndex = nextFreeSlot(bouquet.flowers)
    if (slotIndex < 0) throw new Error('这束花已经满 12 枝啦')
    const ids = await readIndex()
    const now = changeTime(Math.max(bouquet.createdAt, bouquet.updatedAt))
    return saveCard({
      ...bouquet,
      flowers: [...bouquet.flowers, { id: createId(now) + slotIndex, flowerId: input.flowerId, slotIndex, contributorName, blessing, createdAt: now }],
      updatedAt: now
    }, ids)
  })
}
