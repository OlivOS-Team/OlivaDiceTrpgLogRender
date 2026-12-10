import { describe, expect, it } from 'vitest'
import { parseRemoteHash } from '../../src/remote/hash'

describe('parseRemoteHash', () => {
  it('parses server index and file id', () => {
    expect(parseRemoteHash('#1-abc123')).toEqual({ serverIndex: 1, file: 'abc123' })
    expect(parseRemoteHash('1-abc123')).toEqual({ serverIndex: 1, file: 'abc123' })
  })

  it('decodes percent-encoded file ids', () => {
    expect(parseRemoteHash('#2-log_abc_%E9%97%B4%E7%AB%A0%20test_temp')).toEqual({
      serverIndex: 2,
      file: 'log_abc_间章 test_temp',
    })
  })

  it('keeps malformed percent sequences unchanged', () => {
    expect(parseRemoteHash('#2-abc%ZZ')).toEqual({ serverIndex: 2, file: 'abc%ZZ' })
  })

  it('keeps legacy NaN behaviour for non-numeric server ids', () => {
    expect(parseRemoteHash('#x-abc123')).toEqual({ serverIndex: Number.NaN, file: 'abc123' })
  })

  it('returns null for unsupported hashes', () => {
    expect(parseRemoteHash('')).toBeNull()
    expect(parseRemoteHash('#')).toBeNull()
    expect(parseRemoteHash('#abc123')).toBeNull()
  })
})
