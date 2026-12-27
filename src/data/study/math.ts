// 数学思维出题器（6–7 岁 / 大班 → 一年级）：
// 10/20/100 以内加减、数数、比大小、规律、图形、钟表。
// 全部为纯函数 + 确定性随机，答案由算式直接计算，杜绝题库答案错误。

import type { QuizQuestion, Rng } from './types'
import { buildChoice, numberDistractors, pick, randInt, shuffle, toNumChoices } from './rng'

const PRAISE = ['真棒！', '太厉害啦！', '答对啦，给你一颗小星星！', '小数学家就是你！']

const praise = (rng: Rng, extra?: string) => `${pick(rng, PRAISE)}${extra ? ` ${extra}` : ''}`

/** 加减法：max 控制数值范围（10 / 20 / 100） */
export function makeArithmetic(rng: Rng, max: number): QuizQuestion {
  const isAdd = rng() < 0.5
  if (isAdd) {
    const a = randInt(rng, 1, Math.min(20, max - 1))
    const b = randInt(rng, 1, Math.max(1, max - a))
    const ans = a + b
    const { options, answerId } = buildChoice(
      rng,
      { label: String(ans), big: String(ans) },
      toNumChoices(numberDistractors(rng, ans, 2, 0, max + 2)),
    )
    return {
      subject: 'math',
      prompt: `算一算：${a} + ${b} = ？`,
      hint: '可以在心里数小手指哦',
      options,
      answerId,
      explain: praise(rng, `${a} 加 ${b} 等于 ${ans}。`),
    }
  }
  const a = randInt(rng, 2, Math.min(max, 20))
  const b = randInt(rng, 1, a - 1)
  const ans = a - b
  const { options, answerId } = buildChoice(
    rng,
    { label: String(ans), big: String(ans) },
    toNumChoices(numberDistractors(rng, ans, 2, 0, max)),
  )
  return {
    subject: 'math',
    prompt: `算一算：${a} − ${b} = ？`,
    hint: '从总数里拿走一部分',
    options,
    answerId,
    explain: praise(rng, `${a} 减 ${b} 等于 ${ans}。`),
  }
}

const COUNT_ITEMS = ['🍎', '🍓', '🍌', '🐻', '⭐', '🌸', '🐟', '🎈']

/** 数数：一排 emoji 数数量（1–10） */
export function makeCount(rng: Rng): QuizQuestion {
  const n = randInt(rng, 2, 10)
  const item = pick(rng, COUNT_ITEMS)
  const { options, answerId } = buildChoice(
    rng,
    { label: String(n), big: String(n) },
    toNumChoices(numberDistractors(rng, n, 2, 1, 12)),
  )
  return {
    subject: 'math',
    prompt: '数一数，一共有几个？',
    visualEmojis: Array.from({ length: n }, () => item),
    options,
    answerId,
    explain: praise(rng, `一共有 ${n} 个${item}。`),
  }
}

/** 比大小：选出更大的数（3 个选项） */
export function makeCompare(rng: Rng, max = 20): QuizQuestion {
  const a = randInt(rng, 1, max)
  let b = randInt(rng, 1, max)
  while (b === a) b = randInt(rng, 1, max)
  let c = randInt(rng, 1, max)
  while (c === a || c === b) c = randInt(rng, 1, max)
  const nums = [a, b, c]
  const ans = Math.max(...nums)
  const wrong = nums.filter((n) => n !== ans).map((n) => ({ label: String(n), big: String(n) }))
  const { options, answerId } = buildChoice(
    rng,
    { label: String(ans), big: String(ans) },
    wrong,
  )
  return {
    subject: 'math',
    prompt: '看一看，哪个数字最大？',
    options,
    answerId,
    explain: praise(rng, `${ans} 是这三个数里最大的。`),
  }
}

const PATTERN_POOL = ['🍎', '🍌', '🍓', '⭐', '🌸', '🐻', '🎈']

