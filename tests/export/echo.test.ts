import { describe, expect, it } from 'vitest'
import type { Player, ViewEntry } from '../../src/domain/model'
import { buildEchoNames, parseEchoChecks, renderEchoRgl } from '../../src/export/echo'

const player = (id: string, name: string): Player => ({
  id,
  player: name,
  color: '#ffffff',
  visibility: true,
})

const entry = (unique: number, id: string, content: string, noTime = false): ViewEntry => ({
  unique,
  id,
  time: '12:00:00',
  content,
  noTime,
  noDoc: false,
})

const players = {
  p1: player('p1', '张三'),
  p2: player('p2', '李四'),
}

describe('parseEchoChecks', () => {
  it('parses a standard skill check', () => {
    expect(parseEchoChecks('[张三]进行技能[侦查:50]检定: 1D100=21/50 困难成功')).toEqual([
      { content: '张三-侦查', dicemax: 100, check: 50, face: 21 },
    ])
  })

  it('parses a skill check without a skill name', () => {
    expect(parseEchoChecks('[张三]进行技能[50]检定: D100=53/50 失败')).toEqual([
      { content: '张三-技能', dicemax: 100, check: 50, face: 53 },
    ])
  })

  it('uses the threshold in the roll result when a difficulty prefix exists', () => {
    expect(parseEchoChecks('[张三]进行技能[侦查:60]检定: D100=21/30 困难成功')).toEqual([
      { content: '张三-侦查', dicemax: 100, check: 30, face: 21 },
    ])
  })

  it('parses SAN checks from multi-line messages', () => {
    const content = '[张三]进行理智检定[50]:\n1D100=21/50 困难成功\n理智减少3点,当前剩余[47]点'

    expect(parseEchoChecks(content)).toEqual([
      { content: '张三-SAN', dicemax: 100, check: 50, face: 21 },
    ])
  })

  it('parses growth checks', () => {
    expect(parseEchoChecks('[张三]进行技能[侦查:50]成长检定: 1D100=21/50 成功')).toEqual([
      { content: '张三-侦查成长', dicemax: 100, check: 50, face: 21 },
    ])
  })

  it('parses RAV checks', () => {
    const content =
      '[张三]与[李四]进行技能[斗殴]和技能[闪避]的对抗:\n' +
      '[50 - 60]\n' +
      '[张三]: 1D100=53/50 失败\n' +
      '[李四]: 1D100=21/60 困难成功\n' +
      '李四获胜'

    expect(parseEchoChecks(content)).toEqual([
      { content: '张三-斗殴', dicemax: 100, check: 50, face: 53 },
      { content: '李四-闪避', dicemax: 100, check: 60, face: 21 },
    ])
  })

  it('parses team skill checks', () => {
    const content =
      '小队[调查组]进行技能[侦查]检定:\n' +
      '1. 张三: 1D100=53/50 失败\n' +
      '2. 李四: 1D100=21/60 困难成功'

    expect(parseEchoChecks(content)).toEqual([
      { content: '张三-侦查', dicemax: 100, check: 50, face: 53 },
      { content: '李四-侦查', dicemax: 100, check: 60, face: 21 },
    ])
  })

  it('parses team SAN checks and skips SAN change lines', () => {
    const content =
      '小队[调查组]进行理智检定:\n' +
      '1. 张三(SAN:50): 1D100=53/50\n' +
      'SAN: 50 -> 49(损失1点)失败\n' +
      '2. 李四(SAN:60): 1D100=21/60 困难成功'

    expect(parseEchoChecks(content)).toEqual([
      { content: '张三-SAN', dicemax: 100, check: 50, face: 53 },
      { content: '李四-SAN', dicemax: 100, check: 60, face: 21 },
    ])
  })

  it('parses reward and penalty dice', () => {
    expect(parseEchoChecks('[张三]进行技能[侦查:50]检定: B1=3=21/50 困难成功')).toEqual([
      { content: '张三-侦查', dicemax: 100, check: 50, face: 21 },
    ])
    expect(parseEchoChecks('[张三]进行技能[侦查:50]检定: P1=3=53/50 失败')).toEqual([
      { content: '张三-侦查', dicemax: 100, check: 50, face: 53 },
    ])
  })

  it('ignores hidden checks without a result', () => {
    expect(parseEchoChecks('[张三]进行技能[侦查:50]暗检定')).toEqual([])
  })

  it('parses normal rolls as neutral dice', () => {
    expect(parseEchoChecks('[张三]掷骰: D100=45')).toEqual([
      { content: '张三-D100', dicemax: 100, check: null, face: 45 },
    ])
  })

  it('parses normal rolls with a reason', () => {
    expect(parseEchoChecks('[张三]由于[调查]掷骰: D100=45')).toEqual([
      { content: '张三-D100', dicemax: 100, check: null, face: 45 },
    ])
  })
})

