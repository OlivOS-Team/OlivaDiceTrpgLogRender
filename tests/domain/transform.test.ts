import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { renderBBCode } from '../../src/domain/bbcode'
import { parseLog } from '../../src/domain/log-parser'
import type { RenderOptions } from '../../src/domain/model'
import { transformEntries } from '../../src/domain/transform'

const fixture = (name: string): string =>
  readFileSync(resolve(process.cwd(), 'tests/fixtures/logs', `${name}.txt`), 'utf8')

const golden = (name: string): { codeText: string } =>
  JSON.parse(readFileSync(resolve(process.cwd(), 'tests/golden', `${name}.json`), 'utf8')) as {
    codeText: string
  }

const defaultOptions: RenderOptions = {
  viewTime: true,
  viewCode: false,
  viewOB: false,
  viewCommand: false,
  viewImage: false,
}

const fixtureNames = ['oliva', 'suhui', 'tower', 'qq-pc', 'self', 'qq-pc-new']

describe('transformEntries', () => {
  it('filters field-out, commands and CQ codes by default', () => {
    const parsed = parseLog(fixture('oliva'))
    const entries = transformEntries(parsed.entries, parsed.players, defaultOptions)

    expect(entries.map((entry) => entry.content)).toEqual([
      '大家好，开团了。  ',
      '第一行  ',
      '第二行  ',
    ])
  })

  it('keeps field-out and commands when enabled', () => {
    const parsed = parseLog(fixture('oliva'))
    const entries = transformEntries(parsed.entries, parsed.players, {
      ...defaultOptions,
      viewOB: true,
      viewCommand: true,
    })

    expect(entries.map((entry) => entry.content)).toContain('场外吐槽  ')
    expect(entries.map((entry) => entry.content)).toContain('.ra 力量  ')
  })

  it('replaces image codes and marks image-only rows as noDoc', () => {
    const parsed = parseLog(fixture('oliva'))
    const entries = transformEntries(parsed.entries, parsed.players, {
      ...defaultOptions,
      viewCode: true,
      viewImage: true,
    })

    const imageEntry = entries.find((entry) => entry.content.includes('suitableImage'))
    expect(imageEntry?.noDoc).toBe(true)
    expect(imageEntry?.content).toContain("data-original='https://example.com/a.png'")
  })
})

describe('renderBBCode / golden samples', () => {
  for (const name of fixtureNames) {
    it(`matches the legacy BBCode output: ${name}`, () => {
      const parsed = parseLog(fixture(name))
      const entries = transformEntries(parsed.entries, parsed.players, defaultOptions)

      expect(renderBBCode(entries, parsed.players, true)).toBe(golden(name).codeText)
    })
  }
})
