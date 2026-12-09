import { COLORS, FALLBACK_COLOR } from '../color'
import { crc32 } from '../crc32'
import type { LogEntry, ParseResult, Player } from '../model'
import { olivaFormat } from './formats/oliva'
import { qqPcFormat } from './formats/qq-pc'
import { qqPcNewFormat } from './formats/qq-pc-new'
import { selfFormat } from './formats/self'
import { suhuiFormat } from './formats/suhui'
import { towerFormat } from './formats/tower'
import type { FormatMatch, LogFormat } from './types'

/**
 * 探测顺序与旧版 decodeModes 一致：首个命中的格式会被锁定，后续行只尝试该格式。
 */
export const LOG_FORMATS: readonly LogFormat[] = [
  olivaFormat,
  suhuiFormat,
  towerFormat,
  qqPcFormat,
  selfFormat,
  qqPcNewFormat,
]

interface Segment {
  playerName: string
  playerID: string
  playerTime: string | undefined
  content: string
}

function isEmpty(value: string | undefined): boolean {
  return value == null || value.trim() === ''
}

export function parseLog(text: string): ParseResult {
  const entries: LogEntry[] = []
  const players: Record<string, Player> = {}
  let colorIndex = 0
  let unique = 0
  let preferredFormat: LogFormat | null = null
  let segment: Segment = {
    playerName: '',
    playerID: '',
    playerTime: undefined,
    content: '',
  }

  const commit = (current: Segment, currentUnique: number) => {
    if (isEmpty(current.playerName) && isEmpty(current.playerID)) {
      return
    }

    let playerName = current.playerName
    let playerID = current.playerID

    if (isEmpty(playerName)) {
      playerName = playerID
    }

    if (isEmpty(playerID)) {
      const knownPlayer = Object.values(players).find((player) => player.player === playerName)
      playerID = knownPlayer ? knownPlayer.id : String(crc32(playerName))
    }

    const existingPlayer = players[playerID]
    if (existingPlayer) {
      existingPlayer.player = playerName
    } else {
      players[playerID] = {
        id: playerID,
        player: playerName,
        color: colorIndex >= COLORS.length ? FALLBACK_COLOR : COLORS[colorIndex++],
        visibility: true,
      }
    }

    const lines = current.content.trim().split('\n')

    if (lines.length === 1) {
      entries.push({
        unique: currentUnique,
        id: playerID,
        time: current.playerTime,
        content: current.content.trim(),
        noTime: false,
      })
      return
    }

    let sequence = false
    for (const line of lines) {
      entries.push({
        unique: currentUnique,
        id: playerID,
        time: current.playerTime,
        content: line.trim(),
        noTime: sequence,
      })
      sequence = true
    }
  }

  for (const rawLine of text.split('\n')) {
    const line = rawLine.trim()
    let match: FormatMatch | null = null

    if (preferredFormat) {
      match = preferredFormat.match(line)
    } else {
      for (const format of LOG_FORMATS) {
        match = format.match(line)
        if (match) {
          preferredFormat = format
          break
        }
      }
    }

    if (!match) {
      segment.content += `${line}\n`
      continue
    }

    commit(segment, unique)
    unique += 1
    segment = {
      playerName: match.playerName,
      playerID: match.playerID,
      playerTime: match.playerTime,
      content: match.content,
    }
  }

  commit(segment, unique)

  return { entries, players }
}
