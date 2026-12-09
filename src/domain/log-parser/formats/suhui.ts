import type { FormatMatch, LogFormat } from '../types'

// 溯洄、塔格式：昵称 (可选的数字 ID) 日期? 时间
const PATTERN =
  /^(.*?)(\(\d+\))? (((\d{4}-\d+-\d+ )|(\d{4}\/\d+\/\d+ ))?((\d+:\d+:\d+(\.0)?)|(\d+:\d+)))$/i

export const suhuiFormat: LogFormat = {
  name: 'suhui',
  match(line: string): FormatMatch | null {
    const match = PATTERN.exec(line)
    if (!match) return null

    const rawID = match[2]

    return {
      playerName: match[1],
      playerID: rawID ? rawID.slice(1, -1) : '',
      playerTime: match[3],
      content: '',
    }
  },
}
