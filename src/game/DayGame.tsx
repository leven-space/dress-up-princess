// 「小公主的一天」游戏外壳：10 段流程状态机 + 左侧舞台（行程条 + ActivityStage）+ 右侧情境面板 + 庆典弹层。
import { useEffect, useReducer, useRef, useState } from 'react'
import type { Category, Selection } from '../data/items'
import { findModelGen, findScene } from '../data/registry'
import { ACTIVITIES } from '../data/activities'
import { findToy } from '../data/toys'
import { QUIZ_LENGTH } from '../data/study/quiz'
import ActivityStage from '../components/activity/ActivityStage'
import JourneyBar from './JourneyBar'
import DressPanel from './DressPanel'
import MealPlanner from './MealPlanner'
import ToyPanel from './ToyPanel'
import WashPanel from './WashPanel'
import StudyPanel from './StudyPanel'
import { BreakfastBonus, ToyChallenge } from './BonusQuiz'
import CelebrationModal from './CelebrationModal'
import {
  bubbleForState,
  dayReducer,
  isNightDone,
  isRestDone,
  loadDayState,
  saveDayState,
} from './dayMachine'
import {
  PHASE_LABEL,
  ROOM_BY_PHASE,
  type DayPhase,
  type StudySession,
  type WashSession,
} from './types'
import './game.css'

export interface DayGameProps {
  selection: Selection
  onToggleItem: (id: string) => void
  model: string
  onSelectModel: (id: string) => void
  onCreateModel: () => void
  onDeleteModel: (id: string) => void
  onDeleteItem?: (id: string) => void
  devMode: boolean
}

const EAT_MS = 2200
const TOY_MS = 1800
const CELEBRATE_DELAY_MS = 1400
const NUDGE_MS = 2200

const REVISIT_DESC: Record<DayPhase, string> = {
  'morning-dress': '起床换装：叫醒小公主，给她换上漂亮的衣服。',
  'morning-wash': '晨起洗漱：跟着小卡片洗手、刷牙、洗脸、梳头，再答对卫生小问答。',
  breakfast: '早餐时间：把喜欢的食物摆到餐桌上，还可以挑战早餐小问号。',
  'study-am': '上午学习：完成 5 道数学、英语和学科交叉小题。',
  play: '玩具屋：陪小公主玩喜欢的玩具，再试试整理小挑战。',
  lunch: '午餐时间：摆好午餐，开饭啦。',
  rest: '午休时间：让小公主上床睡觉，再关掉小灯。',
  'study-pm': '下午学习：挑战稍难一点的数学与融合小题。',
  'evening-wash': '睡前洗漱：把牙齿四个区域刷干净，再洗脸洗脚。',
  'night-sleep': '夜间入睡：让小公主上床，关掉小灯，晚安好梦。',
}

