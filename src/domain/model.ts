export interface Player {
  id: string
  player: string
  color: string
  visibility: boolean
}

export interface LogEntry {
  unique: number
  id: string
  time: string | undefined
  content: string
  noTime: boolean
}

export interface ParseResult {
  entries: LogEntry[]
  players: Record<string, Player>
}

export interface RenderOptions {
  viewTime: boolean
  viewCode: boolean
  viewOB: boolean
  viewCommand: boolean
  viewImage: boolean
}

export interface ViewEntry extends LogEntry {
  noDoc: boolean
}
