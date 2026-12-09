export interface RemoteLogRef {
  serverIndex: number
  file: string
}

/**
 * 复刻旧版 F5() 的 hash 解析：只有 `#serverIndex-file` 形式才会加载远程日志。
 */
export function parseRemoteHash(hash: string): RemoteLogRef | null {
  if (!hash) return null

  const value = hash.startsWith('#') ? hash.slice(1) : hash
  if (!value) return null

  const separator = value.indexOf('-')
  if (separator === -1) return null

  return {
    serverIndex: Number.parseInt(value.slice(0, separator), 10),
    file: value.slice(separator + 1),
  }
}
