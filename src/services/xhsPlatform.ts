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

/** Native rectangles use container coordinates, in logical pixels. */
export async function getLayoutInsets() {
  const getter = method('getWindowInfo')
  if (!getter || await getClientVersion() < 9490) return undefined
  try {
    const info = await getter()
    const safe = info.safeArea as { top?: number; bottom?: number } | undefined
    type Rect = { width?: number; height?: number; bottom?: number } | null | undefined
    const buttons = (info.menuButtons || {}) as Record<string, Rect>
    const visible = (rect: Rect) => !!rect && Number(rect.width) > 0 && Number(rect.height) > 0
    const rects = visible(buttons.capsule) ? [buttons.capsule] : [buttons.back, buttons.me, buttons.share].filter(visible)
    const bottoms = rects.map(rect => Number(rect?.bottom) || 0)
    return {
      top: Math.max(0, Number(safe?.top) || 0, ...bottoms),
      bottom: Math.max(0, (Number(info.windowHeight) || 0) - (Number(safe?.bottom) || Number(info.windowHeight) || 0))
    }
  } catch { return undefined }
}

export class PlatformError extends Error {
  code?: number

  constructor(message: string, code?: number) {
    super(message)
    this.code = code
  }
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

export async function getLaunchOptions(): Promise<XhsLaunchOptions | undefined> {
  const sync = typeof window === 'undefined' ? undefined : window.xhs?.launchOptions
  if (sync?.miniToolEnv?.buildVersion) return sync
  const getter = method('getLaunchOptions')
  if (!getter) return sync
  try {
    return await getter() as XhsLaunchOptions
  } catch {
    return sync
  }
}

export async function getClientVersion() {
  return Math.floor((Number((await getLaunchOptions())?.miniToolEnv?.buildVersion) || 0) / 1000)
}

async function requireStorage(name: 'setStorage' | 'getStorage') {
  const fn = method(name)
  if (!fn || (await getClientVersion()) < PLATFORM_VERSIONS.storage) {
    throw new PlatformError('当前客户端暂不支持保存花束，请升级小红书后重试')
  }
  return fn
}

export async function setContainerStorage(key: string, value: unknown) {
  const setter = await requireStorage('setStorage')
  const result = await setter({ key, data: JSON.stringify(value) })
  if (result?.errMsg !== 'setStorage:ok') throw new PlatformError('花束保存失败，请稍后重试', result?.errCode)
}

export async function getContainerStorage<T>(key: string): Promise<T | null> {
  const getter = await requireStorage('getStorage')
  const data = (await getter({ key }))?.data
  if (data === null || data === undefined || data === '') return null
  if (typeof data !== 'string') throw new PlatformError('花束数据格式不正确')
  return JSON.parse(data) as T
}

export async function readQueryValue(name: string, routerParams?: Record<string, string | undefined>) {
  const fromRouter = routerParams?.[name]
  if (fromRouter) return fromRouter
  if (typeof window !== 'undefined') {
    const search = new URLSearchParams(window.location.search).get(name)
    if (search) return search
    const hash = window.location.hash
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
  if (code === 15503) return new PlatformError('今天的分享次数已用完', code)
  if (code === 15502) return new PlatformError('请在全屏小工具中分享，模拟器暂不支持', code)
  if (code === 15501) return new PlatformError('分享图片校验失败', code)
  return new PlatformError('暂时无法发起分享', code)
}

async function requireShare() {
  const share = method('share')
  if (!share || (await getClientVersion()) < PLATFORM_VERSIONS.share) {
    throw new PlatformError('请在小红书 9.53 或更高版本中分享')
  }
  return share
}

/** Mini Tool share({ type: "card" }) takes no title, cover, or path. */
export async function shareBouquetCard() {
  const share = await requireShare()
  try {
    await share({ type: 'card' })
  } catch (error) {
    throw shareError(error)
  }
}

export async function shareBouquetImage(imageResource: string) {
  const share = await requireShare()
  try {
    await share({ type: 'image', image_resource: imageResource })
  } catch (error) {
    throw shareError(error)
  }
}

export async function saveImageToAlbum(dataUrl: string) {
  if (!/^data:image\/[a-z0-9.+-]+;base64,\S+$/i.test(dataUrl)) throw new PlatformError('海报图片格式不正确，请重新生成')
  const version = await getClientVersion()
  const saveMedia = version >= PLATFORM_VERSIONS.saveMedia ? method('saveMediaToPhotosAlbum') : undefined
  const save = version >= PLATFORM_VERSIONS.saveImage ? method('saveImageToPhotosAlbum') : undefined
  if (!saveMedia && !save) throw new PlatformError('请在支持相册保存的小红书 App 中保存海报')
  let filePath = dataUrl
  const writeTempFile = method('writeTempFile')
  if (writeTempFile) {
    try {
      const temp = await writeTempFile({ data: dataUrl })
      if (typeof temp?.filePath === 'string' && /^xhsfile:\/\/\S+$/.test(temp.filePath)) filePath = temp.filePath
    } catch {
      filePath = dataUrl
    }
  }
  try {
    if (saveMedia) {
      const result = await saveMedia({ items: [{ type: 'image', filePath }] })
      const items = result?.results as (XhsResult & { index?: number })[] | undefined
      const item = Array.isArray(items) ? items.find(entry => entry.index === 0) : undefined
      // A resolved batch can still contain only failed items. Never report it as saved.
      if (result?.errMsg !== 'saveMediaToPhotosAlbum:ok' || !item || item.errCode !== 0) {
        throw item || result || { errMsg: 'Missing save result' }
      }
    } else if (save) {
      const result = await save({ filePath })
      if (result?.errMsg !== 'saveImageToPhotosAlbum:ok') throw result || { errMsg: 'Missing save result' }
    }
  } catch (error) {
    const message = (error as XhsResult)?.errMsg || ''
    const code = (error as XhsResult)?.errCode
    throw new PlatformError(code === 20001 || /auth|deny|permission|权限/i.test(message) ? '需要允许相册权限才能保存海报' : '保存失败，请稍后重试', code)
  }
}

export function buildShareTitle(bouquet: Bouquet) {
  return `${bouquet.creatorName} 的一束心意`
}

export function buildPosterCaption(bouquet: Bouquet) {
  const kinds = Array.from(new Set(bouquet.flowers.map(item => flowerName(item.flowerId)))).join('、')
  return `${bouquet.flowers.length} 枝花材 · ${kinds}`
}

/** Opens the native editor; never treats its result as moderation approval. */
export async function postBouquetNote(bouquet: Bouquet, dataUrl: string) {
  const postNote = method('postNote')
  if (!postNote) throw new PlatformError('当前环境不支持发笔记，请在小红书 App 中打开')
  if (!/^data:image\/[a-z0-9.+-]+;base64,\S+$/i.test(dataUrl)) throw new PlatformError('海报图片格式不正确，请重新生成')
  let url = dataUrl
  const write = method('writeTempFile')
  if (write) {
    try {
      const temp = await write({ data: dataUrl })
      if (typeof temp.filePath === 'string' && /^xhsfile:\/\/\S+$/.test(temp.filePath)) url = temp.filePath
    } catch { /* The documented Data URI path remains available. */ }
  }
  const title = Array.from(`${bouquet.creatorName} 的一束心意`).slice(0, 20).join('')
  const content = Array.from(`把日常的小小心意，装进一束花里。\n${buildPosterCaption(bouquet)}\n\n#水彩花束 #今日份浪漫`).slice(0, 1000).join('')
  try {
    const result = await postNote({ title, content, pageType: 'photo_publish', mediaInfo: { image_resources: [{ url }] } })
    if (result?.errMsg && result.errMsg !== 'postNote:ok') throw result
  } catch (error) {
    const result = error as XhsResult
    if (/cancel|取消/i.test(result?.errMsg || '')) throw new PlatformError('已取消发笔记，花束仍保留在这里', result?.errCode)
    throw new PlatformError('暂时无法打开笔记发布页，请稍后重试', result?.errCode)
  }
}
