// 题组编排：上午 / 下午各 5 题，数学、英语、融合交叉出现。
// 题目由「第 N 天 + 时段」确定性播种生成：同一天刷新题目稳定，新的一天自动换题。

import type { StudySession } from '../../game/types'
import type { QuizQuestion } from './types'
import { mulberry32 } from './rng'
import {
  makeArithmetic,
  makeClock,
  makeCompare,
  makeCount,
  makePattern,
  makeShape,
  makeTensArithmetic,
} from './math'
import { makeEnglishQuestion } from './english'
import { makeMixedQuestion } from './mixed'

export const QUIZ_LENGTH = 5

/** 生成某一天某时段的固定题组（不含 id，id 由这里统一赋予） */
export function buildQuiz(session: StudySession, day: number): QuizQuestion[] {
  const seed = day * 1013 + (session === 'am' ? 17 : 53)
  const rng = mulberry32(seed)

  const questions: QuizQuestion[] =
    session === 'am'
      ? [
          makeArithmetic(rng, 10), // 1. 数学：10 以内加减
          makeEnglishQuestion(rng), // 2. 英语：字母 / 主题词
          makeCount(rng), // 3. 数学：数一数
          makeEnglishQuestion(rng), // 4. 英语：换一类词
          makeMixedQuestion(rng), // 5. 交叉：英文数词 / 分类计数
        ]
      : [
          rng() < 0.55 ? makeArithmetic(rng, 20) : makeTensArithmetic(rng), // 1. 数学进阶
          makeMixedQuestion(rng), // 2. 交叉融合
          makeCompare(rng, 20), // 3. 数学：比大小
          makeEnglishQuestion(rng), // 4. 英语
          rng() < 0.5 ? makePattern(rng) : rng() < 0.5 ? makeClock(rng) : makeShape(rng), // 5. 规律 / 钟表 / 图形
        ]

  return questions.map((q, i) => ({ ...q, id: `${session}-d${day}-q${i}` }))
}
