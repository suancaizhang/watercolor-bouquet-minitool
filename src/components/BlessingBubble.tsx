import { Text, View } from '@tarojs/components'
import { flowerName } from '../config/bouquetAssets'
import type { FlowerEntry } from '../types/bouquet'

export default function BlessingBubble({ entry, onClose }: { entry: FlowerEntry; onClose: () => void }) {
  return (
    <View className='blessing-bubble' onClick={onClose}>
      <Text className='blessing-bubble__name'>{entry.contributorName} · {flowerName(entry.flowerId)}</Text>
      <Text className='blessing-bubble__text'>{entry.blessing || '愿这束花把温柔带给你'}</Text>
    </View>
  )
}
