import { transformEntries } from '../transform'
import { parseLog } from './index'
import type { ParseWorkerRequest, ParseWorkerResponse } from './worker-types'

interface WorkerScope {
  onmessage: ((event: MessageEvent<ParseWorkerRequest>) => void) | null
  postMessage: (message: ParseWorkerResponse) => void
}

const scope = self as unknown as WorkerScope

scope.onmessage = (event) => {
  const { id, text, options } = event.data
  const parsed = parseLog(text)

  scope.postMessage({
    id,
    entries: parsed.entries,
    players: parsed.players,
    viewEntries: transformEntries(parsed.entries, parsed.players, options),
  })
}
