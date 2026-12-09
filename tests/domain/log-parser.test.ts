import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { crc32 } from '../../src/domain/crc32'
import { parseLog } from '../../src/domain/log-parser'

const fixture = (name: string): string =>
  readFileSync(resolve(process.cwd(), 'tests/fixtures/logs', `${name}.txt`), 'utf8')

const contentsOf = (text: string): string[] => parseLog(text).entries.map((entry) => entry.content)

describe('crc32', () => {
  it('matches the standard CRC32 value', () => {
    expect(crc32('test')).toBe(3632233996)
  })

  it('uses UTF-8 bytes for Chinese text', () => {
    expect(crc32('王五')).toBe(3383680067)
  })
})

describe('parseLog / oliva', () => {
  it('parses players and multi-line entries', () => {
    const result = parseLog(fixture('oliva'))

    expect(Object.keys(result.players)).toEqual(['10001', '10002'])
    expect(result.players['10001']).toMatchObject({
      player: '张三',
      color: '#0080ff',
      visibility: true,
    })
    expect(result.players['10002']).toMatchObject({
      player: '李四',
      color: '#228B22',
    })
    expect(contentsOf(fixture('oliva'))).toEqual([
      '大家好，开团了。',
      '第一行',
      '第二行',
      '(张三) 12:02:00',
      '场外吐槽',
      '.ra 力量',
      '[CQ:image,file=abc.image,url=https://example.com/a.png,subType=1]',
    ])

    const entries = result.entries
    expect(entries.find((entry) => entry.content === '第一行')?.noTime).toBe(false)
    expect(entries.find((entry) => entry.content === '第二行')?.noTime).toBe(true)
  })
})

describe('parseLog / suhui', () => {
  it('parses optional numeric IDs and falls back to crc32', () => {
    const result = parseLog(fixture('suhui'))

    expect(result.players['20002']).toMatchObject({ player: '赵六' })
    expect(result.players[String(crc32('王五'))]).toMatchObject({ player: '王五' })
    expect(contentsOf(fixture('suhui'))).toEqual([
      '溯洄格式第一条。',
      '带 ID 的发言。',
      '第一行',
      '第二行',
    ])
  })
})

describe('parseLog / tower', () => {
  it('keeps the legacy timestamp slicing behaviour', () => {
    const result = parseLog(fixture('tower'))

    expect(result.players[String(crc32('[塔玩家]'))]).toMatchObject({
      player: '[塔玩家]',
    })
    expect(result.players[String(crc32('[塔玩家二]'))]).toMatchObject({
      player: '[塔玩家二]',
    })

    const timedEntry = result.entries.find((entry) => entry.content === '带时间戳的塔格式')
    expect(timedEntry?.time).toBe('2024-01-01 14:00:00.0>  ')
  })
})

describe('parseLog / qq-pc', () => {
  it('parses date-time headers with trailing space', () => {
    const result = parseLog(fixture('qq-pc'))

    expect(result.players['30001']).toMatchObject({ player: '小明' })
    expect(result.players['30002']).toMatchObject({ player: '小红' })
    expect(result.entries[0]?.time).toBe('2024-01-01 15:00:00 ')
    expect(contentsOf(fixture('qq-pc'))).toEqual(['PCQQ第一条。', 'PCQQ第二条。', 'PCQQ第三条。'])
  })
})

describe('parseLog / self', () => {
  it('parses inline content and missing timestamps', () => {
    const result = parseLog(fixture('self'))

    expect(result.players[String(crc32('小明'))]).toMatchObject({ player: '小明' })
    expect(result.players[String(crc32('小红'))]).toMatchObject({ player: '小红' })

    const entries = result.entries
    expect(entries[0]).toMatchObject({ content: '这是染色后的格式', time: '15:00:00' })
    expect(entries[1]).toMatchObject({ content: '没有时间的染色格式', time: undefined })
    // 旧版对行内格式（self）的后续行直接拼接、不补换行，因此第三、四行合并为一条。
    expect(contentsOf(fixture('self'))).toEqual([
      '这是染色后的格式',
      '没有时间的染色格式',
      '多行第一行多行第二行',
    ])
  })
})

describe('parseLog / qq-pc-new', () => {
  it('keeps the legacy format-detection result', () => {
    const result = parseLog(fixture('qq-pc-new'))

    // 旧版探测顺序中，suhui 格式先于 qq-pc-new 命中。
    expect(result.players[String(crc32('小李'))]).toMatchObject({ player: '小李' })
    expect(result.players[String(crc32('小王'))]).toMatchObject({ player: '小王' })
    expect(contentsOf(fixture('qq-pc-new'))).toEqual(['新版 PCQQ 第一条。', '新版 PCQQ 第二条。'])
  })
})
