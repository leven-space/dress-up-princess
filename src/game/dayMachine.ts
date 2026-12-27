// 「小公主的一天」一日流程状态机：纯 reducer + localStorage 持久化 + 舞台引导文案。
// v2：流程扩展为 10 段（新增晨起/睡前洗漱、上午/下午学习、夜间入睡）。
import { findFood, MAX_PLATE } from '../data/meals'
import { findToy, PLAY_GOAL } from '../data/toys'
import { WASH_FLOW, BRUSH_GOAL } from '../data/wash'
import {
  PHASE_ORDER,
  type DayAction,
  type DayPhase,
  type DayState,
  type StudySession,
  type WashSession,
  type WashSessionState,
  type WashState,
  type StudyState,
  type WashStepId,
} from './types'

export const DAY_STORAGE_KEY = 'princess-day-v1'

/* ---------------- 初始状态工厂 ---------------- */

function freshWashSession(activeStep: WashStepId | null): WashSessionState {
  return { doneSteps: [], activeStep, habitSolved: false, brushZones: {}, done: false }
}

function freshWash(): WashState {
  return {
    morning: freshWashSession('hands'),
    evening: freshWashSession('brush'),
  }
}

function freshStudySession() {
  return { index: 0, results: {} as Record<string, 'first' | 'retry'>, stars: 0, done: false }
}

function freshStudy(): StudyState {
  return { am: freshStudySession(), pm: freshStudySession() }
}

export function createInitialDayState(day = 1): DayState {
  return {
    v: 2,
    day,
    phase: 'morning-dress',
    lampOn: false,
    sleeping: true,
    plate: [],
    eating: false,
    mealDone: false,
    mealBalanced: false,
    playedToys: [],
    playingToy: null,
    wash: freshWash(),
    study: freshStudy(),
    extras: { breakfastStar: false, playStar: false },
  }
}

export const INITIAL_DAY_STATE: DayState = createInitialDayState(1)

/* ---------------- 判定 helper ---------------- */

const isMealPhase = (phase: DayPhase): phase is 'breakfast' | 'lunch' =>
  phase === 'breakfast' || phase === 'lunch'

/** 主食 +（荤或素）+（水果或饮品）→ 营养均衡 */
function isBalancedPlate(plate: string[]): boolean {
  let staple = false
  let proteinOrVeg = false
  let fruitOrDrink = false
  for (const id of plate) {
    const food = findFood(id)
    if (!food) continue
    if (food.group === 'staple') staple = true
    else if (food.group === 'protein' || food.group === 'veg') proteinOrVeg = true
    else if (food.group === 'fruit' || food.group === 'drink') fruitOrDrink = true
  }
  return staple && proteinOrVeg && fruitOrDrink
}

/** 午休完成：躺在床上且灯已关掉 */
export const isRestDone = (state: DayState): boolean =>
  state.phase === 'rest' && state.sleeping && !state.lampOn

/** 夜间入睡完成：躺在床上且灯关掉 → 触发全天庆典 */
export const isNightDone = (state: DayState): boolean =>
  state.phase === 'night-sleep' && state.sleeping && !state.lampOn

/** 某一时段洗漱是否完成：该时段全部步骤 + 习惯题答对 */
export function isWashDone(state: DayState, session: WashSession): boolean {
  const ws = state.wash[session]
  return (
    ws.habitSolved && WASH_FLOW[session].every((step) => ws.doneSteps.includes(step)) && ws.done
  )
}

/** 某一时段学习是否完成整套题 */
export function isStudyDone(state: DayState, session: StudySession): boolean {
  return state.study[session].done
}

