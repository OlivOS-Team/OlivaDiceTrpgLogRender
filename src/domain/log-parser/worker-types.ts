import type { LogEntry, Player, RenderOptions, ViewEntry } from '../model'

export interface ParseWorkerRequest {
  id: number
  text: string
  options: RenderOptions
}

export interface ParseWorkerResponse {
  id: number
  entries: LogEntry[]
  players: Record<string, Player>
  viewEntries: ViewEntry[]
}
