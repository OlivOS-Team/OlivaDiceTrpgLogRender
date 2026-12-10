import type { Player, RenderOptions, ViewEntry } from '../domain/model'

/**
 * 为 DOC 导出构建完整的预览 DOM。
 * 预览列表是虚拟化的，只包含视口附近的行，因此导出不能直接克隆预览节点。
 */
export function buildPreviewElement(
  entries: readonly ViewEntry[],
  players: Record<string, Player>,
  options: Pick<RenderOptions, 'viewTime' | 'viewImage'>,
): HTMLElement {
  const root = document.createElement('div')
  root.className = 'log-preview'

  for (const entry of entries) {
    const player = players[entry.id]
    if (!player) continue

    const row = document.createElement('div')
    row.className = 'log-row'
    row.style.color = player.color
    if (!player.visibility) {
      row.style.display = 'none'
    }

    if (options.viewTime) {
      const time = document.createElement('span')
      time.className = 'log-time'
      if (entry.noTime) {
        time.style.visibility = 'hidden'
      } else {
        time.style.color = 'silver'
      }
      time.textContent = entry.time ?? ''
      row.appendChild(time)
    }

    const isFieldOut = entry.content.startsWith('(') || entry.content.startsWith('（')
    const content = document.createElement('span')
    content.className = `log-content${isFieldOut ? ' log-ob' : ''}`

    const name = document.createElement('span')
    name.className = 'log-name'
    if (entry.noTime) {
      name.style.visibility = 'hidden'
    }
    name.textContent = `<${player.player}>`
    content.appendChild(name)

    const text = document.createElement('span')
    text.className = options.viewImage ? 'log-text log-text-image' : 'log-text'
    if (options.viewImage) {
      text.innerHTML = entry.content
    } else {
      text.textContent = entry.content
    }
    content.appendChild(text)

    row.appendChild(content)
    row.appendChild(document.createElement('br'))
    root.appendChild(row)
  }

  return root
}
