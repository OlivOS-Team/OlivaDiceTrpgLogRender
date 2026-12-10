import { describe, expect, it, vi } from 'vitest'
import { crc32 } from '../../src/domain/crc32'
import { parseRemoteHash } from '../../src/remote/hash'
import { getRemainingSeconds, loadRemoteLog, REMOTE_LOAD_ERROR } from '../../src/remote/log-loader'

const logText = '15:00:00 <小明>测试日志\n'

const responseOf = (data: unknown, text = ''): Response =>
  ({
    ok: true,
    status: 200,
    json: async () => data,
    text: async () => text,
  }) as unknown as Response

describe('loadRemoteLog', () => {
  it('loads metadata and raw log with CRC verification', async () => {
    const fetchImpl = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(
        responseOf({
          code: 0,
          crc32: crc32(logText),
          size: logText.length,
          fileName: '日志.txt',
          createTime: 1000,
          live: 864000,
        }),
      )
      .mockResolvedValueOnce(responseOf(null, logText))

    const progress: string[] = []
    const result = await loadRemoteLog('abc', 2, {
      fetchImpl,
      onProgress: (message) => progress.push(message),
    })

    expect(result).toEqual({
      text: logText,
      fileName: '日志.txt',
      createTime: 1000,
      liveTime: 864000,
    })
    expect(progress[0]).toContain('[1/2]')
    expect(progress[1]).toContain('[2/2]')
    expect(fetchImpl.mock.calls.map(([input]) => String(input))).toEqual([
      'https://api.dice.center/dicelogger/logReader.php?m=metaData&id=abc',
      'https://api.dice.center/dicelogger/logReader.php?m=rawData&id=abc',
    ])
  })

  it('reports download progress while streaming the response body', async () => {
    const body = new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(new TextEncoder().encode('a'))
        controller.enqueue(new TextEncoder().encode('b'))
        controller.close()
      },
    })
    const fetchImpl = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(
        responseOf({
          code: 0,
          crc32: crc32('ab'),
          size: 2,
          fileName: 'ab.txt',
          createTime: 0,
          live: 0,
        }),
      )
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        body,
      } as unknown as Response)

    const percents: number[] = []
    const result = await loadRemoteLog('abc', 2, {
      fetchImpl,
      onProgress: (_message, percent) => {
        if (percent !== null && percent !== undefined) percents.push(percent)
      },
    })

    expect(result.text).toBe('ab')
    expect(percents).toContain(50)
    expect(percents).toContain(100)
  })

  it('retries transient failures', async () => {
    const fetchImpl = vi
      .fn<typeof fetch>()
      .mockRejectedValueOnce(new Error('network'))
      .mockResolvedValueOnce(
        responseOf({
          code: 0,
          crc32: crc32(logText),
          size: logText.length,
          fileName: '日志.txt',
          createTime: 1000,
          live: 864000,
        }),
      )
      .mockResolvedValueOnce(responseOf(null, logText))

    const sleep = vi.fn(async () => undefined)
    const result = await loadRemoteLog('abc', 2, {
      fetchImpl,
      sleep,
      retryDelayMs: 10,
    })

    expect(sleep).toHaveBeenCalledTimes(1)
    expect(result.text).toBe(logText)
  })

  it('times out while reading the response body', async () => {
    vi.useFakeTimers()
    try {
      const fetchImpl = vi.fn<typeof fetch>().mockImplementation(async (_input, init) => {
        const signal = init?.signal

        return {
          ok: true,
          status: 200,
          json: () =>
            new Promise((_, reject) => {
              signal?.addEventListener('abort', () => reject(new Error('aborted')))
            }),
        } as unknown as Response
      })

      const sleep = vi.fn(async () => undefined)
      const promise = loadRemoteLog('abc', 2, {
        fetchImpl,
        sleep,
        maxAttempts: 1,
        requestTimeoutMs: 100,
      })
      const assertion = expect(promise).rejects.toThrow(REMOTE_LOAD_ERROR)

      await vi.advanceTimersByTimeAsync(100)
      await assertion
      expect(sleep).not.toHaveBeenCalled()
    } finally {
      vi.useRealTimers()
    }
  })

  it('encodes a decoded hash file id exactly once', async () => {
    const ref = parseRemoteHash('#2-log_%E9%97%B4%E7%AB%A0%20test_temp')
    if (!ref) throw new Error('expected a remote log ref')

    const fetchImpl = vi.fn<typeof fetch>().mockResolvedValueOnce(
      responseOf({
        code: 1,
        content: '日志不存在',
      }),
    )

    await expect(loadRemoteLog(ref.file, ref.serverIndex, { fetchImpl })).rejects.toThrow(
      '日志不存在',
    )
    expect(String(fetchImpl.mock.calls[0][0])).toBe(
      'https://api.dice.center/dicelogger/logReader.php?m=metaData&id=log_%E9%97%B4%E7%AB%A0%20test_temp',
    )
  })

  it('fails immediately for server-side errors', async () => {
    const fetchImpl = vi.fn<typeof fetch>().mockResolvedValueOnce(
      responseOf({
        code: 1,
        content: '日志不存在',
      }),
    )
    const sleep = vi.fn(async () => undefined)

    await expect(loadRemoteLog('abc', 2, { fetchImpl, sleep })).rejects.toThrow('日志不存在')
    expect(sleep).not.toHaveBeenCalled()
  })

  it('throws the legacy error message after exhausting retries', async () => {
    const fetchImpl = vi.fn<typeof fetch>().mockRejectedValue(new Error('network'))
    const sleep = vi.fn(async () => undefined)

    await expect(loadRemoteLog('abc', 2, { fetchImpl, sleep, maxAttempts: 2 })).rejects.toThrow(
      REMOTE_LOAD_ERROR,
    )
  })

  it('rejects unknown server indexes', async () => {
    await expect(loadRemoteLog('abc', 99)).rejects.toThrow('未知的日志服务器')
  })
})

describe('getRemainingSeconds', () => {
  it('computes remaining seconds from second-based timestamps', () => {
    expect(getRemainingSeconds(864000, 1000, 2000)).toBe(863000)
  })
})
