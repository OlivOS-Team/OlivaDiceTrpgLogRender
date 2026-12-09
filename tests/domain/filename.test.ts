import { describe, expect, it } from 'vitest'
import { ensureExtension, getFileExtension } from '../../src/domain/filename'

describe('filename', () => {
  it('reads file extensions', () => {
    expect(getFileExtension('日志.txt')).toBe('txt')
    expect(getFileExtension('日志.doc')).toBe('doc')
    expect(getFileExtension('没有扩展名')).toBe('')
  })

  it('only appends a missing extension', () => {
    expect(ensureExtension('日志', 'txt')).toBe('日志.txt')
    expect(ensureExtension('日志.txt', 'txt')).toBe('日志.txt')
    expect(ensureExtension('日志.doc', 'doc')).toBe('日志.doc')
    expect(ensureExtension('日志.txt', 'doc')).toBe('日志.txt.doc')
  })
})
