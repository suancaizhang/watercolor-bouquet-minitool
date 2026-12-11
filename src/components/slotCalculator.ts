import type { FlowerEntry, FlowerSlot } from '../types/bouquet'

export const BOUQUET_SLOTS: FlowerSlot[] = [
  { x: 0, y: -10, rotate: 0, scale: 1.08, stemLength: 54 },
  { x: -18, y: 1, rotate: -13, scale: 1, stemLength: 46 },
  { x: 18, y: 1, rotate: 13, scale: 1, stemLength: 46 },
  { x: -31, y: 12, rotate: -25, scale: 0.88, stemLength: 39 },
  { x: 31, y: 12, rotate: 25, scale: 0.88, stemLength: 39 },
  { x: -9, y: 5, rotate: -6, scale: 0.86, stemLength: 43 },
  { x: 9, y: 5, rotate: 6, scale: 0.86, stemLength: 43 },
  { x: -39, y: 25, rotate: -34, scale: 0.76, stemLength: 31 },
  { x: 39, y: 25, rotate: 34, scale: 0.76, stemLength: 31 },
  { x: -23, y: 20, rotate: -18, scale: 0.74, stemLength: 34 },
  { x: 23, y: 20, rotate: 18, scale: 0.74, stemLength: 34 },
  { x: 0, y: 17, rotate: 0, scale: 0.72, stemLength: 36 }
]

export function nextFreeSlot(flowers: Pick<FlowerEntry, 'slotIndex'>[]) {
  const used = new Set(flowers.map(item => item.slotIndex))
  return BOUQUET_SLOTS.findIndex((_, index) => !used.has(index))
}

export function slotFor(index: number, count = 3) {
  const slot = BOUQUET_SLOTS[index] || BOUQUET_SLOTS[BOUQUET_SLOTS.length - 1]
  // All stems start inside the neck; rotation spreads the flower heads.
  const density = Math.min(1, Math.max(0, (count - 3) / 9))
  return {
    ...slot,
    x: slot.x * 0.1,
    y: 5,
    rotate: slot.rotate * (1.6 + density * .12),
    scale: slot.scale * (1 - density * .14),
    stemLength: slot.stemLength + density * (index < 5 ? 12 : 3)
  }
}
