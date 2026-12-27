// 生活联动小任务（学科交叉的第三种形式）：
// - BreakfastBonus：根据早餐餐盘里真实选中的食物出数数 / 分类题；
// - ToyChallenge：按玩具分类出一道整理挑战题。
// 均为可选加分项：不阻断主流程，首次答对记录一颗联动星星（extras 持久化）。

import { useMemo, useState } from 'react'
import { findFood, type FoodItem } from '../data/meals'
import { TOYS, TOY_CATEGORY_LABEL, type ToyCategory, type ToyItem } from '../data/toys'
import './bonus.css'

/* ---------------- 早餐小问号 ---------------- */

const BREAKFAST_EMOJI: Record<string, string> = {
  milk: '🥛',
  bread: '🍞',
  egg: '🍳',
  strawberry: '🍓',
  cereal: '🥣',
  orange_juice: '🧃',
  pancake: '🥞',
  banana: '🍌',
}

interface BreakfastQuestion {
  prompt: string
  answer: number
  emojis: string[]
  choices: number[]
}

function makeBreakfastQuestion(plate: string[]): BreakfastQuestion | null {
  const foods = plate
    .map((id) => findFood(id))
    .filter((f): f is FoodItem => !!f && f.meal === 'breakfast')
  if (foods.length < 2) return null

  const fruitDrink = foods.filter((f) => f.group === 'fruit' || f.group === 'drink')
  const askGroup = fruitDrink.length >= 1
  const answer = askGroup ? fruitDrink.length : foods.length
  const emojis = (askGroup ? fruitDrink : foods).map((f) => BREAKFAST_EMOJI[f.id] ?? '🍽️')

  const set = new Set<number>([answer])
  for (const n of [answer - 1, answer + 1, answer + 2, answer - 2]) {
    if (n >= 1 && n <= 6 && set.size < 3) set.add(n)
  }
  let k = 1
  while (set.size < 3) {
    set.add(k)
    k += 1
  }
  return { prompt: '早餐小问号：餐盘里的水果和饮品一共有几个？', answer, emojis, choices: [...set] }
}

export function BreakfastBonus({
  plate,
  solved,
  onSolve,
}: {
  plate: string[]
  solved: boolean
  onSolve: () => void
}) {
  const q = useMemo(() => makeBreakfastQuestion(plate), [plate])
  const [picked, setPicked] = useState<number | null>(null)
  const [wrong, setWrong] = useState<number | null>(null)
  const done = solved || picked === q?.answer

  if (!q) {
    return (
      <section className="bonus-card is-empty" aria-hidden="true">
        <span className="bonus-badge">🌟 早餐小问号</span>
        <p className="bonus-hint">先选 2 样以上食物，就会出现一道数数小题哦～</p>
      </section>
    )
  }

  return (
    <section className={`bonus-card${done ? ' solved' : ''}`}>
      <div className="bonus-head">
        <span className="bonus-badge">🌟 早餐小问号</span>
        {done && <span className="bonus-done-tag">✓ 观察小达人</span>}
      </div>
      {done ? (
        <p className="bonus-done-text">
          {q.emojis.join(' ')} 一共有 <strong>{q.answer}</strong> 个，数得真清楚！
        </p>
      ) : (
        <>
          <p className="bonus-q">{q.prompt}</p>
          <div className="bonus-emojis" aria-hidden="true">
            {q.emojis.map((e, i) => (
              <span key={i}>{e}</span>
            ))}
          </div>
          <div className="bonus-choices" role="group" aria-label="数量选项">
            {q.choices.map((n) => (
              <button
                key={n}
                type="button"
                className={`bonus-num${picked === n ? ' picked' : ''}${wrong === n ? ' wrong' : ''}`}
                onClick={() => {
                  if (n === q.answer) {
                    setPicked(n)
                    setWrong(null)
                    onSolve()
                  } else {
                    setWrong(n)
                  }
                }}
              >
                {n}
              </button>
            ))}
          </div>
          {wrong !== null && <p className="bonus-wrong" role="alert">再对着餐盘数一数～</p>}
        </>
      )}
    </section>
  )
}

/* ---------------- 玩具整理小挑战 ---------------- */

interface ToyChallengeQuestion {
  target: ToyCategory
  options: ToyItem[]
  answerId: string
}

function buildToyChallenge(): ToyChallengeQuestion {
  const cats = Object.keys(TOY_CATEGORY_LABEL) as ToyCategory[]
  const target = cats[Math.floor(Math.random() * cats.length)]
  const correct = TOYS.find((t) => t.category === target) ?? TOYS[0]
  const others = cats.filter((c) => c !== target)
  const wrongCats = [...others].sort(() => Math.random() - 0.5).slice(0, 2)
  const wrongToys = wrongCats
    .map((c) => TOYS.find((t) => t.category === c))
    .filter((t): t is ToyItem => !!t)
  const options = [correct, ...wrongToys].sort(() => Math.random() - 0.5)
  return { target, options, answerId: correct.id }
}

export function ToyChallenge({ solved, onSolve }: { solved: boolean; onSolve: () => void }) {
  const q = useMemo(buildToyChallenge, [])
  const [picked, setPicked] = useState<string | null>(null)
  const [wrongId, setWrongId] = useState<string | null>(null)
  const done = solved || picked === q.answerId

  return (
    <section className={`bonus-card toy-bonus${done ? ' solved' : ''}`}>
      <div className="bonus-head">
        <span className="bonus-badge">🧺 整理小挑战</span>
        {done && <span className="bonus-done-tag">✓ 整理小能手</span>}
      </div>
      {done ? (
        <p className="bonus-done-text">
          太棒啦！你已经认识「{TOY_CATEGORY_LABEL[q.target]}」啦，玩具们都回到自己的家～
        </p>
      ) : (
        <>
          <p className="bonus-q">
            哪一个是「<strong>{TOY_CATEGORY_LABEL[q.target]}</strong>」？点一点它！
          </p>
          <div className="bonus-toy-choices" role="group" aria-label="玩具分类选项">
            {q.options.map((t) => (
              <button
                key={t.id}
                type="button"
                className={`bonus-toy${wrongId === t.id ? ' wrong' : ''}`}
                onClick={() => {
                  if (t.id === q.answerId) {
                    setPicked(t.id)
                    setWrongId(null)
                    onSolve()
                  } else {
                    setWrongId(t.id)
                  }
                }}
              >
                <img src={t.sticker} alt="" draggable={false} />
                <span>{t.name}</span>
              </button>
            ))}
          </div>
          {wrongId && <p className="bonus-wrong" role="alert">再想一想它属于哪一类～</p>}
        </>
      )}
    </section>
  )
}
