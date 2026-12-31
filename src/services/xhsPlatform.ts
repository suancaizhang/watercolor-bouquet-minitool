import type { Bouquet } from '../types/bouquet'
import { flowerName, MAX_BLESSING_LENGTH, MAX_NAME_LENGTH } from '../config/bouquetAssets'

type XhsResult = { errMsg?: string; errCode?: number; [key: string]: unknown }
type XhsMethod = (options?: Record<string, unknown>) => Promise<XhsResult>

interface XhsMiniTool {
  getWindowInfo?: XhsMethod
  getLaunchOptions?: XhsMethod
  setStorage?: XhsMethod
  getStorage?: XhsMethod
  postNote?: XhsMethod
  share?: XhsMethod
  writeTempFile?: XhsMethod
  saveImageToPhotosAlbum?: XhsMethod
  saveMediaToPhotosAlbum?: XhsMethod
}

interface XhsLaunchOptions {
  query?: Record<string, unknown>
  miniToolEnv?: { buildVersion?: string | number }
  [key: string]: unknown
}

declare global {
  interface Window {
    xhs?: { miniTool?: XhsMiniTool; launchOptions?: XhsLaunchOptions }
  }
}

export const PLATFORM_VERSIONS = { storage: 9460, share: 9530, saveImage: 9420, saveMedia: 9560 } as const

// Only queries and temporary paths can use their own validated payload in the
// absence of an envelope. User actions and storage writes require an explicit OK.
function succeeded(result: XhsResult, name: keyof XhsMiniTool, allowPayloadOnly = false) {
  return !!result && (result.errCode === undefined || result.errCode === 0)
    && (result.errMsg === `${name}:ok` || (allowPayloadOnly && result.errMsg === undefined))
}

function errorMessage(error: unknown) {
  if (typeof error === 'string') return error
  const result = error as XhsResult
  return result?.errMsg || (typeof result?.message === 'string' ? result.message : '')
}

export class PlatformError extends Error {
  code?: number

  constructor(message: string, code?: number) {
    super(message)
    this.code = code
  }
}

export class StorageFormatError extends PlatformError {
  constructor() { super('花束数据格式不正确，原记录已保留') }
}

function miniTool() {
  return typeof window === 'undefined' ? undefined : window.xhs?.miniTool
}

function method(name: keyof XhsMiniTool) {
  const target = miniTool()
  const fn = target?.[name]
  return typeof fn === 'function' ? fn.bind(target) as XhsMethod : undefined
}

export function isMiniToolRuntime() {
  return typeof window !== 'undefined' && !!window.xhs
}

function clientVersion(options?: XhsLaunchOptions) {
  const build = options?.miniToolEnv?.buildVersion
  if ((typeof build !== 'string' && typeof build !== 'number') || !/^[1-9]\d{6,}$/.test(String(build))) return 0
  return Number.isSafeInteger(Number(build)) ? Math.floor(Number(build) / 1000) : 0
}

// A gallery load may read 21 keys. Share a successful launch snapshot for this
// SDK only. An unavailable version must remain retryable on the next action.
const launches = new WeakMap<XhsMiniTool, Promise<XhsLaunchOptions | undefined>>()
export async function getLaunchOptions(): Promise<XhsLaunchOptions | undefined> {
  const sync = typeof window === 'undefined' ? undefined : window.xhs?.launchOptions
  const target = miniTool()
  if (clientVersion(sync) || !target || typeof target.getLaunchOptions !== 'function') return sync
  let loading = launches.get(target)
  if (!loading) {
    const getter = target.getLaunchOptions.bind(target)
    loading = Promise.resolve().then(() => getter()).then(result => {
      if (succeeded(result, 'getLaunchOptions', true)) return result as XhsLaunchOptions
    }).catch(() => undefined)
    launches.set(target, loading)
  }
  const launch = await loading
  if (!clientVersion(launch) && launches.get(target) === loading) launches.delete(target)
  if (!launch) return sync
  return { ...sync, ...launch, query: { ...sync?.query, ...launch.query } }
}

export async function getClientVersion() {
  return clientVersion(await getLaunchOptions())
}

