// 洗漱面板：步骤轨道 + 当前步骤互动卡（点按 / 刷牙分区）+ 卫生习惯判断题 + 完成 CTA。
// 所有进度写入 dayMachine（可持久化），组件内只保留点按计数等瞬态 UI 状态。

import { useEffect, useMemo, useState } from 'react'
import {
  BRUSH_GOAL,
  BRUSH_TICK,
  BRUSH_ZONES,
  WASH_FLOW,
  WASH_STEPS,
  pickHabit,
} from '../data/wash'
import type { WashSession, WashSessionState, WashStepId } from './types'
import './wash.css'

interface WashPanelProps {
  session: WashSession
  day: number
  wash: WashSessionState
  onStep: (step: WashStepId) => void
  onBrushProgress: (zone: string, value: number) => void
  onHabitSolved: () => void
  onNext: () => void
}

/** 点按类步骤需要点击的次数 */
const TAP_GOAL = 3
const TAP_STEPS: WashStepId[] = ['hands', 'rinse', 'face', 'comb', 'feet']

export default function WashPanel({
  session,
  day,
  wash,
  onStep,
  onBrushProgress,
  onHabitSolved,
  onNext,
}: WashPanelProps) {
  const flow = WASH_FLOW[session]
  const habit = useMemo(() => pickHabit(day, session), [day, session])
  const [taps, setTaps] = useState(0)
  const [habitWrong, setHabitWrong] = useState(false)

  const active = wash.activeStep
  const tapDef = active && TAP_STEPS.includes(active) ? WASH_STEPS[active] : null
  const brushActive = active === 'brush'
  const brushAllClean = BRUSH_ZONES.every(
    (z) => (wash.brushZones[z.id] ?? 0) >= BRUSH_GOAL,
  )

  // 切换步骤时重置点按计数与错误提示
  useEffect(() => {
    setTaps(0)
    setHabitWrong(false)
  }, [active])

  const handleHabitChoice = (choice: boolean) => {
    if (wash.habitSolved) return
    if (choice === habit.answer) {
      setHabitWrong(false)
      onHabitSolved()
    } else {
      setHabitWrong(true)
    }
  }

  const title = session === 'morning' ? '晨起洗漱' : '睡前洗漱'
  const nextLabel = session === 'morning' ? '洗漱好啦，去吃早餐' : '洗漱好啦，去睡觉觉'

  return (
    <div className="day-wash">
      <header className="day-panel-head">
        <h2>{title}</h2>
        <span className="day-plate-count">
          步骤 {wash.doneSteps.length}/{flow.length}
        </span>
      </header>

      {/* 步骤轨道 */}
      <ol className="wash-steps" aria-label="洗漱步骤">
        {flow.map((sid) => {
          const def = WASH_STEPS[sid]
          const done = wash.doneSteps.includes(sid)
          const current = active === sid
          return (
            <li
              key={sid}
              className={`wash-step${done ? ' done' : ''}${current ? ' current' : ''}`}
              aria-current={current ? 'step' : undefined}
            >
              <span className="wash-step-dot" aria-hidden="true">
                {done ? '✓' : def.emoji}
              </span>
              <span className="wash-step-name">{def.name}</span>
            </li>
          )
        })}
      </ol>

      <div className="wash-body">
        {active === null && (
          <section className="wash-card wash-all-done">
            <div className="wash-all-emoji" aria-hidden="true">
              🫧 ✨ 🪥
            </div>
            <p>洗漱步骤全部完成啦，干干净净的小公主！</p>
          </section>
        )}

        {brushActive && (
          <section className="wash-card brush-card">
            <h3 className="wash-card-title">
              <span aria-hidden="true">🪥</span> 上刷刷、下刷刷，四个区域都刷干净
            </h3>
            <div className="brush-grid">
              {BRUSH_ZONES.map((z) => {
                const progress = Math.min(BRUSH_GOAL, wash.brushZones[z.id] ?? 0)
                const clean = progress >= BRUSH_GOAL
                return (
                  <button
                    key={z.id}
                    type="button"
                    className={`brush-zone${clean ? ' clean' : ''}`}
                    onClick={() => onBrushProgress(z.id, progress + BRUSH_TICK)}
                    aria-label={`刷${z.name}，清洁进度 ${progress}%`}
                  >
                    <span className="brush-tooth" aria-hidden="true">
                      {clean ? '✨' : '🦷'}
                    </span>
                    <span className="brush-zone-name">{z.name}</span>
                    <span className="brush-bar" aria-hidden="true">
                      <span className="brush-bar-fill" style={{ width: `${progress}%` }} />
                    </span>
                  </button>
                )
              })}
            </div>
            {brushAllClean ? (
              <button type="button" className="day-cta primary" onClick={() => onStep('brush')}>
                牙齿亮晶晶，下一步 →
              </button>
            ) : (
              <p className="wash-tip" role="status">
                点一点每个小牙齿，把四个区域都刷满小星星～
              </p>
            )}
          </section>
        )}

        {tapDef && (
          <section className="wash-card tap-card">
            <div className={`tap-emoji${taps >= TAP_GOAL ? ' done' : ''}`} aria-hidden="true">
              {tapDef.emoji}
            </div>
            <h3 className="wash-card-title">{tapDef.guide}</h3>
            <div className="tap-dots" aria-hidden="true">
              {Array.from({ length: TAP_GOAL }, (_, i) => (
                <span key={i} className={i < taps ? 'on' : ''} />
              ))}
            </div>
            {taps < TAP_GOAL ? (
              <button type="button" className="wash-big-btn" onClick={() => setTaps((t) => t + 1)}>
                <span aria-hidden="true">{tapDef.emoji}</span> 点一点{tapDef.name}
              </button>
            ) : (
              <button type="button" className="day-cta primary" onClick={() => onStep(tapDef.id)}>
                完成啦，下一步 →
              </button>
            )}
          </section>
        )}

        {/* 卫生习惯小问答 */}
        <section className={`wash-habit${wash.habitSolved ? ' solved' : ''}`}>
          <div className="wash-habit-head">
            <span className="wash-habit-badge">卫生小问答</span>
            <span className="wash-habit-emoji" aria-hidden="true">
              {habit.emoji}
            </span>
          </div>
          <p className="wash-habit-q">{habit.question}</p>
          {wash.habitSolved ? (
            <p className="wash-habit-explain">
              <span className="wash-habit-check" aria-hidden="true">
                ✓
              </span>
              {habit.explain}
            </p>
          ) : (
            <>
              <div className="wash-habit-btns">
                <button
                  type="button"
                  className="wash-judge yes"
                  onClick={() => handleHabitChoice(true)}
                >
                  👍 好习惯
                </button>
                <button
                  type="button"
                  className="wash-judge no"
                  onClick={() => handleHabitChoice(false)}
                >
                  👎 不对哦
                </button>
              </div>
              {habitWrong && (
                <p className="wash-habit-wrong" role="alert">
                  再想一想哦，听听妈妈平时是怎么说的～
                </p>
              )}
            </>
          )}
        </section>
      </div>

      <div className="day-meal-foot">
        {wash.done ? (
          <button type="button" className="day-cta primary breathe" onClick={onNext}>
            {nextLabel}
          </button>
        ) : (
          <>
            <p className="day-meal-tip">跟着步骤做，再答对卫生小问答，就完成啦～</p>
            <button type="button" className="day-cta primary" disabled>
              完成洗漱后继续
            </button>
          </>
        )}
      </div>
    </div>
  )
}
