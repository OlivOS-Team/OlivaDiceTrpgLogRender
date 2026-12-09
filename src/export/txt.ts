import { ensureExtension } from '../domain/filename'
import { downloadBlob } from './download'

export function exportTxt(filename: string, text: string): void {
  const blob = new Blob([text], { type: 'text/plain;charset=utf-8' })
  downloadBlob(blob, ensureExtension(filename, 'txt'))
}
