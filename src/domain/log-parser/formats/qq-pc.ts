import type { FormatMatch, LogFormat } from '../types'

// PC QQ 聊天记录导出格式：日期 时间 昵称(ID)
const PATTERN = /^(\d{4}-\d{2}-\d{2} \d+:\d+:\d+ )(.*?)\((\d+)\)$/i

export const qqPcFormat: LogFormat = {
  name: 'qq-pc',
  match(line: string): FormatMatch | null {
    const match = PATTERN.exec(line)
    if (!match) return null

    return {
      playerName: match[2],
      playerID: match[3],
      playerTime: match[1],
      content: '',
    }
  },
}
