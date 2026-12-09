import type { LogEntry, Player, RenderOptions, ViewEntry } from './model'

// 与旧版 startRenderLog 中的正则保持一致（注意没有 g，只移除第一处匹配）。
const CQ_PATTERN = /\[CQ:.*\]|\[mirai:.*\]|\[@\d+\]|\[[a-z]+=.*\]|\[.*\.gif\]|^{"app":.*|\[图片\]/

export const COMMAND_PATTERN =
  /^([.。!！](\s+)?(ra|jrrp|st|team|rav|r|ri|ti|li|sc|ww|dx|nn|pc|log|set|setcoc|hp|san|mp|coc|name|sh).*)/i

/**
 * 等价于旧版 HTMLEncode（div.textContent → div.innerHTML）。
 */
export function encodeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/\u00a0/g, '&nbsp;')
}

/**
 * 等价于已废弃的全局 escape()，用于图片 URL 中的 code。
 */
function legacyEscape(value: string): string {
  return value.replace(/[^@*_+\-./A-Za-z0-9]/g, (char) => {
    const code = char.charCodeAt(0)
    return code < 256
      ? `%${code.toString(16).toUpperCase().padStart(2, '0')}`
      : `%u${code.toString(16).toUpperCase().padStart(4, '0')}`
  })
}

function imageUrl(code: string): string {
  return `https://gchat.qpic.cn/gchatpic_new/0/0-0-${legacyEscape(code.split('-').join(''))}/0?term=2`
}

function imageHtml(originalCode: string, url: string): string {
  const alt = encodeHtml(originalCode).replace('[', '&#91;')
  return `<div style='text-indent:4em;'><a class='suitableImageLink' target='_blank' href='${url}'><img alt='${alt}' class='suitableImage lazy' loading='lazy' data-original='${url}'></a></div>`
}

function replaceMatches(
  content: string,
  pattern: RegExp,
  getUrl: (match: RegExpExecArray) => string,
): string {
  let result = content
  let match: RegExpExecArray | null = pattern.exec(result)

  while (match) {
    result = result.replace(match[0], imageHtml(match[0], getUrl(match)))
    match = pattern.exec(result)
  }

  return result
}

export function replaceImageCodes(content: string): string {
  let result = content

  result = replaceMatches(result, /\[mirai:image:\{(.*?)\}\.(.*?)\]/g, (match) =>
    imageUrl(match[1]),
  )
  result = replaceMatches(result, /\[pic={(.*?)}\.(.*?)(,.*?,.*?)?\]/g, (match) =>
    imageUrl(match[1]),
  )
  result = replaceMatches(
    result,
    /\[CQ:image,file=(.*?)\.image,url=(.*?),subType=(.*?)\]/g,
    (match) => match[2],
  )
  result = replaceMatches(
    result,
    /\[CQ:image(?:,.+)*,file=(.*?)(?:\.image|\.jpg|\.png|\.gif)(?:,.+)*,url=(.*?)(?:,.+)*\]/g,
    (match) => match[2],
  )
  result = replaceMatches(
    result,
    /\[CQ:mface(?:,.+)*,summary=(.*?)(?:,.+)*,url=(.*?)(?:,.+)*\]/g,
    (match) => match[2],
  )

  return result
}

export function transformEntries(
  entries: readonly LogEntry[],
  players: Record<string, Player>,
  options: RenderOptions,
): ViewEntry[] {
  const result: ViewEntry[] = []
  let jumpUniqueID = -1

  for (const entry of entries) {
    const viewEntry: ViewEntry = { ...entry, noDoc: false }

    if (options.viewImage) {
      viewEntry.content = encodeHtml(viewEntry.content)
      viewEntry.content = replaceImageCodes(viewEntry.content)
      viewEntry.noDoc = viewEntry.content.replace(/<[^>]+>/g, '').trim() === ''
    }

    if (!options.viewCode) {
      viewEntry.content = viewEntry.content.replace(CQ_PATTERN, '').trim()
      if (viewEntry.content.length === 0) {
        continue
      }
    }

    if (!options.viewOB) {
      if (viewEntry.content.startsWith('(') || viewEntry.content.startsWith('（')) {
        jumpUniqueID = viewEntry.unique
      }
      if (jumpUniqueID === viewEntry.unique) {
        continue
      }
    }

    if (!options.viewCommand && COMMAND_PATTERN.test(viewEntry.content)) {
      continue
    }

    for (const key of Object.keys(players)) {
      const player = players[key]
      if (key !== player.player) {
        // 旧版每次循环都会追加一个尾随空格，这里保持相同行为。
        viewEntry.content = `${viewEntry.content} `.split(`${key} `).join(`@${player.player} `)
      }
    }

    result.push(viewEntry)
  }

  return result
}
