import { ensureExtension } from '../domain/filename'
import { downloadBlob } from './download'
import { buildMhtml, type MhtmlImage } from './mhtml'

export interface DocExportResult {
  skippedImages: number
}

/**
 * 把预览 DOM 导出为 Word 可打开的 .doc（MHTML）。
 * 跨域图片无法写入 canvas 时会被移除并计入 skippedImages。
 */
export async function exportDoc(
  element: HTMLElement,
  filename: string,
  styles: string,
): Promise<DocExportResult> {
  const clone = element.cloneNode(true) as HTMLElement
  clone.querySelectorAll('.noDoc').forEach((node) => node.remove())

  const images: MhtmlImage[] = []
  let skippedImages = 0

  for (const image of Array.from(clone.querySelectorAll('img'))) {
    try {
      const sourceWidth = image.width || image.naturalWidth
      const sourceHeight = image.height || image.naturalHeight
      const width = Math.min(sourceWidth || 624, 624)
      const height = sourceWidth ? (sourceHeight * width) / sourceWidth : width

      const canvas = document.createElement('canvas')
      canvas.width = width
      canvas.height = height

      const context = canvas.getContext('2d')
      if (!context) {
        throw new Error('canvas unavailable')
      }

      context.drawImage(image, 0, 0, width, height)
      const uri = canvas.toDataURL('image/png')
      const type = uri.slice(uri.indexOf(':') + 1, uri.indexOf(';'))
      const encoding = uri.slice(uri.indexOf(';') + 1, uri.indexOf(','))

      image.width = width
      image.height = height
      images.push({
        location: image.getAttribute('src') ?? '',
        type,
        encoding,
        data: uri.slice(uri.indexOf(',') + 1),
      })
    } catch {
      skippedImages += 1
      image.remove()
    }
  }

  const mhtml = buildMhtml({
    bodyHtml: clone.innerHTML,
    styles,
    locationHref: window.location.href,
    images,
  })
  const blob = new Blob([mhtml], { type: 'application/msword;charset=utf-8' })

  downloadBlob(blob, ensureExtension(filename, 'doc'))

  return { skippedImages }
}