/** 传给活动舞台的引导气泡文案；null 表示不显示 */
export function bubbleForState(state: DayState): string | null {
  switch (state.phase) {
    case 'morning-dress':
      return state.sleeping ? '点一点小公主，叫她起床吧～' : '给她换上漂亮的衣服吧～'
    case 'morning-wash':
    case 'evening-wash': {
      const session: WashSession = state.phase === 'morning-wash' ? 'morning' : 'evening'
      const ws = state.wash[session]
      if (ws.done) return '洗漱完成啦，干干净净真舒服～'
      if (ws.activeStep) {
        const labels: Record<WashStepId, string> = {
          hands: '洗手手',
          brush: '刷牙牙',
          rinse: '漱漱口',
          face: '洗洗脸',
          comb: '梳梳头',
          feet: '洗洗脚',
        }
        return `跟着小卡片一起${labels[ws.activeStep]}吧～`
      }
      return '还有一个卫生小问答哦～'
    }
    case 'breakfast':
    case 'lunch':
      if (state.eating || state.mealDone) return null
      return state.plate.length === 0
        ? '点一点食物，摆到餐桌上吧～'
        : '点「开饭啦」，看她吃得香不香～'
    case 'study-am':
    case 'study-pm':
      return state.study[state.phase === 'study-am' ? 'am' : 'pm'].done
        ? '题目都完成啦，你真是小学霸！'
        : '动动小脑筋，答一答吧～'
    case 'play':
      if (state.playingToy) return null
      if (state.playedToys.length === 0) return '点一点玩具，陪小公主玩一玩吧～'
      if (state.playedToys.length < PLAY_GOAL) {
        return `再玩一件玩具吧（${state.playedToys.length}/${PLAY_GOAL}）～`
      }
      return '玩得真开心！去吃午饭吧～'
    case 'rest':
      if (!state.sleeping) return '拖一拖小公主，让她上床睡觉吧～'
      if (state.lampOn) return '点一点小灯，把灯关掉吧～'
      return '午安，睡个香香的午觉～'
    case 'night-sleep':
      if (!state.sleeping) return '拖一拖小公主，让她上床睡觉吧～'
      if (state.lampOn) return '点一点小灯，把灯关掉吧～'
      return '晚安，好梦～'
  }
}

/* ---------------- Reducer ---------------- */

