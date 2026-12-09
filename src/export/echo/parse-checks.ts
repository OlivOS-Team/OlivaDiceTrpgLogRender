import type { EchoDice } from './types'

interface Roll {
  expr: string
  dicemax: number
  check: number | null
  face: number
}

// 青果默认模板（msgCustom.py）中的检定文本。
const RAV_PATTERN =
  /\[([^[\]]+)\]与\[([^[\]]+)\]进行技能\[([^[\]]+)\]和技能\[([^[\]]+)\]的对抗[:：]\s*([\s\S]*)$/
const TEAM_SAN_PATTERN = /小队\[([^[\]]+)\]进行理智检定[:：]\s*([\s\S]*)$/
const TEAM_SKILL_PATTERN = /小队\[([^[\]]+)\]进行技能\[([^[\]]+)\]检定[:：]\s*([\s\S]*)$/
const SAN_PATTERN = /\[([^[\]]+)\]进行理智检定\[([^[\]]+)\][:：]\s*([\s\S]*)$/
const SKILL_PATTERN = /\[([^[\]]+)\]进行技能\[([^[\]]+)\](成长)?检定[:：]\s*([\s\S]*)$/
const NORMAL_ROLL_PATTERN = /\[([^[\]]+)\](?:由于\[[^[\]]+\])?掷骰[:：]\s*([\s\S]*)$/

// 兼容 D100、1D100、B1/P1 奖励惩罚骰，以及带详情的 B1=3=21/50。
const ROLL_PATTERN = /([A-Z]?\d*D\d+|[BP]\d+)(?:\s*=\s*[^=\s/]*)*\s*=\s*(\d+)(?:\s*\/\s*(\d+))?/i

const TEAM_MEMBER_LINE = /^\s*\d+\.\s*(.+)[:：]\s*(.+)$/
const RAV_RESULT_LINE = /^\[([^[\]]+)\][:：]\s*(.+)$/

function parseRoll(text: string): Roll | null {
  const match = ROLL_PATTERN.exec(text)
  if (!match) return null

  const expr = match[1]
  const face = Number(match[2])
  const check = match[3] === undefined ? null : Number(match[3])
  const dice = /(\d*)D(\d+)/i.exec(expr)
  const dicemax = dice ? Number(dice[2]) : 100

  return { expr, dicemax, check, face }
}

function parseThreshold(raw: string): number | null {
  const match = /(\d+)/.exec(raw)
  return match ? Number(match[1]) : null
}

function splitSkill(raw: string): { name: string; value: number | null } {
  const trimmed = raw.trim()
  const separator = Math.max(trimmed.lastIndexOf(':'), trimmed.lastIndexOf('：'))

  if (separator >= 0) {
    const name = trimmed.slice(0, separator).trim()
    return {
      name: name || '技能',
      value: parseThreshold(trimmed.slice(separator + 1)),
    }
  }

  return { name: '技能', value: parseThreshold(trimmed) }
}

function firstResultLine(text: string): string {
  return text.split('\n').find((line) => line.trim().length > 0) ?? ''
}

function cleanMember(raw: string): string {
  return raw.replace(/\([^)]*\)/g, '').trim()
}

function makeDice(name: string, skill: string, fallbackCheck: number | null, roll: Roll): EchoDice {
  return {
    content: `${name}-${skill}`,
    dicemax: roll.dicemax,
    check: roll.check ?? fallbackCheck,
    face: roll.face,
  }
}

function parseRav(match: RegExpExecArray): EchoDice[] {
  const firstName = match[1]
  const secondName = match[2]
  const firstSkill = match[3]
  const secondSkill = match[4]
  const results: Array<{ name: string; roll: Roll }> = []

  for (const line of match[5].split('\n')) {
    const parsed = RAV_RESULT_LINE.exec(line.trim())
    if (!parsed) continue

    const roll = parseRoll(parsed[2])
    if (!roll) continue

    results.push({
      name: parsed[1] || (results.length === 0 ? firstName : secondName),
      roll,
    })
    if (results.length === 2) break
  }

  if (results.length !== 2) return []

  return [
    makeDice(results[0].name, firstSkill, null, results[0].roll),
    makeDice(results[1].name, secondSkill, null, results[1].roll),
  ]
}

function parseTeamSkill(match: RegExpExecArray): EchoDice[] {
  const skill = match[2]
  const dice: EchoDice[] = []

  for (const line of match[3].split('\n')) {
    const parsed = TEAM_MEMBER_LINE.exec(line)
    if (!parsed) continue

    const member = cleanMember(parsed[1])
    const roll = parseRoll(parsed[2])
    if (!member || !roll) continue

    dice.push(makeDice(member, skill, null, roll))
  }

  return dice
}

function parseTeamSan(match: RegExpExecArray): EchoDice[] {
  const dice: EchoDice[] = []

  for (const line of match[2].split('\n')) {
    const parsed = TEAM_MEMBER_LINE.exec(line)
    if (!parsed) continue

    const member = cleanMember(parsed[1])
    const roll = parseRoll(parsed[2])
    if (!member || !roll) continue

    const san = /\(SAN[:：]\s*(\d+)\)/i.exec(parsed[1])
    dice.push(makeDice(member, 'SAN', san ? Number(san[1]) : null, roll))
  }

  return dice
}

function parseSan(match: RegExpExecArray): EchoDice[] {
  const roll = parseRoll(firstResultLine(match[3]))
  if (!roll) return []

  return [makeDice(match[1], 'SAN', parseThreshold(match[2]), roll)]
}

function parseSkill(match: RegExpExecArray): EchoDice[] {
  const skill = splitSkill(match[2])
  const roll = parseRoll(firstResultLine(match[4]))
  if (!roll) return []

  return [makeDice(match[1], `${skill.name}${match[3] ? '成长' : ''}`, skill.value, roll)]
}

function parseNormalRoll(match: RegExpExecArray): EchoDice[] {
  const roll = parseRoll(firstResultLine(match[2]))
  if (!roll) return []

  return [makeDice(match[1], roll.expr, null, roll)]
}

/**
 * 从一条青果日志消息中提取检定动画数据。
 * 解析失败时返回空数组，由调用方保留原文。
 */
export function parseEchoChecks(content: string): EchoDice[] {
  const rav = RAV_PATTERN.exec(content)
  if (rav) {
    const dice = parseRav(rav)
    if (dice.length > 0) return dice
  }

  const teamSan = TEAM_SAN_PATTERN.exec(content)
  if (teamSan) {
    const dice = parseTeamSan(teamSan)
    if (dice.length > 0) return dice
  }

  const teamSkill = TEAM_SKILL_PATTERN.exec(content)
  if (teamSkill) {
    const dice = parseTeamSkill(teamSkill)
    if (dice.length > 0) return dice
  }

  const san = SAN_PATTERN.exec(content)
  if (san) {
    const dice = parseSan(san)
    if (dice.length > 0) return dice
  }

  const skill = SKILL_PATTERN.exec(content)
  if (skill) {
    const dice = parseSkill(skill)
    if (dice.length > 0) return dice
  }

  const normal = NORMAL_ROLL_PATTERN.exec(content)
  if (normal) {
    const dice = parseNormalRoll(normal)
    if (dice.length > 0) return dice
  }

  return []
}
