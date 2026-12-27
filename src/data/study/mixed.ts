// 跨学科融合题：数学 × 英语 × 分类统计。
// 一道题同时调用两种能力，体现「学习相互交叉」的设计。

import type { QuizQuestion, Rng } from './types'
import { buildChoice, pick, randInt, shuffle } from './rng'

/** one–ten 英文数字（下标 +1 即数值） */
export const EN_NUMBERS = [
  'one',
  'two',
  'three',
  'four',
  'five',
  'six',
  'seven',
  'eight',
  'nine',
  'ten',
]

/** 英文数字 + 算术：用英文数词表达 10 以内加法结果 */
export function makeEnglishArithmetic(rng: Rng): QuizQuestion {
  const a = randInt(rng, 1, 5)
  const b = randInt(rng, 1, 10 - a)
  const ans = a + b
  const answerWord = EN_NUMBERS[ans - 1]
  const wrongWords = shuffle(
    rng,
    EN_NUMBERS.filter((_, i) => i + 1 !== ans),
  ).slice(0, 2)
  const { options, answerId } = buildChoice(
    rng,
    { label: answerWord, speak: answerWord, lang: 'en-US' },
    wrongWords.map((w) => ({ label: w, speak: w, lang: 'en-US' as const })),
  )
  return {
    subject: 'mixed',
    prompt: `用英语算一算：${EN_NUMBERS[a - 1]} + ${EN_NUMBERS[b - 1]} = ？`,
    hint: `可以先算出 ${a} + ${b} 等于几，再选它的英语单词`,
    speakText: `${EN_NUMBERS[a - 1]} plus ${EN_NUMBERS[b - 1]}`,
    speakLang: 'en-US',
    options,
    answerId,
    explain: `${a} + ${b} = ${ans}，${ans} 的英语是「${answerWord}」。`,
  }
}

/** 英语数词 → 阿拉伯数字（英语 × 数感） */
export function makeEnglishNumberMeaning(rng: Rng): QuizQuestion {
  const n = randInt(rng, 1, 10)
  const word = EN_NUMBERS[n - 1]
  const wrong = shuffle(
    rng,
    [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].filter((x) => x !== n),
  ).slice(0, 2)
  const { options, answerId } = buildChoice(
    rng,
    { label: String(n), big: String(n) },
    wrong.map((x) => ({ label: String(x), big: String(x) })),
  )
  return {
    subject: 'mixed',
    prompt: `英语单词「${word}」表示数字几？`,
    hint: '点小喇叭听一听发音',
    speakText: word,
    speakLang: 'en-US',
    options,
    answerId,
    explain: `「${word}」就是数字 ${n}。`,
  }
}

const SORT_ITEMS = ['🍎', '🍓', '🍌', '⭐', '🐻', '🌸', '🐟', '🎈', '🚗', '📚']

/** 分类计数：两堆物品混在一起，数指定的一种或总数（数学 × 分类） */
export function makeSortCount(rng: Rng): QuizQuestion {
  const A = pick(rng, SORT_ITEMS)
  const B = pick(rng, SORT_ITEMS.filter((e) => e !== A))
  const na = randInt(rng, 1, 5)
  const nb = randInt(rng, 1, 5)
  const askTotal = rng() < 0.4
  const answer = askTotal ? na + nb : na
  const visual = shuffle(rng, [
    ...Array.from({ length: na }, () => A),
    ...Array.from({ length: nb }, () => B),
  ])
  const wrong = shuffle(
    rng,
    [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].filter((x) => x !== answer),
  ).slice(0, 2)
  const { options, answerId } = buildChoice(
    rng,
    { label: String(answer), big: String(answer) },
    wrong.map((x) => ({ label: String(x), big: String(x) })),
  )
  return {
    subject: 'mixed',
    prompt: askTotal ? '数一数，图上一共有几个物品？' : `找一找、数一数，${A} 一共有几个？`,
    hint: askTotal ? '两种物品合起来数' : `只数 ${A}，不要数成 ${B} 哦`,
    visualEmojis: visual,
    options,
    answerId,
    explain: askTotal
      ? `${A} 有 ${na} 个，${B} 有 ${nb} 个，合起来一共 ${answer} 个。`
      : `${A} 一共有 ${na} 个。`,
  }
}

/** 随机一道融合题 */
export function makeMixedQuestion(rng: Rng): QuizQuestion {
  const roll = rng()
  if (roll < 0.38) return makeEnglishArithmetic(rng)
  if (roll < 0.7) return makeEnglishNumberMeaning(rng)
  return makeSortCount(rng)
}
