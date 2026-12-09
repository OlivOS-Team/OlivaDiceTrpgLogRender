import type { Player, ViewEntry } from './model'

/**
 * 复刻旧版 template_colored_preview 中 #div_log_code 的模板空白与文本结构。
 * 输出用于展示/复制的 BBCode 文本，而不是 HTML。
 */
export function renderBBCode(
  entries: readonly ViewEntry[],
  players: Record<string, Player>,
  viewTime: boolean,
): string {
  let output = '\n        '

  for (const entry of entries) {
    const player = players[entry.id]

    output += '\n            '
    output += '\n                '

    if (viewTime) {
      output += '\n                    '
      output += `[color=silver]${entry.time ?? ''}[/color]`
      output += '\n                '
    }

    output += '\n                '
    output += `[color=${player.color}]<${player.player}> ${entry.content}[/color]`
    output += '\n        '
  }

  output += '\n    '

  return output
}
