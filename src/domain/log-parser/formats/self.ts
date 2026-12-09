import type { FormatMatch, LogFormat } from '../types'

// 本染色器输出格式：可选时间戳 <昵称>内容
const PATTERN =
  /^(((\d{4}-\d{2}-\d{2} )|(\d{4}\/\d+\/\d+ ))?((\d+:\d+:\d+(\.0)?)|(\d+:\d+)))?\s?<(.*?)>(.*)$/i

export const selfFormat: LogFormat = {
  name: 'self',
  match(line: string): FormatMatch | null {
    const match = PATTERN.exec(line)
    if (!match) return null

    return {
      playerName: match[9],
      playerID: '',
      playerTime: match[1],
      content: match[10],
    }
  },
}