describe('buildEchoNames', () => {
  it('sanitizes names and de-duplicates them', () => {
    expect(
      buildEchoNames({
        p1: player('p1', '张三,'),
        p2: player('p2', '张三,'),
      }),
    ).toEqual({ p1: '张三', p2: '张三_2' })
  })
})

describe('renderEchoRgl', () => {
  it('renders dialogue and dice for a skill check', () => {
    const text = renderEchoRgl(
      [entry(1, 'p1', '[张三]进行技能[侦查:50]检定: 1D100=21/50 困难成功')],
      players,
    )

    expect(text).toBe(
      '[张三]:[张三]进行技能[侦查:50]检定: 1D100=21/50 困难成功\n' + '<dice>:(张三-侦查,100,50,21)',
    )
  })

  it('omits voice marks by default', () => {
    expect(renderEchoRgl([entry(1, 'p1', '大家好')], players)).toBe('[张三]:大家好')
  })

  it('adds voice marks to non-check dialogue when enabled', () => {
    expect(renderEchoRgl([entry(1, 'p1', '大家好')], players, true)).toBe('[张三]:大家好{*}')
  })

  it('does not add voice marks to check messages', () => {
    const text = renderEchoRgl(
      [entry(1, 'p1', '[张三]进行技能[侦查:50]检定: 1D100=21/50 困难成功')],
      players,
      true,
    )

    expect(text).not.toContain('{*}')
  })

  it('joins multi-line messages with #', () => {
    const text = renderEchoRgl(
      [
        entry(1, 'p1', '[张三]进行理智检定[50]:'),
        entry(1, 'p1', '1D100=21/50 困难成功', true),
        entry(1, 'p1', '理智减少3点,当前剩余[47]点', true),
      ],
      players,
    )

    expect(text).toContain(
      '[张三]:[张三]进行理智检定[50]:#1D100=21/50 困难成功#理智减少3点,当前剩余[47]点',
    )
    expect(text).toContain('<dice>:(张三-SAN,100,50,21)')
  })

  it('skips command lines', () => {
    expect(renderEchoRgl([entry(1, 'p1', '.ra 侦查')], players)).toBe('')
  })

  it('keeps the original text but omits dice for hidden checks', () => {
    expect(renderEchoRgl([entry(1, 'p1', '[张三]进行技能[侦查:50]暗检定')], players)).toBe(
      '[张三]:[张三]进行技能[侦查:50]暗检定',
    )
  })

  it('limits a single dice line to four entries', () => {
    const content =
      '小队[调查组]进行技能[侦查]检定:\n' +
      '1. A: D100=1/50 成功\n' +
      '2. B: D100=2/50 成功\n' +
      '3. C: D100=3/50 成功\n' +
      '4. D: D100=4/50 成功\n' +
      '5. E: D100=5/50 成功'

    const text = renderEchoRgl([entry(1, 'p1', content)], players)
    const diceLine = text.split('\n').find((line) => line.startsWith('<dice>:'))

    expect(diceLine?.split('),(')).toHaveLength(4)
  })

  it('escapes RGL control characters in dialogue text', () => {
    expect(renderEchoRgl([entry(1, 'p1', '包含 <效果> 和 {音效}')], players)).toBe(
      '[张三]:包含 ＜效果＞ 和 ｛音效｝',
    )
  })
})
