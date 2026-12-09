import type { FormatMatch, LogFormat } from '../types'

// 赵骰 log 格式：昵称(ID) HH:MM:SS
const PATTERN = /^(.*?)?\((\d+)\) (\d+:\d+:\d+)$/i

export const olivaFormat: LogFormat = {
  name: 'oliva',
  match(line: string): FormatMatch | null {
    const match = PATTERN.exec(line)
    if (!match) return null

    return {
      playerName: match[1] ?? match[2],
      playerID: match[2],
      playerTime: match[3],
      content: '',
    }
  },
}