export function dayReducer(state: DayState, action: DayAction): DayState {
  switch (action.type) {
    case 'WAKE': {
      // 只有起床阶段、且正在睡觉时才能叫醒；醒来顺手把灯打开
      if (state.phase !== 'morning-dress' || !state.sleeping) return state
      return { ...state, sleeping: false, lampOn: true }
    }

    case 'SLEEP': {
      if (state.sleeping) return state
      return { ...state, sleeping: true }
    }

    case 'LAMP_TOGGLE':
      return { ...state, lampOn: !state.lampOn }

    case 'FOOD_TOGGLE': {
      if (!isMealPhase(state.phase) || state.eating || state.mealDone) return state
      const food = findFood(action.id)
      if (!food || food.meal !== state.phase) return state
      if (state.plate.includes(action.id)) {
        return { ...state, plate: state.plate.filter((id) => id !== action.id) }
      }
      if (state.plate.length >= MAX_PLATE) return state
      return { ...state, plate: [...state.plate, action.id] }
    }

    case 'EAT_START': {
      if (!isMealPhase(state.phase) || state.eating || state.mealDone) return state
      if (state.plate.length === 0) return state
      return { ...state, eating: true }
    }

    case 'EAT_FINISH': {
      if (!isMealPhase(state.phase) || !state.eating) return state
      return {
        ...state,
        eating: false,
        mealDone: true,
        mealBalanced: isBalancedPlate(state.plate),
        plate: [],
      }
    }

    case 'TOY_PLAY': {
      if (state.phase !== 'play' || state.playingToy) return state
      if (!findToy(action.id)) return state
      return { ...state, playingToy: action.id }
    }

    case 'TOY_FINISH': {
      if (state.phase !== 'play' || !state.playingToy) return state
      const toyId = state.playingToy
      const playedToys = state.playedToys.includes(toyId)
        ? state.playedToys
        : [...state.playedToys, toyId]
      return { ...state, playingToy: null, playedToys }
    }

    case 'WASH_STEP': {
      const expectedSession: WashSession | null =
        state.phase === 'morning-wash'
          ? 'morning'
          : state.phase === 'evening-wash'
            ? 'evening'
            : null
      if (!expectedSession || action.session !== expectedSession) return state
      const flow = WASH_FLOW[action.session]
      const ws = state.wash[action.session]
      if (ws.done || ws.activeStep !== action.step || !flow.includes(action.step)) return state

      const doneSteps = [...ws.doneSteps, action.step]
      const activeStep = flow.find((s) => !doneSteps.includes(s)) ?? null
      const next: WashSessionState = {
        ...ws,
        doneSteps,
        activeStep,
        done: ws.habitSolved && activeStep === null,
      }
      return { ...state, wash: { ...state.wash, [action.session]: next } }
    }

    case 'WASH_BRUSH_PROGRESS': {
      const expectedSession: WashSession | null =
        state.phase === 'morning-wash'
          ? 'morning'
          : state.phase === 'evening-wash'
            ? 'evening'
            : null
      if (!expectedSession || action.session !== expectedSession) return state
      const ws = state.wash[action.session]
      if (ws.done) return state
      const current = ws.brushZones[action.zone] ?? 0
      const value = Math.max(current, Math.min(BRUSH_GOAL, Math.round(action.value)))
      if (value === current) return state
      return {
        ...state,
        wash: {
          ...state.wash,
          [action.session]: { ...ws, brushZones: { ...ws.brushZones, [action.zone]: value } },
        },
      }
    }

    case 'WASH_HABIT_SOLVED': {
      const expectedSession: WashSession | null =
        state.phase === 'morning-wash'
          ? 'morning'
          : state.phase === 'evening-wash'
            ? 'evening'
            : null
      if (!expectedSession || action.session !== expectedSession) return state
      const ws = state.wash[action.session]
      if (ws.habitSolved) return state
      const habitSolved = true
      const done =
        WASH_FLOW[action.session].every((s) => ws.doneSteps.includes(s)) && habitSolved
      return {
        ...state,
        wash: { ...state.wash, [action.session]: { ...ws, habitSolved, done } },
      }
    }

    case 'STUDY_ANSWER': {
      const expectedSession: StudySession | null =
        state.phase === 'study-am' ? 'am' : state.phase === 'study-pm' ? 'pm' : null
      if (!expectedSession || action.session !== expectedSession) return state
      const sp = state.study[action.session]
      if (sp.done || sp.results[action.questionId]) return state
      const results = {
        ...sp.results,
        [action.questionId]: action.firstTry ? ('first' as const) : ('retry' as const),
      }
      return {
        ...state,
        study: {
          ...state.study,
          [action.session]: {
            ...sp,
            results,
            stars: sp.stars + (action.firstTry ? 1 : 0),
          },
        },
      }
    }

    case 'STUDY_NEXT': {
      const expectedSession: StudySession | null =
        state.phase === 'study-am' ? 'am' : state.phase === 'study-pm' ? 'pm' : null
      if (!expectedSession || action.session !== expectedSession) return state
      const sp = state.study[action.session]
      if (sp.done) return state
      const index = sp.index + 1
      return {
        ...state,
        study: {
          ...state.study,
          [action.session]: { ...sp, index, done: index >= action.length },
        },
      }
    }

    case 'EXTRA_STAR': {
      if (action.kind === 'breakfast') {
        if (state.extras.breakfastStar) return state
        return { ...state, extras: { ...state.extras, breakfastStar: true } }
      }
      if (state.extras.playStar) return state
      return { ...state, extras: { ...state.extras, playStar: true } }
    }

    case 'ADVANCE': {
      switch (state.phase) {
        case 'morning-dress':
          if (state.sleeping) return state
          return { ...state, phase: 'morning-wash' }

        case 'morning-wash':
          if (!isWashDone(state, 'morning')) return state
          return {
            ...state,
            phase: 'breakfast',
            plate: [],
            eating: false,
            mealDone: false,
            mealBalanced: false,
          }

        case 'breakfast':
          if (!state.mealDone) return state
          return {
            ...state,
            phase: 'study-am',
            plate: [],
            eating: false,
            mealDone: false,
            mealBalanced: false,
          }

        case 'study-am':
          if (!isStudyDone(state, 'am')) return state
          return { ...state, phase: 'play', playedToys: [], playingToy: null }

        case 'play':
          return {
            ...state,
            phase: 'lunch',
            plate: [],
            eating: false,
            mealDone: false,
            mealBalanced: false,
            playingToy: null,
          }

        case 'lunch':
          if (!state.mealDone) return state
          return {
            ...state,
            phase: 'rest',
            plate: [],
            eating: false,
            mealDone: false,
            mealBalanced: false,
            sleeping: false,
            lampOn: true,
          }

        case 'rest':
          // 午休完成（上床 + 关灯）后进入下午学习；庆典只在夜间入睡后触发
          if (!isRestDone(state)) return state
          return { ...state, phase: 'study-pm' }

        case 'study-pm':
          if (!isStudyDone(state, 'pm')) return state
          return {
            ...state,
            phase: 'evening-wash',
            wash: { ...state.wash, evening: freshWashSession('brush') },
          }

        case 'evening-wash':
          if (!isWashDone(state, 'evening')) return state
          return { ...state, phase: 'night-sleep', sleeping: false, lampOn: true }

        case 'night-sleep':
          return state

        default:
          return state
      }
    }

    case 'NEW_DAY':
      return createInitialDayState(state.day + 1)

    default:
      return state
  }
}

/* ---------------- 存档读取 / 写入 ---------------- */

const isStringArray = (value: unknown): value is string[] =>
  Array.isArray(value) && value.every((x) => typeof x === 'string')

const isValidPhase = (value: unknown): value is DayPhase =>
  typeof value === 'string' && (PHASE_ORDER as string[]).includes(value)

