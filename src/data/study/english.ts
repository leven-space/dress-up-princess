// 英语启蒙题库（6–7 岁 / 大班 → 一年级）：
// 主题词汇（动物 / 颜色 / 水果 / 数字 / 交通 / 问候）+ 26 字母大小写配对。
// 所有题目都有图形或中文支撑，不依赖语音也能作答；语音只做发音增强。

import type { QuizQuestion, Rng } from './types'
import { buildChoice, pick, randInt, shuffle } from './rng'

interface WordEntry {
  word: string
  zh: string
  emoji?: string
}

const ANIMALS: WordEntry[] = [
  { word: 'cat', zh: '小猫', emoji: '🐱' },
  { word: 'dog', zh: '小狗', emoji: '🐶' },
  { word: 'bear', zh: '小熊', emoji: '🐻' },
  { word: 'rabbit', zh: '兔子', emoji: '🐰' },
  { word: 'lion', zh: '狮子', emoji: '🦁' },
  { word: 'monkey', zh: '猴子', emoji: '🐵' },
  { word: 'pig', zh: '小猪', emoji: '🐷' },
  { word: 'panda', zh: '熊猫', emoji: '🐼' },
]

const COLORS: WordEntry[] = [
  { word: 'red', zh: '红色', emoji: '🔴' },
  { word: 'blue', zh: '蓝色', emoji: '🔵' },
  { word: 'yellow', zh: '黄色', emoji: '🟡' },
  { word: 'green', zh: '绿色', emoji: '🟢' },
  { word: 'purple', zh: '紫色', emoji: '🟣' },
  { word: 'orange', zh: '橙色', emoji: '🟠' },
]

const FRUITS: WordEntry[] = [
  { word: 'apple', zh: '苹果', emoji: '🍎' },
  { word: 'banana', zh: '香蕉', emoji: '🍌' },
  { word: 'strawberry', zh: '草莓', emoji: '🍓' },
  { word: 'orange', zh: '橙子', emoji: '🍊' },
  { word: 'grape', zh: '葡萄', emoji: '🍇' },
  { word: 'watermelon', zh: '西瓜', emoji: '🍉' },
]

const NUMBERS: WordEntry[] = [
  { word: 'one', zh: '一', emoji: '1️⃣' },
  { word: 'two', zh: '二', emoji: '2️⃣' },
  { word: 'three', zh: '三', emoji: '3️⃣' },
  { word: 'four', zh: '四', emoji: '4️⃣' },
  { word: 'five', zh: '五', emoji: '5️⃣' },
  { word: 'six', zh: '六', emoji: '6️⃣' },
  { word: 'seven', zh: '七', emoji: '7️⃣' },
  { word: 'eight', zh: '八', emoji: '8️⃣' },
  { word: 'nine', zh: '九', emoji: '9️⃣' },
  { word: 'ten', zh: '十', emoji: '🔟' },
]

const VEHICLES: WordEntry[] = [
  { word: 'car', zh: '小汽车', emoji: '🚗' },
  { word: 'bus', zh: '公共汽车', emoji: '🚌' },
  { word: 'bike', zh: '自行车', emoji: '🚲' },
  { word: 'plane', zh: '飞机', emoji: '✈️' },
  { word: 'train', zh: '火车', emoji: '🚆' },
]

const GREETINGS: WordEntry[] = [
  { word: 'hello', zh: '你好', emoji: '👋' },
  { word: 'goodbye', zh: '再见', emoji: '👋' },
  { word: 'thank you', zh: '谢谢你', emoji: '🙏' },
  { word: 'good morning', zh: '早上好', emoji: '🌅' },
  { word: 'good night', zh: '晚安', emoji: '🌙' },
]

const CATEGORIES: WordEntry[][] = [ANIMALS, COLORS, FRUITS, NUMBERS, VEHICLES, GREETINGS]

const PRAISE_EN = ['Great job!', 'Well done!', 'You did it!', '超级棒！']

/** 图 → 英文单词 */
function makeEmojiToWord(rng: Rng): QuizQuestion {
  const category = pick(rng, CATEGORIES)
  const target = pick(rng, category)
  const others = shuffle(rng, category.filter((w) => w.word !== target.word)).slice(0, 2)
  const { options, answerId } = buildChoice(
    rng,
    { label: target.word, speak: target.word, lang: 'en-US' },
    others.map((w) => ({ label: w.word, speak: w.word, lang: 'en-US' as const })),
  )
  return {
    subject: 'english',
    prompt: `看一看，「${target.zh}」用英语怎么说？`,
    speakText: target.word,
    speakLang: 'en-US',
    visualEmoji: target.emoji,
    options,
    answerId,
    explain: `${target.emoji ?? ''} ${target.zh} 的英语是「${target.word}」。${pick(rng, PRAISE_EN)}`,
  }
}

/** 英文单词 → 中文意思 */
function makeWordToMeaning(rng: Rng): QuizQuestion {
  const category = pick(rng, CATEGORIES)
  const target = pick(rng, category)
  const others = shuffle(rng, category.filter((w) => w.word !== target.word)).slice(0, 2)
  const { options, answerId } = buildChoice(
    rng,
    { label: target.zh, emoji: target.emoji },
    others.map((w) => ({ label: w.zh, emoji: w.emoji })),
  )
  return {
    subject: 'english',
    prompt: `英语「${target.word}」是什么意思？`,
    hint: '点小喇叭可以再听一遍发音',
    speakText: target.word,
    speakLang: 'en-US',
    options,
    answerId,
    explain: `「${target.word}」的意思是「${target.zh}」。${pick(rng, PRAISE_EN)}`,
  }
}

const UPPER = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('')

/** 大写字母 → 小写配对（含字母发音） */
function makeLetterMatch(rng: Rng): QuizQuestion {
  const upper = pick(rng, UPPER)
  const lower = upper.toLowerCase()
  const wrongUpper = shuffle(
    rng,
    UPPER.filter((u) => u !== upper),
  ).slice(0, 2)
  const { options, answerId } = buildChoice(
    rng,
    { label: lower, big: lower },
    wrongUpper.map((u) => ({ label: u.toLowerCase(), big: u.toLowerCase() })),
  )
  return {
    subject: 'english',
    prompt: '找一找大写字母的小写朋友',
    hint: '点小喇叭听字母读音',
    speakText: upper,
    speakLang: 'en-US',
    visualText: upper,
    options,
    answerId,
    explain: `大写 ${upper} 和小写 ${lower} 是同一个字母。`,
  }
}

/** 随机一道英语题 */
export function makeEnglishQuestion(rng: Rng): QuizQuestion {
  const roll = rng()
  if (roll < 0.25) return makeLetterMatch(rng)
  if (roll < 0.62) return makeEmojiToWord(rng)
  return makeWordToMeaning(rng)
}

/** 供融合题复用：随机一个英文数字词（one–ten） */
export function randomEnglishNumber(rng: Rng): WordEntry {
  return NUMBERS[randInt(rng, 0, NUMBERS.length - 1)]
}
