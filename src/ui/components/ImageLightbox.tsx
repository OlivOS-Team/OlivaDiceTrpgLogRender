import { useEffect } from 'react'

interface ImageLightboxProps {
  src: string | null
  onClose: () => void
}

export function ImageLightbox({ src, onClose }: ImageLightboxProps) {
  useEffect(() => {
    if (!src) return

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [src, onClose])

  if (!src) return null

  return (
    <div className="lightbox" role="dialog" aria-modal="true" onClick={onClose}>
      <img
        src={src}
        alt=""
        className="lightbox-image"
        onClick={(event) => event.stopPropagation()}
      />
    </div>
  )
}
