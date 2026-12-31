import { flowerName } from '../config/bouquetAssets'
import type { FlowerEntry } from '../types/bouquet'
import { Icon } from './Icon'

export default function BlessingBubble({ entry, onClose }: { entry: FlowerEntry; onClose: () => void }) {
  return <button className='blessing-bubble' aria-label='收起这枝花的心意' onClick={onClose}>
    <strong>{entry.contributorName} · {flowerName(entry.flowerId)}</strong>
    <span>{entry.blessing || '送你这一枝花，愿你欢喜。'}</span>
    <Icon name='close' size={16} />
  </button>
}
