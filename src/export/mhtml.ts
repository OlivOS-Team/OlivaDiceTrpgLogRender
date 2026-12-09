export interface MhtmlImage {
  location: string
  type: string
  encoding: string
  data: string
}

export interface MhtmlOptions {
  bodyHtml: string
  styles: string
  locationHref: string
  images?: readonly MhtmlImage[]
}

/**
 * 复刻旧版 jQuery-Word-Export 生成的 MHTML 结构。
 */
export function buildMhtml({ bodyHtml, styles, locationHref, images = [] }: MhtmlOptions): string {
  const top =
    `Mime-Version: 1.0\nContent-Base: ${locationHref}\n` +
    'Content-Type: Multipart/related; boundary="NEXT.ITEM-BOUNDARY";type="text/html"\n\n' +
    '--NEXT.ITEM-BOUNDARY\n' +
    'Content-Type: text/html; charset="utf-8"\n' +
    `Content-Location: ${locationHref}\n\n` +
    '<!DOCTYPE html>\n<html>\n_html_</html>'

  const head =
    '<head>\n' +
    '<meta http-equiv="Content-Type" content="text/html; charset=utf-8">\n' +
    '<style>\n_styles_\n</style>\n' +
    '</head>\n'
  const body = '<body>_body_</body>'

  let bottom = '\n'
  for (const image of images) {
    bottom +=
      '--NEXT.ITEM-BOUNDARY\n' +
      `Content-Location: ${image.location}\n` +
      `Content-Type: ${image.type}\n` +
      `Content-Transfer-Encoding: ${image.encoding}\n\n` +
      `${image.data}\n\n`
  }
  bottom += '--NEXT.ITEM-BOUNDARY--'

  return (
    top.replace('_html_', head.replace('_styles_', styles) + body.replace('_body_', bodyHtml)) +
    bottom
  )
}
