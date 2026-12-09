export function getFileExtension(filename: string): string {
  const index = filename.lastIndexOf('.')
  if (index === -1) return ''
  return filename.slice(index + 1)
}

export function ensureExtension(filename: string, extension: string): string {
  const normalized = extension.replace(/^\./, '')
  return getFileExtension(filename) === normalized ? filename : `${filename}.${normalized}`
}
