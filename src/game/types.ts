// 「小公主的一天」类型与常量：阶段、房间映射、状态与 action。

export type DayPhase = 'morning-dress' | 'breakfast' | 'play' | 'lunch' | 'rest'

/** 一日流程的固定顺序 */
export const PHASE_ORDER: DayPhase[] = ['morning-dress', 'breakfast', 'play', 'lunch', 'rest']

export type RoomId = 'bedroom' | 'dining' | 'playroom'

/** 阶段 → 房间（scenes / ACTIVITIES 的 id） */
export const ROOM_BY_PHASE: Record<DayPhase, RoomId> = {
  'morning-dress': 'bedroom',
  breakfast: 'dining',
  play: 'playroom',
  lunch: 'dining',
  rest: 'bedroom',
}

export const PHASE_LABEL: Record<DayPhase, string> = {
  'morning-dress': '起床',
  breakfast: '早餐',
  play: '玩耍',
  lunch: '午餐',
  rest: '休息',
}

export interface DayState {
  /** 持久化版本号，固定 1 */
  v: 1
  /** 第几天，从 1 开始 */
  day: number
  phase: DayPhase
  lampOn: boolean
  sleeping: boolean
  /** 餐盘上已摆好的食物 id */
  plate: string[]
  eating: boolean
  mealDone: boolean
  /** 本餐是否营养均衡（EAT_FINISH 时结算） */
  mealBalanced: boolean
  playedToys: string[]
  playingToy: string | null
}

export type DayAction =
  | { type: 'WAKE' }
  | { type: 'SLEEP' }
  | { type: 'LAMP_TOGGLE' }
  | { type: 'FOOD_TOGGLE'; id: string }
  | { type: 'EAT_START' }
  | { type: 'EAT_FINISH' }
  | { type: 'TOY_PLAY'; id: string }
  | { type: 'TOY_FINISH' }
  | { type: 'ADVANCE' }
  | { type: 'NEW_DAY' }
