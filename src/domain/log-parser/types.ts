export interface FormatMatch {
  playerName: string
  playerID: string
  playerTime: string | undefined
  content: string
}

export interface LogFormat {
  readonly name: string
  match(line: string): FormatMatch | null
}
