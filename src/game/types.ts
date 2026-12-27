// 「小公主的一天」类型与常量：10 段流程、房间映射、状态与 action。

export type DayPhase =
  | 'morning-dress'
  | 'morning-wash'
  | 'breakfast'
  | 'study-am'
  | 'play'
  | 'lunch'
  | 'rest'
  | 'study-pm'
  | 'evening-wash'
  | 'night-sleep'

/** 一日流程的固定顺序（顶部行程条与 ADVANCE 共用） */
export const PHASE_ORDER: DayPhase[] = [
  'morning-dress',
  'morning-wash',
  'breakfast',
  'study-am',
  'play',
  'lunch',
  'rest',
  'study-pm',
  'evening-wash',
  'night-sleep',
]

export type RoomId = 'bedroom' | 'dining' | 'playroom' | 'bathroom' | 'study'

/** 阶段 → 房间（scenes / ACTIVITIES 的 id） */
export const ROOM_BY_PHASE: Record<DayPhase, RoomId> = {
  'morning-dress': 'bedroom',
  'morning-wash': 'bathroom',
  breakfast: 'dining',
  'study-am': 'study',
  play: 'playroom',
  lunch: 'dining',
  rest: 'bedroom',
  'study-pm': 'study',
  'evening-wash': 'bathroom',
  'night-sleep': 'bedroom',
}

export const PHASE_LABEL: Record<DayPhase, string> = {
  'morning-dress': '起床',
  'morning-wash': '洗漱',
  breakfast: '早餐',
  'study-am': '学习',
  play: '玩耍',
  lunch: '午餐',
  rest: '午休',
  'study-pm': '学习',
  'evening-wash': '洗漱',
  'night-sleep': '睡觉',
}

/** 行程条节点小图标（emoji，纯展示） */
export const PHASE_ICON: Record<DayPhase, string> = {
  'morning-dress': '👗',
  'morning-wash': '🪥',
  breakfast: '🥛',
  'study-am': '📚',
  play: '🧸',
  lunch: '🍚',
  rest: '🌙',
  'study-pm': '✏️',
  'evening-wash': '🛁',
  'night-sleep': '⭐',
}

/* ---------------- 洗漱 ---------------- */

export type WashSession = 'morning' | 'evening'

export type WashStepId = 'hands' | 'brush' | 'rinse' | 'face' | 'comb' | 'feet'

export interface WashSessionState {
  /** 已完成的步骤 id（按 WASH_FLOW 顺序） */
  doneSteps: WashStepId[]
  /** 当前待完成步骤；全部步骤完成或尚未进入时可能为 null */
  activeStep: WashStepId | null
  /** 本时段习惯小问答是否已答对 */
  habitSolved: boolean
  /** 刷牙分区清洁进度：zone id -> 0..BRUSH_GOAL */
  brushZones: Record<string, number>
  /** 本时段洗漱是否全部完成（步骤 + 习惯题） */
  done: boolean
}

export type WashState = Record<WashSession, WashSessionState>

/* ---------------- 学习 ---------------- */

export type StudySession = 'am' | 'pm'

export interface StudySessionProgress {
  /** 当前题序号（0 起；等于题组长度表示已到结算） */
  index: number
  /** 每题作答结果：first=首次答对得星，retry=答错后改对 */
  results: Record<string, 'first' | 'retry'>
  /** 首次答对的题数（星星数） */
  stars: number
  /** 整套题是否已完成 */
  done: boolean
}

export type StudyState = Record<StudySession, StudySessionProgress>

/* ---------------- 一日总状态 ---------------- */

export interface DayState {
  /** 持久化版本号，当前 2 */
  v: 2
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
  /** 晨起 / 睡前洗漱进度 */
  wash: WashState
  /** 上午 / 下午学习进度 */
  study: StudyState
  /** 生活联动的可选星星（不阻断主流程） */
  extras: {
    /** 早餐「小问号」首次答对 */
    breakfastStar: boolean
    /** 玩具屋「整理小挑战」首次完成 */
    playStar: boolean
  }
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
  // 洗漱
  | { type: 'WASH_STEP'; session: WashSession; step: WashStepId }
  | { type: 'WASH_BRUSH_PROGRESS'; session: WashSession; zone: string; value: number }
  | { type: 'WASH_HABIT_SOLVED'; session: WashSession }
  // 学习
  | { type: 'STUDY_ANSWER'; session: StudySession; questionId: string; firstTry: boolean }
  | { type: 'STUDY_NEXT'; session: StudySession; length: number }
  // 生活联动
  | { type: 'EXTRA_STAR'; kind: 'breakfast' | 'play' }
  // 流程
  | { type: 'ADVANCE' }
  | { type: 'NEW_DAY' }
