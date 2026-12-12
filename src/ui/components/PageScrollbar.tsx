import { useEffect, useRef, type PointerEvent } from 'react'

interface DragState {
  pointerId: number
  startY: number
  startScroll: number
}

function scrollInfo() {
  const total = document.documentElement.scrollHeight
  const viewport = window.innerHeight
  return { total, viewport, maxScroll: Math.max(0, total - viewport) }
}

export function PageScrollbar() {
  const trackRef = useRef<HTMLDivElement>(null)
  const thumbRef = useRef<HTMLDivElement>(null)
  const dragRef = useRef<DragState | null>(null)

  useEffect(() => {
    let frame = 0

    const update = () => {
      frame = 0
      const track = trackRef.current
      const thumb = thumbRef.current
      if (!track || !thumb) return

      const { total, viewport, maxScroll } = scrollInfo()
      if (total <= viewport) {
        track.style.display = 'none'
        return
      }

      track.style.display = ''
      const trackHeight = window.innerHeight
      const thumbHeight = Math.min(trackHeight, Math.max(24, (viewport / total) * trackHeight))
      const maxThumb = Math.max(0, trackHeight - thumbHeight)
      const ratio = maxScroll > 0 ? window.scrollY / maxScroll : 0
      const top = ratio * maxThumb

      thumb.style.height = `${thumbHeight}px`
      thumb.style.transform = `translate3d(0, ${top}px, 0)`
      track.setAttribute('aria-valuenow', String(Math.round(ratio * 100)))
    }

    const schedule = () => {
      if (frame === 0) frame = window.requestAnimationFrame(update)
    }

    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', schedule)

    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(schedule)
    observer?.observe(document.body)

    update()

    return () => {
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', schedule)
      observer?.disconnect()
      if (frame !== 0) window.cancelAnimationFrame(frame)
    }
  }, [])

  const scrollToRatio = (ratio: number) => {
    const { maxScroll } = scrollInfo()
    window.scrollTo(0, Math.max(0, Math.min(maxScroll, ratio * maxScroll)))
  }

  const handleTrackPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (event.target !== event.currentTarget) return
    event.preventDefault()
    const rect = event.currentTarget.getBoundingClientRect()
    scrollToRatio((event.clientY - rect.top) / rect.height)
  }

  const handleThumbPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    event.preventDefault()
    event.stopPropagation()
    event.currentTarget.setPointerCapture(event.pointerId)
    dragRef.current = {
      pointerId: event.pointerId,
      startY: event.clientY,
      startScroll: window.scrollY,
    }
    document.documentElement.classList.add('is-dragging', 'is-scrolling')
  }

  const handleThumbPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current
    const thumb = thumbRef.current
    if (!drag || drag.pointerId !== event.pointerId || !thumb) return

    const trackHeight = window.innerHeight
    const thumbHeight = thumb.getBoundingClientRect().height
    const maxThumb = Math.max(1, trackHeight - thumbHeight)
    const { maxScroll } = scrollInfo()
    const delta = event.clientY - drag.startY
    scrollToRatio(drag.startScroll / Math.max(1, maxScroll) + delta / maxThumb)
  }

  const endDrag = (event: PointerEvent<HTMLDivElement>) => {
    if (dragRef.current?.pointerId !== event.pointerId) return
    dragRef.current = null
    document.documentElement.classList.remove('is-dragging')
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId)
    }
  }

  return (
    <div
      className="page-scrollbar-track"
      ref={trackRef}
      role="scrollbar"
      aria-label="页面滚动条"
      aria-controls="top"
      aria-orientation="vertical"
      aria-valuemin={0}
      aria-valuemax={100}
      onPointerDown={handleTrackPointerDown}
    >
      <div
        className="page-scrollbar-thumb"
        ref={thumbRef}
        onPointerDown={handleThumbPointerDown}
        onPointerMove={handleThumbPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
      />
    </div>
  )
}
