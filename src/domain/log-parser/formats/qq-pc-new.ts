import type { FormatMatch, LogFormat } from '../types'

// 新版 PC QQ：昵称 YYYY/MM/DD HH:MM:SS
const PATTERN = /^(.*?) (\d{4}\/\d{2}\/\d{2} \d{2}:\d{2}:\d{2})$/i

export const qqPcNewFormat: LogFormat = {
  name: 'qq-pc-new',
  match(line: string): FormatMatch | null {
    const match = PATTERN.exec(line)
    if (!match) return null

    return {
      playerName: match[1],
      playerID: '',
      playerTime: match[2],
      content: '',
    }
  },
}
