import { useEffect, useRef } from 'react'
import type { ReactNode } from 'react'
import { Icon } from './Icon'

export default function Sheet({ title, children, onClose, variant = '' }: {
  title: string
  children: ReactNode
  onClose: () => void
  variant?: string
}) {
  const panel = useRef<HTMLDivElement>(null)
  const close = useRef(onClose)
  close.current = onClose
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null
    const studio = document.querySelector<HTMLElement>('.page__scroll')
    const scroll = studio?.style.overflowY
    if (studio) studio.style.overflowY = 'hidden'
    const node = panel.current
    const controls = () => Array.from(node?.querySelectorAll<HTMLElement>('button:not(:disabled),textarea,input') || [])
    const key = (event: KeyboardEvent) => {
      if (event.key === 'Escape') close.current()
      if (event.key !== 'Tab') return
      const list = controls()
      const first = list[0], last = list[list.length - 1]
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus() }
      if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus() }
    }
    document.addEventListener('keydown', key)
    ;(node?.querySelector('textarea') || controls()[0])?.focus()
    studio?.setAttribute('inert', '')
    studio?.setAttribute('aria-hidden', 'true')
    return () => {
      document.removeEventListener('keydown', key)
      studio?.removeAttribute('inert')
      studio?.removeAttribute('aria-hidden')
      if (studio) studio.style.overflowY = scroll || ''
      previous?.focus({ preventScroll: true })
    }
  }, [])
  return <div className={'backdrop ' + variant} onClick={event => { if (event.target === event.currentTarget) onClose() }}>
    <div ref={panel} className='sheet' role='dialog' aria-modal='true' aria-label={title}>
      <div className='sheet__top'>
        <h2>{title}</h2>
        <button aria-label='关闭' className='close' onClick={onClose}><Icon name='close' /></button>
      </div>
      <div className='sheet__content'>{children}</div>
    </div>
  </div>
}
