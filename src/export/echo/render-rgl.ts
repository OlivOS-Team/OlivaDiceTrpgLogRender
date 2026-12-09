import type { Player, ViewEntry } from '../../domain/model'
import { COMMAND_PATTERN } from '../../domain/transform'
import { parseEchoChecks } from './parse-checks'
import type { EchoDice } from './types'

interface EntryGroup {
  unique: number
  id: string
  lines: string[]
}

const NAME_PATTERN = /[^\p{L}\p{N}_ ]/gu
const LABEL_PATTERN = /[^\p{L}\p{N}_\- ]/gu

function sanitizeName(value: string): string {
  const cleaned = value
    .replace(NAME_PATTERN, '_')
    .replace(/_+/g, '_')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/^_+|_+$/g, '')

  return cleaned || '角色'
}

function sanitizeDiceLabel(value: string): string {
  const cleaned = value
    .replace(LABEL_PATTERN, '_')
    .replace(/_+/g, '_')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/^_+|_+$/g, '')

  return cleaned || '检定'
}

/**
 * 角色名会被写入 RGL 的 [角色] 段，需要避开 RGL 的保留字符。
 * 同名角色按出现顺序加 _2、_3 后缀。
 */
export function buildEchoNames(players: Record<string, Player>): Record<string, string> {
  const used = new Set<string>()
  const names: Record<string, string> = {}

  for (const [id, player] of Object.entries(players)) {
    const base = sanitizeName(player.player)
    let candidate = base
    let index = 2

    while (used.has(candidate)) {
      candidate = `${base}_${index}`
      index += 1
    }

    used.add(candidate)
    names[id] = candidate
  }

  return names
}

function groupEntries(entries: readonly ViewEntry[]): EntryGroup[] {
  const groups: EntryGroup[] = []
  let current: EntryGroup | null = null

  for (const entry of entries) {
    if (!current || current.unique !== entry.unique) {
      current = { unique: entry.unique, id: entry.id, lines: [] }
      groups.push(current)
    }

    if (entry.content.trim()) {
      current.lines.push(entry.content.trim())
    }
  }

  return groups
}

function escapeContent(value: string): string {
  return value
    .replace(/\r\n?/g, '\n')
    .replace(/["\\]/g, '')
    .replace(/[{}]/g, (char) => (char === '{' ? '｛' : '｝'))
    .replace(/[<>]/g, (char) => (char === '<' ? '＜' : '＞'))
    .replace(/\n/g, '#')
}

function formatDice(dice: EchoDice): string {
  const check =
    dice.check !== null && dice.check >= 0 && dice.check <= dice.dicemax ? dice.check : 'NA'

  return `(${sanitizeDiceLabel(dice.content)},${dice.dicemax},${check},${dice.face})`
}

function validDice(dice: EchoDice[]): EchoDice[] {
  return dice
    .filter((item) => item.dicemax > 0 && item.face >= 0 && item.face <= item.dicemax)
    .slice(0, 4)
}

/**
 * 生成可直接粘贴到回声工坊 RGL 的文本。
 * 检定消息保留原文，并追加一行 <dice> 预设动画。
 */
export function renderEchoRgl(
  entries: readonly ViewEntry[],
  players: Record<string, Player>,
  addVoiceMark = false,
): string {
  const names = buildEchoNames(players)
  const lines: string[] = []

  for (const group of groupEntries(entries)) {
    const name = names[group.id]
    if (!name) continue

    const raw = group.lines.join('\n').trim()
    if (!raw) continue
    if (COMMAND_PATTERN.test(group.lines[0] ?? '')) continue

    const content = escapeContent(raw)
    const dice = validDice(parseEchoChecks(raw))
    if (content) {
      const voiceMark = addVoiceMark && dice.length === 0 ? '{*}' : ''
      lines.push(`[${name}]:${content}${voiceMark}`)
    }

    if (dice.length > 0) {
      lines.push(`<dice>:${dice.map(formatDice).join(',')}`)
    }
  }

  return lines.join('\n')
}
