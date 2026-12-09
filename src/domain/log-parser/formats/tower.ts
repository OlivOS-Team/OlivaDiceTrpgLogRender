import type { FormatMatch, LogFormat } from '../types'

// 塔格式：[玩家]:内容，可选 <时间戳.0> 前缀
const PATTERN = /^(<\d{4}-\d{2}-\d{2} \d+:\d+:\d+\.0> {4})?(\[.{1,50}?\]):(.*)$/i

export const towerFormat: LogFormat = {
  name: 'tower',
  match(line: string): FormatMatch | null {
    const match = PATTERN.exec(line)
    if (!match) return null

    const rawTime = match[1]
    // 保留旧版 substr(1, length - 3) 的截取结果，包括其历史遗留的尾部空格。
    const playerTime = rawTime ? rawTime.slice(1, -2) : ''

    return {
      playerName: match[2],
      playerID: '',
      playerTime,
      content: match[3],
    }
  },
}
