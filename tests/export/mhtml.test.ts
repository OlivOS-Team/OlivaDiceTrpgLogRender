import { describe, expect, it } from 'vitest'
import { buildMhtml } from '../../src/export/mhtml'

describe('buildMhtml', () => {
  it('embeds body, styles and location', () => {
    const result = buildMhtml({
      bodyHtml: '<div id="log">内容</div>',
      styles: '.log { color: red; }',
      locationHref: 'https://example.com/',
    })

    expect(result).toContain('Mime-Version: 1.0')
    expect(result).toContain('Content-Location: https://example.com/')
    expect(result).toContain('<style>\n.log { color: red; }\n</style>')
    expect(result).toContain('<body><div id="log">内容</div></body>')
    expect(result.endsWith('--NEXT.ITEM-BOUNDARY--')).toBe(true)
  })

  it('appends image parts', () => {
    const result = buildMhtml({
      bodyHtml: '<img src="https://example.com/a.png">',
      styles: '',
      locationHref: 'https://example.com/',
      images: [
        {
          location: 'https://example.com/a.png',
          type: 'image/png',
          encoding: 'base64',
          data: 'AAAA',
        },
      ],
    })

    expect(result).toContain('Content-Location: https://example.com/a.png')
    expect(result).toContain('Content-Type: image/png')
    expect(result).toContain('Content-Transfer-Encoding: base64')
    expect(result).toContain('AAAA')
  })
})
