import { crc32 } from '../domain/crc32'

export const DEFAULT_SERVERS = [
  'https://s02.trpgbot.com/s/',
  'https://s03.trpgbot.com/models/',
  'https://api.dice.center/dicelogger/',
] as const

export const REMOTE_LOAD_ERROR =
  '[错误]联网失败，请刷新网页或稍后重试，或加入青果核心官方群获取日志'

interface RemoteMeta {
  code: number
  content?: string
  crc32?: number
  size?: number
  fileName?: string
  createTime?: number
  live?: number
  redirectDownloadUrl?: string
}

export interface RemoteLog {
  text: string
  fileName: string
  createTime: number
  liveTime: number
}

export interface LogLoaderOptions {
  servers?: readonly string[]
  fetchImpl?: typeof fetch
  sleep?: (ms: number) => Promise<void>
  onProgress?: (message: string, percent?: number | null) => void
  maxAttempts?: number
  retryDelayMs?: number
  requestTimeoutMs?: number
}

class PermanentRemoteError extends Error {}

async function withTimeout<T>(
  timeoutMs: number,
  task: (signal: AbortSignal) => Promise<T>,
): Promise<T> {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)

  try {
    return await task(controller.signal)
  } finally {
    clearTimeout(timer)
  }
}

function metadataUrl(server: string, file: string): string {
  return `${server}logReader.php?m=metaData&id=${encodeURIComponent(file)}`
}

function rawDataUrl(server: string, file: string): string {
  return `${server}logReader.php?m=rawData&id=${encodeURIComponent(file)}`
}

async function fetchMeta(
  server: string,
  file: string,
  fetchImpl: typeof fetch,
  timeoutMs: number,
): Promise<RemoteMeta> {
  const data = await withTimeout(timeoutMs, async (signal) => {
    const response = await fetchImpl(metadataUrl(server, file), { signal })

    if (!response.ok) {
      throw new Error(`metadata HTTP ${response.status}`)
    }

    return (await response.json()) as RemoteMeta | null
  })

  if (!data) {
    throw new Error('empty metadata')
  }

  if (data.code !== 0) {
    throw new PermanentRemoteError(data.content || '日志不存在')
  }

  return data
}

async function fetchRaw(
  meta: RemoteMeta,
  server: string,
  file: string,
  fetchImpl: typeof fetch,
  onProgress?: (message: string, percent?: number | null) => void,
): Promise<string> {
  const url = meta.redirectDownloadUrl ?? rawDataUrl(server, file)
  const total = meta.size ?? 0
  const message = '[2/2]发现LOG，正在下载文件...'
  const timeoutMs = Math.max(10_000, Math.ceil((meta.size ?? 0) / 1024 / 64) * 1000)
  const text = await withTimeout(timeoutMs, async (signal) => {
    const response = await fetchImpl(url, { signal })

    if (!response.ok) {
      throw new Error(`download HTTP ${response.status}`)
    }

    if (!response.body) {
      onProgress?.(message, total > 0 ? 0 : null)
      return response.text()
    }

    const reader = response.body.getReader()
    const decoder = new TextDecoder()
    const chunks: string[] = []
    let received = 0
    let lastPercent = -1

    onProgress?.(message, total > 0 ? 0 : null)

    try {
      while (true) {
        const { done, value } = await reader.read()
        if (done) break

        received += value.byteLength
        chunks.push(decoder.decode(value, { stream: true }))

        if (total > 0) {
          const percent = Math.min(100, (received / total) * 100)
          if (Math.floor(percent) > lastPercent) {
            lastPercent = Math.floor(percent)
            onProgress?.(message, percent)
          }
        }
      }

      chunks.push(decoder.decode())
      return chunks.join('')
    } finally {
      reader.releaseLock()
    }
  })

  if (text === '') {
    throw new Error('empty log')
  }

  if (meta.crc32 !== 0 && meta.crc32 !== crc32(text)) {
    throw new PermanentRemoteError(
      '下载log遭遇网络问题，请稍后重试、或者让其他人打开、或者科学上网',
    )
  }

  return text
}

export async function loadRemoteLog(
  file: string,
  serverIndex: number,
  options: LogLoaderOptions = {},
): Promise<RemoteLog> {
  const servers = options.servers ?? DEFAULT_SERVERS
  const server = servers[serverIndex]

  if (!server) {
    throw new Error('未知的日志服务器')
  }

  const fetchImpl = options.fetchImpl ?? fetch
  const sleep =
    options.sleep ?? ((ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms)))
  const maxAttempts = options.maxAttempts ?? 30
  const retryDelayMs = options.retryDelayMs ?? 5000
  const requestTimeoutMs = options.requestTimeoutMs ?? 10_000

  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    try {
      options.onProgress?.('[1/2]正在搜索文件，请稍后....', null)
      const meta = await fetchMeta(server, file, fetchImpl, requestTimeoutMs)

      const text = await fetchRaw(meta, server, file, fetchImpl, options.onProgress)

      return {
        text,
        fileName: meta.fileName || '跑团日志',
        createTime: meta.createTime ?? 0,
        liveTime: meta.live ?? 0,
      }
    } catch (error) {
      if (error instanceof PermanentRemoteError) {
        throw new Error(error.message, { cause: error })
      }

      if (attempt >= maxAttempts) {
        throw new Error(REMOTE_LOAD_ERROR, { cause: error })
      }

      options.onProgress?.(`Trying again...请等待 :${attempt}/${maxAttempts}`, null)
      await sleep(retryDelayMs)
    }
  }

  throw new Error(REMOTE_LOAD_ERROR)
}

export function getServerBaseUrl(
  serverIndex: number,
  servers: readonly string[] = DEFAULT_SERVERS,
) {
  return servers[serverIndex]
}

/**
 * 服务器返回的 liveTime、createTime 以及当前时间都以秒为单位。
 */
export function getRemainingSeconds(liveTime: number, createTime: number, now: number): number {
  return liveTime - (now - createTime)
}