/** Native rectangles use container coordinates, in logical pixels. */
export async function getLayoutInsets() {
  const getter = method('getWindowInfo')
  if (!getter || await getClientVersion() < 9490) return undefined
  try {
    const info = await getter()
    if (!succeeded(info, 'getWindowInfo', true)) return undefined
    const height = info.windowHeight
    const safe = info.safeArea as { top: number; bottom: number } | undefined
    if (typeof height !== 'number' || !Number.isFinite(height) || height <= 0 ||
        !safe || !Number.isFinite(safe.top) || !Number.isFinite(safe.bottom) ||
        safe.top < 0 || safe.top >= safe.bottom || safe.bottom > height) return undefined

    type Rect = { width: number; height: number; bottom: number } | null | undefined
    const buttons = (info.menuButtons || {}) as Record<string, Rect>
    const bottom = (rect: Rect) => rect && Number.isFinite(rect.width) && rect.width > 0 &&
      Number.isFinite(rect.height) && rect.height > 0 && Number.isFinite(rect.bottom) &&
      rect.bottom >= rect.height && rect.bottom < safe.bottom ? rect.bottom : 0
    const controls = bottom(buttons.capsule) || Math.max(bottom(buttons.back), bottom(buttons.me), bottom(buttons.share))
    return { top: Math.max(safe.top, controls), bottom: height - safe.bottom }
  } catch { return undefined }
}

async function requireStorage(name: 'setStorage' | 'getStorage', key: string) {
  if (typeof key !== 'string' || !key.trim()) throw new PlatformError('花束存储键无效')
  const fn = method(name)
  if (!fn || (await getClientVersion()) < PLATFORM_VERSIONS.storage) {
    throw new PlatformError('当前客户端暂不支持保存花束，请升级小红书后重试')
  }
  return fn
}

export async function setContainerStorage(key: string, value: unknown) {
  const setter = await requireStorage('setStorage', key)
  let data: string
  try { data = JSON.stringify(value) } catch { throw new StorageFormatError() }
  if (typeof data !== 'string') throw new StorageFormatError()
  try {
    const result = await setter({ key, data })
    if (!succeeded(result, 'setStorage')) throw result
  } catch (error) {
    throw new PlatformError('花束保存失败，请稍后重试', (error as XhsResult)?.errCode)
  }
}

export async function getContainerStorage<T>(key: string, accepts?: (value: unknown) => boolean): Promise<T | null> {
  const getter = await requireStorage('getStorage', key)
  let data: unknown
  try {
    const result = await getter({ key })
    if (!succeeded(result, 'getStorage', true) || result.data === undefined) throw result
    data = result.data
  } catch (error) {
    throw new PlatformError('花束读取失败，请稍后重试', (error as XhsResult)?.errCode)
  }
  // iOS uses an empty string for a missing key. Nothing else implies absence.
  if (data === null || data === '') return null
  if (typeof data !== 'string') throw new StorageFormatError()
  let decoded: unknown
  try { decoded = JSON.parse(data) } catch { throw new StorageFormatError() }
  // A key containing JSON "null" is present. Validate it before the caller
  // can mistake it for a missing key and overwrite its previous state.
  if (accepts && !accepts(decoded)) throw new StorageFormatError()
  return decoded as T
}

export async function readQueryValue(name: string, routerParams?: Record<string, string | undefined>) {
  const fromRouter = routerParams?.[name]
  if (fromRouter) return fromRouter
  if (typeof window !== 'undefined' && window.location) {
    const search = new URLSearchParams(window.location.search).get(name)
    if (search) return search
    const hash = window.location.hash || ''
    if (hash.includes('?')) {
      const fromHash = new URLSearchParams(hash.slice(hash.indexOf('?') + 1)).get(name)
      if (fromHash) return fromHash
    }
  }
  const launchValue = (await getLaunchOptions())?.query?.[name]
  return typeof launchValue === 'string' ? launchValue : ''
}

export type TextScene = 'nickname' | 'blessing'
export type SafetyResult = { safe: boolean; reason?: string }
export type ContentSafetyHook = (text: string, scene: TextScene) => Promise<SafetyResult>

let contentSafetyHook: ContentSafetyHook | undefined

/** Register a server-side text moderation adapter once one is available. */
export function registerContentSafetyHook(hook: ContentSafetyHook) {
  contentSafetyHook = hook
}

export async function checkTextSafety(text: string, scene: TextScene): Promise<SafetyResult> {
  const value = text.trim()
  const limit = scene === 'nickname' ? MAX_NAME_LENGTH : MAX_BLESSING_LENGTH
  if (!value && scene === 'nickname') return { safe: false, reason: '请填写名字' }
  if (Array.from(value).length > limit) return { safe: false, reason: scene === 'nickname' ? `名字最多 ${limit} 个字` : `祝福最多 ${limit} 个字` }
  if (/[<>]/.test(value)) return { safe: false, reason: '请不要输入尖括号' }
  return contentSafetyHook ? contentSafetyHook(value, scene) : { safe: true }
}

function shareError(error: unknown) {
  const code = (error as XhsResult)?.errCode
  if (/cancel|取消/i.test(errorMessage(error))) return new PlatformError('已取消分享', code)
  if (code === 15503) return new PlatformError('分享次数受限，请稍后再试', code)
  if (code === 15502) return new PlatformError('请在全屏小工具中分享，模拟器暂不支持', code)
  if (code === 15501) return new PlatformError('分享图片校验失败', code)
  return new PlatformError('暂时无法发起分享', code)
}

