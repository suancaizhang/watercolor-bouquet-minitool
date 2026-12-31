import { FLOWER_OPTIONS, GREEN_OPTIONS, VASE_OPTIONS } from '../config/bouquetAssets'
import type { FlowerId, GreenId, VaseId } from '../types/bouquet'
import { flowerSvg, greenSvg, svgDataUri, vaseSvg } from './watercolorSvg'

type ArtProps = { className?: string }
export function FlowerArt({ id, className }: ArtProps & { id: FlowerId }) {
  const src = FLOWER_OPTIONS.find(item => item.id === id)?.imageUrl || svgDataUri(flowerSvg(id))
  return <img alt='' draggable={false} className={className} src={src} />
}

export function VaseArt({ id, className }: ArtProps & { id: VaseId }) {
  if (id === 'none') return null
  const src = VASE_OPTIONS.find(item => item.id === id)?.imageUrl || svgDataUri(vaseSvg(id))
  return <img alt='' draggable={false} className={className} src={src} />
}

export function GreenArt({ id, className }: ArtProps & { id: GreenId }) {
  if (id === 'none') return null
  const src = GREEN_OPTIONS.find(item => item.id === id)?.imageUrl || svgDataUri(greenSvg(id))
  return <img alt='' draggable={false} className={className} src={src} />
}