export default function DayGame({
  selection,
  onToggleItem,
  model,
  onSelectModel,
  onCreateModel,
  onDeleteModel,
  onDeleteItem,
  devMode,
}: DayGameProps) {
  const [state, dispatch] = useReducer(dayReducer, undefined, loadDayState)
  const [activeCategory, setActiveCategory] = useState<Category>('hair')
  // 回跳重温：非 null 时舞台展示被重温的过去阶段，只读不影响主进度
  const [revisit, setRevisit] = useState<DayPhase | null>(null)
  const [revisitLamp, setRevisitLamp] = useState(true)
  const [celebrating, setCelebrating] = useState(false)
  // 起床阶段没叫醒就点 CTA 的提示计数（>0 且仍在睡觉时显示）
  const [nudge, setNudge] = useState(0)

  const eatTimerRef = useRef<number | null>(null)
  const toyTimerRef = useRef<number | null>(null)
  const nudgeTimerRef = useRef<number | null>(null)
  // 阶段推进冷却：防止小朋友连点两下 CTA 一下跳过整个阶段
  const lastAdvanceRef = useRef(0)

  // 状态变化即写入本地存档
  useEffect(() => {
    saveDayState(state)
  }, [state])

  // 阶段 / 天数切换或组件卸载时清理进行中的用餐 / 玩耍计时器，避免旧计时器串到下一阶段
  useEffect(() => {
    return () => {
      if (eatTimerRef.current !== null) {
        window.clearTimeout(eatTimerRef.current)
        eatTimerRef.current = null
      }
      if (toyTimerRef.current !== null) {
        window.clearTimeout(toyTimerRef.current)
        toyTimerRef.current = null
      }
    }
  }, [state.phase, state.day])

  // 提示计时器在卸载时清理
  useEffect(() => {
    return () => {
      if (nudgeTimerRef.current !== null) {
        window.clearTimeout(nudgeTimerRef.current)
        nudgeTimerRef.current = null
      }
    }
  }, [])

  // 被叫醒后清掉「先叫小公主起床吧」提示
  useEffect(() => {
    if (!state.sleeping) setNudge(0)
  }, [state.sleeping])

  const restDone = isRestDone(state)
  const nightDone = isNightDone(state)

  // 夜间入睡完成（躺在床上 + 关灯）后延迟弹出庆典；条件被破坏时取消定时器
  useEffect(() => {
    if (!nightDone) {
      setCelebrating(false)
      return
    }
    if (celebrating) return
    const timer = window.setTimeout(() => setCelebrating(true), CELEBRATE_DELAY_MS)
    return () => window.clearTimeout(timer)
  }, [nightDone, celebrating])

  const clearEatTimer = () => {
    if (eatTimerRef.current !== null) {
      window.clearTimeout(eatTimerRef.current)
      eatTimerRef.current = null
    }
  }

  const clearToyTimer = () => {
    if (toyTimerRef.current !== null) {
      window.clearTimeout(toyTimerRef.current)
      toyTimerRef.current = null
    }
  }

  const handleAdvance = () => {
    if (revisit) return
    const now = Date.now()
    if (now - lastAdvanceRef.current < 400) return
    lastAdvanceRef.current = now
    clearEatTimer()
    clearToyTimer()
    dispatch({ type: 'ADVANCE' })
  }

  const handleMorningNext = () => {
    if (revisit) return
    if (state.sleeping) {
      setNudge((n) => n + 1)
      if (nudgeTimerRef.current !== null) window.clearTimeout(nudgeTimerRef.current)
      nudgeTimerRef.current = window.setTimeout(() => {
        nudgeTimerRef.current = null
        setNudge(0)
      }, NUDGE_MS)
      return
    }
    handleAdvance()
  }

  const handleEatStart = () => {
    if (revisit) return
    if (state.phase !== 'breakfast' && state.phase !== 'lunch') return
    if (state.eating || state.mealDone || state.plate.length === 0) return
    if (eatTimerRef.current !== null) return
    dispatch({ type: 'EAT_START' })
    eatTimerRef.current = window.setTimeout(() => {
      eatTimerRef.current = null
      dispatch({ type: 'EAT_FINISH' })
    }, EAT_MS)
  }

  const handleToyPlay = (id: string) => {
    if (revisit) return
    if (state.phase !== 'play' || state.playingToy) return
    if (toyTimerRef.current !== null) return
    if (!findToy(id)) return
    dispatch({ type: 'TOY_PLAY', id })
    toyTimerRef.current = window.setTimeout(() => {
      toyTimerRef.current = null
      dispatch({ type: 'TOY_FINISH' })
    }, TOY_MS)
  }

  const handleRevisit = (p: DayPhase) => {
    if (p === state.phase) {
      setRevisit(null)
      return
    }
    if (nightDone) return
    setRevisit(p)
    setRevisitLamp(true)
  }

  const handleExitRevisit = () => setRevisit(null)

  const handleNewDay = () => {
    clearEatTimer()
    clearToyTimer()
    setRevisit(null)
    setRevisitLamp(true)
    setCelebrating(false)
    dispatch({ type: 'NEW_DAY' })
  }

  const handleWake = () => {
    if (!revisit) dispatch({ type: 'WAKE' })
  }

  const handleSleep = () => {
    if (!revisit) dispatch({ type: 'SLEEP' })
  }

  const handleLampToggle = () => {
    if (revisit) setRevisitLamp((v) => !v)
    else dispatch({ type: 'LAMP_TOGGLE' })
  }

  const handleFoodRemove = (id: string) => {
    if (!revisit) dispatch({ type: 'FOOD_TOGGLE', id })
  }

  const stagePhase: DayPhase = revisit ?? state.phase
  const room = ROOM_BY_PHASE[stagePhase]
  const scene = findScene(room)
  const activity = ACTIVITIES[room]
  const stageModel = findModelGen(model)
  const bubble = revisit ? `正在重温「${PHASE_LABEL[revisit]}」～` : bubbleForState(state)

  // 重温时舞台使用只读快照；正常流程直接映射主状态
  const stageSleeping = revisit ? false : state.sleeping
  const stageEating = revisit ? false : state.eating
  const stageLampOn = revisit ? revisitLamp : state.lampOn
  const stagePlate = revisit ? [] : state.plate
  const stagePlayingToy = revisit ? null : state.playingToy
  const stagePlayedToys = revisit ? (revisit === 'play' ? state.playedToys : []) : state.playedToys

  // 洗漱舞台 FX：仅真实洗漱阶段取当前步骤
  const washSession: WashSession | null =
    state.phase === 'morning-wash' ? 'morning' : state.phase === 'evening-wash' ? 'evening' : null
  const stageWashStep = revisit || !washSession ? null : state.wash[washSession].activeStep

  // 学习时段
  const studySession: StudySession | null =
    state.phase === 'study-am' ? 'am' : state.phase === 'study-pm' ? 'pm' : null

  const dressPanel = (
    <DressPanel
      selection={selection}
      activeCategory={activeCategory}
      onCategoryChange={setActiveCategory}
      onToggleItem={onToggleItem}
      model={model}
      onSelectModel={onSelectModel}
      onCreateModel={onCreateModel}
      onDeleteModel={onDeleteModel}
      onDeleteItem={onDeleteItem}
    />
  )

  return (
    <>
      <main className="app-main day-main">
        <div className="day-left">
          <JourneyBar
            day={state.day}
            phase={state.phase}
            viewingPhase={stagePhase}
            canRevisit={!nightDone && !celebrating}
            onRevisit={handleRevisit}
          />
          <div className="day-stage-wrap">
            <ActivityStage
              key={`${state.phase}-${revisit ?? ''}`}
              scene={scene}
              selection={selection}
              model={stageModel}
              activity={activity}
              sleeping={stageSleeping}
              eating={stageEating}
              lampOn={stageLampOn}
              plateFoods={stagePlate}
              playingToy={stagePlayingToy}
              playedToys={stagePlayedToys}
              bubble={bubble}
              canWake={state.phase === 'morning-dress' && !revisit}
              onWake={handleWake}
              onSleep={handleSleep}
              onLampToggle={handleLampToggle}
              onFoodRemove={handleFoodRemove}
              onToyPlay={handleToyPlay}
              washStep={stageWashStep}
              devMode={devMode}
            />
            {revisit && (
              <button type="button" className="day-return-btn" onClick={handleExitRevisit}>
                回到现在
              </button>
            )}
          </div>
        </div>

        <section className="panel day-panel">
          {revisit ? (
            <div className="day-revisit-panel">
              <div className="day-revisit-badge" aria-hidden="true">
                <span className="day-star" />
              </div>
              <h2>重温「{PHASE_LABEL[revisit]}」</h2>
              <p className="day-revisit-desc">{REVISIT_DESC[revisit]}</p>
              <p className="day-revisit-note">现在只是看看，不会影响今天的进度哦～</p>
              <button type="button" className="day-cta primary" onClick={handleExitRevisit}>
                回到现在
              </button>
            </div>
          ) : state.phase === 'morning-dress' ? (
            <>
              {dressPanel}
              <div className="day-dress-foot">
                {nudge > 0 && state.sleeping && (
                  <p key={nudge} className="day-nudge" role="alert">
                    先叫小公主起床吧～
                  </p>
                )}
                <button type="button" className="day-cta primary" onClick={handleMorningNext}>
                  换好啦，去洗漱
                </button>
              </div>
            </>
          ) : washSession ? (
            <WashPanel
              session={washSession}
              day={state.day}
              wash={state.wash[washSession]}
              onStep={(step) => dispatch({ type: 'WASH_STEP', session: washSession, step })}
              onBrushProgress={(zone, value) =>
                dispatch({ type: 'WASH_BRUSH_PROGRESS', session: washSession, zone, value })
              }
              onHabitSolved={() => dispatch({ type: 'WASH_HABIT_SOLVED', session: washSession })}
              onNext={handleAdvance}
            />
          ) : state.phase === 'breakfast' || state.phase === 'lunch' ? (
            <MealPlanner
              kind={state.phase}
              plate={state.plate}
              eating={state.eating}
              mealDone={state.mealDone}
              mealBalanced={state.mealBalanced}
              onToggleFood={(id) => dispatch({ type: 'FOOD_TOGGLE', id })}
              onEatStart={handleEatStart}
              onNext={handleAdvance}
              bonus={
                state.phase === 'breakfast' && !state.mealDone ? (
                  <BreakfastBonus
                    plate={state.plate}
                    solved={state.extras.breakfastStar}
                    onSolve={() => dispatch({ type: 'EXTRA_STAR', kind: 'breakfast' })}
                  />
                ) : undefined
              }
            />
          ) : studySession ? (
            <StudyPanel
              session={studySession}
              day={state.day}
              progress={state.study[studySession]}
              onAnswer={(questionId, firstTry) =>
                dispatch({ type: 'STUDY_ANSWER', session: studySession, questionId, firstTry })
              }
              onNext={() =>
                dispatch({ type: 'STUDY_NEXT', session: studySession, length: QUIZ_LENGTH })
              }
              onFinish={handleAdvance}
            />
          ) : state.phase === 'play' ? (
            <ToyPanel
              playedToys={state.playedToys}
              playingToy={state.playingToy}
              onPlayToy={handleToyPlay}
              onNext={handleAdvance}
              challenge={
                <ToyChallenge
                  solved={state.extras.playStar}
                  onSolve={() => dispatch({ type: 'EXTRA_STAR', kind: 'play' })}
                />
              }
            />
          ) : state.phase === 'rest' ? (
            <>
              <div className="day-rest-card">
                <div className="day-rest-title">午休小清单</div>
                <div className={`day-rest-item${state.sleeping ? ' done' : ''}`}>
                  <span className="day-rest-check" aria-hidden="true">
                    ✓
                  </span>
                  <span>让公主上床睡觉</span>
                </div>
                <div className={`day-rest-item${!state.lampOn ? ' done' : ''}`}>
                  <span className="day-rest-check" aria-hidden="true">
                    ✓
                  </span>
                  <span>关灯</span>
                </div>
              </div>
              {restDone ? (
                <div className="day-dress-foot">
                  <button type="button" className="day-cta primary breathe" onClick={handleAdvance}>
                    睡好啦，去下午学习
                  </button>
                </div>
              ) : (
                dressPanel
              )}
            </>
          ) : (
            <div className="day-rest-card day-night-card">
              <div className="day-rest-title">晚安准备</div>
              <div className={`day-rest-item${state.sleeping ? ' done' : ''}`}>
                <span className="day-rest-check" aria-hidden="true">
                  ✓
                </span>
                <span>让公主上床睡觉</span>
              </div>
              <div className={`day-rest-item${!state.lampOn ? ' done' : ''}`}>
                <span className="day-rest-check" aria-hidden="true">
                  ✓
                </span>
                <span>关掉小灯</span>
              </div>
              {nightDone && <p className="day-night-text">晚安，小公主，好梦～</p>}
            </div>
          )}
        </section>
      </main>

      {celebrating && nightDone && (
        <CelebrationModal
          day={state.day}
          toysPlayed={state.playedToys.length}
          studyStars={state.study.am.stars + state.study.pm.stars}
          washCount={
            Number(state.wash.morning.done) + Number(state.wash.evening.done)
          }
          bonusCount={Number(state.extras.breakfastStar) + Number(state.extras.playStar)}
          onNewDay={handleNewDay}
        />
      )}
    </>
  )
}
