import { memo, type MouseEvent } from 'react'
import type { Player, ViewEntry } from '../../domain/model'

interface PreviewListProps {
  entries: ViewEntry[]
  players: Record<string, Player>
  viewTime: boolean
  viewImage: boolean
  onEdit: (index: number, content: string) => void
  onDelete: (index: number) => void
  onImageClick: (src: string) => void
}

export const PreviewList = memo(function PreviewList({
  entries,
  players,
  viewTime,
  viewImage,
  onEdit,
  onDelete,
  onImageClick,
}: PreviewListProps) {
  const handleClick = (event: MouseEvent<HTMLDivElement>) => {
    const target = event.target as HTMLElement
    if (target.tagName === 'IMG') {
      onImageClick((target as HTMLImageElement).src)
    }
  }

  return (
    <div className="log-preview" onClick={handleClick}>
      {entries.map((entry, index) => {
        const player = players[entry.id]
        if (!player) return null

        const isFieldOut = entry.content.startsWith('(') || entry.content.startsWith('（')

        return (
          <div
            key={`${entry.unique}-${index}`}
            className="log-row"
            style={{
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
  )
})
