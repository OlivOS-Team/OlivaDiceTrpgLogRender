import { useWindowVirtualizer } from '@tanstack/react-virtual'
import { memo, useLayoutEffect, useRef, useState, type MouseEvent } from 'react'
import type { Player, ViewEntry } from '../../domain/model'

interface PreviewListProps {
  entries: ViewEntry[]
  players: Record<string, Player>
  viewTime: boolean
  viewImage: boolean
  active: boolean
  layoutVersion: number
  immersive: boolean
  onEdit: (index: number, content: string) => void
  onDelete: (index: number) => void
  onImageClick: (src: string) => void
}

export const PreviewList = memo(function PreviewList({
  entries,
  players,
  viewTime,
  viewImage,
  active,
  layoutVersion,
  immersive,
  onEdit,
  onDelete,
  onImageClick,
}: PreviewListProps) {
  const listRef = useRef<HTMLDivElement>(null)
  const [scrollMargin, setScrollMargin] = useState(0)

  useLayoutEffect(() => {
    const update = () => {
      const element = listRef.current
      if (!element) return
      setScrollMargin(element.getBoundingClientRect().top + window.scrollY)
    }

    update()
    window.addEventListener('resize', update)
    return () => window.removeEventListener('resize', update)
  }, [active, entries.length, viewTime, viewImage, players, layoutVersion, immersive])

  const virtualizer = useWindowVirtualizer({
    count: entries.length,
    estimateSize: () => 48,
    overscan: 20,
    scrollMargin,
    enabled: active,
  })

  const handleClick = (event: MouseEvent<HTMLDivElement>) => {
    const target = event.target as HTMLElement
    if (target.tagName === 'IMG') {
      onImageClick((target as HTMLImageElement).src)
    }
  }

  return (
    <div className="log-preview" ref={listRef} onClick={handleClick}>
      <div
        style={{
          height: virtualizer.getTotalSize(),
          position: 'relative',
          width: '100%',
        }}
      >
        {virtualizer.getVirtualItems().map((virtualRow) => {
          const index = virtualRow.index
          const entry = entries[index]
          const player = players[entry.id]
          if (!player) return null

          const isFieldOut = entry.content.startsWith('(') || entry.content.startsWith('（')

          return (
            <div
              key={`${entry.unique}-${index}`}
              ref={virtualizer.measureElement}
              data-index={index}
              className="log-row"
              style={{
                position: 'absolute',
                top: 0,
                left: 0,
                width: '100%',
                transform: `translateY(${virtualRow.start - scrollMargin}px)`,
                color: player.color,
                display: player.visibility ? undefined : 'none',
              }}
            >
              <button
                type="button"
                className="log-delete noDoc"
                onClick={() => onDelete(index)}
                aria-label="删除本行"
              >
                删除本行
              </button>
              {viewTime && (
                <span
                  className="log-time"
                  style={{
                    color: entry.noTime ? undefined : 'silver',
                    visibility: entry.noTime ? 'hidden' : undefined,
                  }}
                >
                  {entry.time ?? ''}
                </span>
              )}
              <span className={`log-content${isFieldOut ? ' log-ob' : ''}`}>
                <span
                  className="log-name"
                  style={{ visibility: entry.noTime ? 'hidden' : undefined }}
                >
                  {`<${player.player}>`}
                </span>
                {viewImage ? (
                  <span
                    className="log-text log-text-image"
                    dangerouslySetInnerHTML={{ __html: entry.content }}
                  />
                ) : (
                  <span
                    className="log-text"
                    contentEditable
                    suppressContentEditableWarning
                    onBlur={(event) => onEdit(index, event.currentTarget.innerText)}
                  >
                    {entry.content}
                  </span>
                )}
              </span>
              <br />
            </div>
          )
        })}
      </div>
    </div>
  )
})
