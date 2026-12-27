// 「小公主的一天」一日流程状态机：纯 reducer + localStorage 持久化 + 舞台引导文案。
import { findFood, MAX_PLATE } from '../data/meals'
import { findToy, PLAY_GOAL } from '../data/toys'
import { PHASE_ORDER, type DayAction, type DayPhase, type DayState } from './types'

export const DAY_STORAGE_KEY = 'princess-day-v1'

export const INITIAL_DAY_STATE: DayState = {
  v: 1,
  day: 1,
  phase: 'morning-dress',
  lampOn: false,
  sleeping: true,
  plate: [],
  eating: false,
  mealDone: false,
  mealBalanced: false,
  playedToys: [],
  playingToy: null,
}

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

/** 传给活动舞台的引导气泡文案；null 表示不显示 */
export function bubbleForState(state: DayState): string | null {
  switch (state.phase) {
    case 'morning-dress':
      return state.sleeping ? '点一点小公主，叫她起床吧～' : '给她换上漂亮的衣服吧～'
    case 'breakfast':
    case 'lunch':
      if (state.eating || state.mealDone) return null
      return state.plate.length === 0
        ? '点一点食物，摆到餐桌上吧～'
        : '点「开饭啦」，看她吃得香不香～'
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
      return '晚安，好梦～'
  }
}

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

    case 'ADVANCE': {
      switch (state.phase) {
        case 'morning-dress':
          if (state.sleeping) return state
          return {
            ...state,
            phase: 'breakfast',
            sleeping: false,
            lampOn: true,
            plate: [],
            eating: false,
            mealDone: false,
            mealBalanced: false,
            playingToy: null,
          }
        case 'breakfast':
          if (!state.mealDone) return state
          return {
            ...state,
            phase: 'play',
            plate: [],
            eating: false,
            mealDone: false,
            mealBalanced: false,
            playedToys: [],
            playingToy: null,
          }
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
          return state
        default:
          return state
      }
    }

    case 'NEW_DAY':
      return { ...INITIAL_DAY_STATE, day: state.day + 1 }

    default:
      return state
  }
}

const isStringArray = (value: unknown): value is string[] =>
  Array.isArray(value) && value.every((x) => typeof x === 'string')

const isValidPhase = (value: unknown): value is DayPhase =>
  typeof value === 'string' && (PHASE_ORDER as string[]).includes(value)

/** 读取本地存档：损坏 / 版本不符 / 字段类型不对一律回退初始状态 */
export function loadDayState(): DayState {
  try {
    const raw = window.localStorage.getItem(DAY_STORAGE_KEY)
    if (!raw) return INITIAL_DAY_STATE
    const data: unknown = JSON.parse(raw)
    if (!data || typeof data !== 'object') return INITIAL_DAY_STATE
    const d = data as Record<string, unknown>
    if (
      d.v !== 1 ||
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
      !(d.playingToy === null || typeof d.playingToy === 'string')
    ) {
      return INITIAL_DAY_STATE
    }

    const phase = d.phase
    const mealPhase = isMealPhase(phase)
    // 轻量清洗：剔除非当前阶段的残留数据；「正在吃 / 正在玩」是瞬态，
    // 不跨刷新保留，避免刷新后计时器丢失、状态卡死。
    const plate = mealPhase
      ? d.plate.filter((id) => findFood(id)?.meal === phase).slice(0, MAX_PLATE)
      : []
    const playedToys =
      phase === 'play' || phase === 'lunch' || phase === 'rest'
        ? Array.from(new Set(d.playedToys.filter((id) => !!findToy(id))))
        : []
    return {
      v: 1,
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