function assertPoster(data: string) {
  if (typeof data !== 'string' || !/^data:image\/[a-z0-9.+-]+;base64,[a-z0-9+/]+={0,2}$/i.test(data)) {
    throw new PlatformError('海报图片格式不正确，请重新生成')
  }
}

const isTempPath = (path: unknown): path is string => typeof path === 'string' && /^xhsfile:\/\/\S+$/.test(path)

async function posterPath(data: string) {
  const write = method('writeTempFile')
  if (write) {
    try {
      const result = await write({ data })
      if (succeeded(result, 'writeTempFile', true) && isTempPath(result.filePath)) return result.filePath
    } catch { /* The original local Data URI is also a valid poster source. */ }
  }
  return data
}

async function shareResource(options: Record<string, unknown>) {
  const share = method('share')
  if (!share || (await getClientVersion()) < PLATFORM_VERSIONS.share) {
    throw new PlatformError('请在小红书 9.53 或更高版本中分享')
  }
  try {
    const result = await share(options)
    // This confirms opening the share flow only. It cannot confirm delivery.
    if (!succeeded(result, 'share')) throw result
  } catch (error) { throw shareError(error) }
}

/** Mini Tool share({ type: "card" }) takes no title, cover, or path. */
export async function shareBouquetCard() {
  await shareResource({ type: 'card' })
}

export async function shareBouquetImage(imageResource: string) {
  if (!isTempPath(imageResource)) assertPoster(imageResource)
  await shareResource({ type: 'image', image_resource: imageResource })
}

export async function saveImageToAlbum(dataUrl: string) {
  assertPoster(dataUrl)
  const version = await getClientVersion()
  const saveMedia = version >= PLATFORM_VERSIONS.saveMedia ? method('saveMediaToPhotosAlbum') : undefined
  const save = version >= PLATFORM_VERSIONS.saveImage ? method('saveImageToPhotosAlbum') : undefined
  if (!saveMedia && !save) throw new PlatformError('请在支持相册保存的小红书 App 中保存海报')
  const filePath = await posterPath(dataUrl)
  try {
    if (saveMedia) {
      const result = await saveMedia({ items: [{ type: 'image', filePath }] })
      if (!succeeded(result, 'saveMediaToPhotosAlbum')) throw result
      const items = result.results as (XhsResult & { index?: number })[] | undefined
      // A resolved batch can still contain only failed items. Never report it as saved.
      if (!Array.isArray(items) || items.length !== 1 || items[0]?.index !== 0) throw new PlatformError('保存结果缺失')
      if (items[0].errCode !== 0) throw items[0]
    } else if (save) {
      const result = await save({ filePath })
      if (!succeeded(result, 'saveImageToPhotosAlbum')) throw result
    }
  } catch (error) {
    const message = errorMessage(error)
    const code = (error as XhsResult)?.errCode
    if (/cancel|取消/i.test(message)) throw new PlatformError('已取消保存', code)
    throw new PlatformError(code === 20001 || /auth|deny|permission|权限/i.test(message) ? '需要允许相册权限才能保存海报' : '保存失败，请稍后重试', code)
  }
}

export function buildShareTitle(bouquet: Bouquet) {
  return `${bouquet.creatorName}的一束心意`
}

export function buildPosterCaption(bouquet: Bouquet) {
  const kinds = Array.from(new Set(bouquet.flowers.map(item => flowerName(item.flowerId)))).join('、')
  return `${bouquet.flowers.length} 枝花材 · ${kinds}`
}

/** Opens the native editor; never treats its result as moderation approval. */
export async function postBouquetNote(bouquet: Bouquet, dataUrl: string) {
  const postNote = method('postNote')
  if (!postNote) throw new PlatformError('当前环境不支持发笔记，请在小红书 App 中打开')
  assertPoster(dataUrl)
  const url = await posterPath(dataUrl)
  const title = Array.from(buildShareTitle(bouquet)).slice(0, 20).join('')
  const page = await getClientVersion() >= 9430 ? { pageType: 'photo_publish' } : {}
  const content = Array.from(`把日常的小小心意，装进一束花里。\n${buildPosterCaption(bouquet)}\n\n#水彩花束 #今日份浪漫`).slice(0, 1000).join('')
  try {
    const result = await postNote({ title, content, ...page, mediaInfo: { image_resources: [{ url }] } })
    if (!succeeded(result, 'postNote')) throw result
  } catch (error) {
    const result = error as XhsResult
    if (/cancel|取消/i.test(errorMessage(error))) throw new PlatformError('已取消发笔记，花束仍保留在这里', result?.errCode)
    throw new PlatformError('暂时无法打开笔记发布页，请稍后重试', result?.errCode)
  }
}
