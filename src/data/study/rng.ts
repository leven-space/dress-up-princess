// 出题器共享工具：确定性伪随机（按「第 N 天 + 时段」播种，刷新题目稳定）
// 与选项构造（自动打乱、去重、标记正确答案）。

import type { QuizOption, Rng, SpeakLang } from './types'

/** mulberry32：小而稳的确定性随机数生成器 */
export function mulberry32(seed: number): Rng {
  let a = seed >>> 0
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export const randInt = (rng: Rng, min: number, max: number): number =>
  min + Math.floor(rng() * (max - min + 1))

export function pick<T>(rng: Rng, arr: readonly T[]): T {
  return arr[Math.floor(rng() * arr.length)]
}

export function shuffle<T>(rng: Rng, input: readonly T[]): T[] {
  const arr = [...input]
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    ;[arr[i], arr[j]] = [arr[j], arr[i]]
  }
  return arr
}

export interface ChoiceInput {
  label: string
  emoji?: string
  big?: string
  speak?: string
  lang?: SpeakLang
}

export interface BuiltChoice {
  options: QuizOption[]
  answerId: string
}

/** 合并正确项与干扰项 → 去重、打乱、编号，并找回正确选项 id */
export function buildChoice(rng: Rng, correct: ChoiceInput, wrong: ChoiceInput[]): BuiltChoice {
  const seen = new Set<string>()
  const merged = shuffle(rng, [correct, ...wrong]).filter((o) => {
    const key = `${o.big ?? ''}|${o.label}`
    if (seen.has(key)) return false
    seen.add(key)
    return true
  })
  const options: QuizOption[] = merged.map((o, i) => ({ ...o, id: `o${i}` }))
  const answer = options.find(
    (o) => (o.big ?? '') === (correct.big ?? '') && o.label === correct.label,
  )
  return { options, answerId: answer?.id ?? options[0].id }
}

/** 为数字答案生成若干接近的干扰数字（保证范围合法、互不相同且不等于答案） */
export function numberDistractors(
  rng: Rng,
  answer: number,
  count: number,
  min = 0,
  max = 100,
): number[] {
  const set = new Set<number>()
  let guard = 0
  while (set.size < count && guard++ < 80) {
    const span = Math.max(2, Math.round(Math.abs(answer) * 0.35) + 2)
    const d = answer + randInt(rng, 1, span) * (rng() < 0.5 ? -1 : 1)
    if (d !== answer && d >= min && d <= max) set.add(d)
  }
  let up = answer + 1
  let down = answer - 1
  while (set.size < count) {
    if (up <= max && up !== answer) set.add(up)
    up++
    if (set.size >= count) break
    if (down >= min && down !== answer) set.add(down)
    down--
  }
  return [...set].slice(0, count)
}

export const toNumChoices = (nums: number[]): ChoiceInput[] => nums.map((n) => ({ label: String(n), big: String(n) }))