/** 找规律：重复单元出现两遍后猜下一个 */
export function makePattern(rng: Rng): QuizQuestion {
  const kind = pick(rng, ['ab', 'aab', 'abb'] as const)
  const A = pick(rng, PATTERN_POOL)
  const B = pick(rng, PATTERN_POOL.filter((e) => e !== A))
  const unit = kind === 'ab' ? [A, B] : kind === 'aab' ? [A, A, B] : [A, B, B]
  const seq = [...unit, ...unit]
  const answer = unit[0] // 两遍完整单元后，下一个是新单元的开头 A
  const wrongPool = PATTERN_POOL.filter((e) => e !== answer)
  const w1 = pick(rng, wrongPool)
  const w2 = pick(rng, wrongPool.filter((e) => e !== w1))
  const { options, answerId } = buildChoice(
    rng,
    { label: answer, emoji: answer },
    [
      { label: w1, emoji: w1 },
      { label: w2, emoji: w2 },
    ],
  )
  return {
    subject: 'math',
    prompt: '找规律，问号处应该放哪一个？',
    visualEmojis: [...seq, '❓'],
    options,
    answerId,
    explain: praise(rng, '这一组图案是按固定顺序重复的。'),
  }
}

const SHAPES = [
  { name: '圆形', emoji: '🔴' },
  { name: '三角形', emoji: '🔺' },
  { name: '正方形', emoji: '🟦' },
  { name: '爱心形', emoji: '❤️' },
  { name: '星星形', emoji: '⭐' },
]

/** 图形认知：找出指定形状（两个干扰项保证互不相同） */
export function makeShape(rng: Rng): QuizQuestion {
  const target = pick(rng, SHAPES)
  const distractors = shuffle(
    rng,
    SHAPES.filter((s) => s.name !== target.name),
  ).slice(0, 2)
  const { options, answerId } = buildChoice(
    rng,
    { label: target.name, emoji: target.emoji },
    distractors.map((s) => ({ label: s.name, emoji: s.emoji })),
  )
  return {
    subject: 'math',
    prompt: `找一找，哪个是「${target.name}」？`,
    options,
    answerId,
    explain: praise(rng, `${target.emoji} 就是${target.name}。`),
  }
}

const CLOCK_EMOJI = Array.from({ length: 12 }, (_, i) => String.fromCodePoint(0x1f550 + i))

/** 100 以内整十数加减（一年级进阶，如 30 + 20、70 − 40） */
export function makeTensArithmetic(rng: Rng): QuizQuestion {
  const a = randInt(rng, 1, 8) * 10
  const isAdd = rng() < 0.5
  let expr: string
  let ans: number
  if (isAdd) {
    const b = randInt(rng, 1, 10 - a / 10) * 10
    ans = a + b
    expr = `${a} + ${b}`
  } else {
    const b = randInt(rng, 1, a / 10 - 1) * 10
    ans = a - b
    expr = `${a} − ${b}`
  }
  const { options, answerId } = buildChoice(
    rng,
    { label: String(ans), big: String(ans) },
    toNumChoices(numberDistractors(rng, ans, 2, 0, 100)),
  )
  return {
    subject: 'math',
    prompt: `算一算：${expr} = ？`,
    hint: '可以先想成几个十加减几个十',
    options,
    answerId,
    explain: praise(rng, `${expr} = ${ans}。`),
  }
}

/** 认识钟表：整点 */
export function makeClock(rng: Rng): QuizQuestion {
  const hour = randInt(rng, 1, 12)
  const emoji = CLOCK_EMOJI[(hour - 1) % 12]
  const wrongHours = numberDistractors(rng, hour, 2, 1, 12)
  const { options, answerId } = buildChoice(
    rng,
    { label: `${hour} 点`, big: `${hour}` },
    wrongHours.map((h) => ({ label: `${h} 点`, big: String(h) })),
  )
  return {
    subject: 'math',
    prompt: '看一看小钟表，现在是几点？',
    visualEmoji: emoji,
    options,
    answerId,
    explain: praise(rng, `分针指向 12、时针指向 ${hour}，就是 ${hour} 点整。`),
  }
}
