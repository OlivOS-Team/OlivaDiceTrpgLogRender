import { describe, expect, it } from 'vitest'
import { parseRemoteHash } from '../../src/remote/hash'

describe('parseRemoteHash', () => {
  it('parses server index and file id', () => {
    expect(parseRemoteHash('#1-abc123')).toEqual({ serverIndex: 1, file: 'abc123' })
    expect(parseRemoteHash('1-abc123')).toEqual({ serverIndex: 1, file: 'abc123' })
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
