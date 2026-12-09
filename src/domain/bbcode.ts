import type { Player, ViewEntry } from './model'

/**
 * 生成用于论坛粘贴的 BBCode。
 * 与旧版模板输出相比，去掉了模板缩进、空行和行尾多余空格。
 */
export function renderBBCode(
  entries: readonly ViewEntry[],
  players: Record<string, Player>,
  viewTime: boolean,
): string {
  const lines: string[] = []

  for (const entry of entries) {
    const player = players[entry.id]
    if (!player) continue

    if (viewTime) {
      lines.push(`[color=silver]${entry.time ?? ''}[/color]`)
    }

    lines.push(`[color=${player.color}]<${player.player}> ${entry.content.trimEnd()}[/color]`)
  }

  return lines.join('\n')
}