const WASH_STEP_IDS: WashStepId[] = ['hands', 'brush', 'rinse', 'face', 'comb', 'feet']

function isWashSession(value: unknown, flow: WashStepId[]): value is WashSessionState {
  if (!value || typeof value !== 'object') return false
  const w = value as Record<string, unknown>
  if (!Array.isArray(w.doneSteps) || !w.doneSteps.every((s) => WASH_STEP_IDS.includes(s as WashStepId)))
    return false
  if (w.activeStep !== null && !flow.includes(w.activeStep as WashStepId)) return false
  if (typeof w.habitSolved !== 'boolean' || typeof w.done !== 'boolean') return false
  if (!w.brushZones || typeof w.brushZones !== 'object') return false
  return Object.values(w.brushZones as Record<string, unknown>).every(
    (v) => typeof v === 'number' && Number.isFinite(v),
  )
}

function isStudySession(value: unknown): value is DayState['study']['am'] {
  if (!value || typeof value !== 'object') return false
  const s = value as Record<string, unknown>
  if (typeof s.index !== 'number' || typeof s.stars !== 'number' || typeof s.done !== 'boolean')
    return false
  if (!s.results || typeof s.results !== 'object') return false
  return Object.values(s.results as Record<string, unknown>).every(
    (v) => v === 'first' || v === 'retry',
  )
}

/** 读取本地存档：损坏 / 版本不符 / 字段类型不对一律回退初始状态 */
export function loadDayState(): DayState {
  try {
    const raw = window.localStorage.getItem(DAY_STORAGE_KEY)
    if (!raw) return INITIAL_DAY_STATE
    const data: unknown = JSON.parse(raw)
    if (!data || typeof data !== 'object') return INITIAL_DAY_STATE
    const d = data as Record<string, unknown>
    if (
      d.v !== 2 ||
      typeof d.day !== 'number' ||
      !Number.isInteger(d.day) ||
      d.day < 1 ||
      !isValidPhase(d.phase) ||
      typeof d.lampOn !== 'boolean' ||
      typeof d.sleeping !== 'boolean' ||
      !isStringArray(d.plate) ||
      typeof d.eating !== 'boolean' ||
      typeof d.mealDone !== 'boolean' ||
      typeof d.mealBalanced !== 'boolean' ||
      !isStringArray(d.playedToys) ||
      !(d.playingToy === null || typeof d.playingToy === 'string') ||
      !d.wash ||
      typeof d.wash !== 'object' ||
      !isWashSession((d.wash as Record<string, unknown>).morning, WASH_FLOW.morning) ||
      !isWashSession((d.wash as Record<string, unknown>).evening, WASH_FLOW.evening) ||
      !d.study ||
      typeof d.study !== 'object' ||
      !isStudySession((d.study as Record<string, unknown>).am) ||
      !isStudySession((d.study as Record<string, unknown>).pm) ||
      !d.extras ||
      typeof d.extras !== 'object' ||
      typeof (d.extras as Record<string, unknown>).breakfastStar !== 'boolean' ||
      typeof (d.extras as Record<string, unknown>).playStar !== 'boolean'
    ) {
      return INITIAL_DAY_STATE
    }

    const phase = d.phase
    const mealPhase = isMealPhase(phase)
    // 轻量清洗：剔除非当前阶段的残留数据；「正在吃 / 正在玩」是瞬态，不跨刷新保留。
    const plate = mealPhase
      ? d.plate.filter((id) => findFood(id)?.meal === phase).slice(0, MAX_PLATE)
      : []
    // 玩具记录全天保留（庆典小结需要玩过的件数），仅剔除非法 id
    const playedToys = Array.from(new Set(d.playedToys.filter((id) => !!findToy(id))))
    const wash = d.wash as WashState
    const study = d.study as StudyState

    return {
      v: 2,
      day: d.day,
      phase,
      lampOn: d.lampOn,
      sleeping: d.sleeping,
      plate,
      eating: false,
      mealDone: mealPhase ? d.mealDone : false,
      mealBalanced: mealPhase ? d.mealBalanced : false,
      playedToys,
      playingToy: null,
      wash,
      study,
      extras: {
        breakfastStar: (d.extras as DayState['extras']).breakfastStar,
        playStar: (d.extras as DayState['extras']).playStar,
      },
    }
  } catch {
    return INITIAL_DAY_STATE
  }
}

/** 写入本地存档；存储不可用（隐私模式 / 配额满）时静默忽略 */
export function saveDayState(state: DayState): void {
  try {
    window.localStorage.setItem(DAY_STORAGE_KEY, JSON.stringify(state))
  } catch {
    // 忽略持久化失败，不影响游戏进行
  }
}
