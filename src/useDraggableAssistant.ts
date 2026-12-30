import { useEffect } from 'react'

export function useDraggableAssistant() {
  useEffect(() => {
    const key = 'ganesh-assistant-position'
    let position: { x: number; y: number } | undefined
    try { position = JSON.parse(localStorage.getItem(key) || 'null') || undefined } catch {}
    let drag: { id: number; x: number; y: number; left: number; top: number; moved: boolean } | undefined
    let suppressClick = false
    const button = () => document.getElementById('fab') as HTMLButtonElement | null
    const place = (x: number, y: number) => {
      const el = button()
      if (!el) return
      const width = el.offsetWidth || 56
      const height = el.offsetHeight || 56
      position = {
        x: Math.max(8, Math.min(x, window.innerWidth - width - 8)),
        y: Math.max(8, Math.min(y, window.innerHeight - height - 8))
      }
      Object.assign(el.style, { left: position.x + 'px', top: position.y + 'px', right: 'auto', bottom: 'auto' })
    }
    const save = () => { try { localStorage.setItem(key, JSON.stringify(position)) } catch {} }
    const restore = () => { if (position) place(position.x, position.y) }
    const down = (event: PointerEvent) => {
      const el = (event.target as Element).closest<HTMLButtonElement>('#fab')
      if (!el || event.button !== 0) return
      const rect = el.getBoundingClientRect()
      drag = { id: event.pointerId, x: event.clientX, y: event.clientY, left: rect.left, top: rect.top, moved: false }
      suppressClick = false
      el.setPointerCapture(event.pointerId)
    }
    const move = (event: PointerEvent) => {
      if (!drag || event.pointerId !== drag.id) return
      const dx = event.clientX - drag.x, dy = event.clientY - drag.y
      if (Math.hypot(dx, dy) > 5) drag.moved = true
      if (drag.moved) {
        event.preventDefault()
        button()?.classList.add('dragging')
        place(drag.left + dx, drag.top + dy)
      }
    }
    const up = (event: PointerEvent) => {
      if (!drag || event.pointerId !== drag.id) return
      suppressClick = drag.moved
      if (drag.moved) save()
      button()?.classList.remove('dragging')
      drag = undefined
    }
    const click = (event: MouseEvent) => {
      if (!(event.target as Element).closest('#fab')) return
      if (suppressClick) {
        suppressClick = false
        event.preventDefault()
        event.stopImmediatePropagation()
        return
      }
      const el = button(), panel = document.getElementById('aip')
      if (!el || !panel || window.innerWidth <= 720) return
      const rect = el.getBoundingClientRect()
      const w = Math.min(420, window.innerWidth - 16)
      const h = Math.min(520, window.innerHeight - 16)
      Object.assign(panel.style, {
        right: 'auto', bottom: 'auto',
        left: Math.max(8, Math.min(rect.left, window.innerWidth - w - 8)) + 'px',
        top: Math.max(8, Math.min(rect.top - h - 8, window.innerHeight - h - 8)) + 'px'
      })
    }
    const keydown = (event: KeyboardEvent) => {
      if (!(event.target as Element).closest('#fab') || !event.key.startsWith('Arrow')) return
      const rect = button()!.getBoundingClientRect()
      const delta: Record<string, [number, number]> = { ArrowLeft: [-20, 0], ArrowRight: [20, 0], ArrowUp: [0, -20], ArrowDown: [0, 20] }
      const d = delta[event.key]
      if (!d) return
      event.preventDefault()
      place(rect.left + d[0], rect.top + d[1])
      save()
    }
    restore()
    document.addEventListener('pointerdown', down, true)
    document.addEventListener('pointermove', move, true)
    document.addEventListener('pointerup', up, true)
    document.addEventListener('pointercancel', up, true)
    document.addEventListener('click', click, true)
    document.addEventListener('keydown', keydown)
    window.addEventListener('resize', restore)
    return () => {
      document.removeEventListener('pointerdown', down, true)
      document.removeEventListener('pointermove', move, true)
      document.removeEventListener('pointerup', up, true)
      document.removeEventListener('pointercancel', up, true)
      document.removeEventListener('click', click, true)
      document.removeEventListener('keydown', keydown)
      window.removeEventListener('resize', restore)
    }
  }, [])
}
