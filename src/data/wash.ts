// 洗漱环节数据：晨起 / 睡前步骤流、习惯判断题库、刷牙分区配置。
// 所有互动由右侧 WashPanel 承载，舞台只播放氛围 FX，因此这里不依赖背景热点坐标。

import type { WashSession, WashStepId } from '../game/types'

export interface WashStepDef {
  id: WashStepId
  /** 步骤名（步骤轨道 + 卡片标题） */
  name: string
  /** 步骤大图标（emoji） */
  emoji: string
  /** 当前步骤的引导文案 */
  guide: string
  /** 完成时的鼓励语 */
  cheer: string
  /** 该步骤在舞台上的氛围 FX 类型 */
  fx: 'bubbles' | 'brush' | 'rinse' | 'face' | 'comb' | 'feet'
}

export const WASH_STEPS: Record<WashStepId, WashStepDef> = {
  hands: {
    id: 'hands',
    name: '洗手',
    emoji: '🧼',
    guide: '搓一搓，泡泡出来啦～',
    cheer: '小手洗得真干净！',
    fx: 'bubbles',
  },
  brush: {
    id: 'brush',
    name: '刷牙',
    emoji: '🪥',
    guide: '上刷刷、下刷刷，每个区域都刷干净～',
    cheer: '牙齿亮晶晶！',
    fx: 'brush',
  },
  rinse: {
    id: 'rinse',
    name: '漱口',
    emoji: '💧',
    guide: '含一口水，咕噜咕噜，吐掉～',
    cheer: '嘴巴清清爽爽！',
    fx: 'rinse',
  },
  face: {
    id: 'face',
    name: '洗脸',
    emoji: '🧴',
    guide: '用小毛巾把脸蛋擦干净～',
    cheer: '脸蛋滑滑香香！',
    fx: 'face',
  },
  comb: {
    id: 'comb',
    name: '梳头',
    emoji: '💇‍♀️',
    guide: '拿小梳子，把头发梳得整整齐齐～',
    cheer: '小公主真精神！',
    fx: 'comb',
  },
  feet: {
    id: 'feet',
    name: '洗脚',
    emoji: '🛁',
    guide: '睡前用温水洗洗小脚丫～',
    cheer: '暖暖和和好睡觉！',
    fx: 'feet',
  },
}

/** 两个时段的固定步骤顺序（线性解锁） */
export const WASH_FLOW: Record<WashSession, WashStepId[]> = {
  morning: ['hands', 'brush', 'rinse', 'face', 'comb'],
  evening: ['brush', 'face', 'feet'],
}

/* ---------------- 刷牙小游戏 ---------------- */

export interface BrushZone {
  id: string
  name: string
  /** 牙齿图形中的位置（牙齿卡片用 2×2 网格，这里仅展示名与表情） */
  emoji: string
}

/** 牙齿分 4 区：左上 / 右上 / 左下 / 右下 */
export const BRUSH_ZONES: BrushZone[] = [
  { id: 'ul', name: '左上牙', emoji: '🦷' },
  { id: 'ur', name: '右上牙', emoji: '🦷' },
  { id: 'll', name: '左下牙', emoji: '🦷' },
  { id: 'lr', name: '右下牙', emoji: '🦷' },
]

/** 每个分区需要累积的清洁进度（点按一次增加固定值，约 3 次刷干净一个区） */
export const BRUSH_GOAL = 100
export const BRUSH_TICK = 34

/* ---------------- 卫生习惯判断题 ---------------- */

export interface HabitQuestion {
  id: string
  emoji: string
  question: string
  /** 正确答案：true = 这是好习惯（点「对」），false = 这是坏习惯（点「不对」） */
  answer: boolean
  /** 作答后的讲解 */
  explain: string
}

export const HABIT_QUESTIONS: HabitQuestion[] = [
  {
    id: 'h-morning-brush',
    emoji: '🪥',
    question: '每天早上起床后，要刷牙洗脸吗？',
    answer: true,
    explain: '对啦！睡了一觉嘴巴里有细菌，晨起洗漱会让人精神又健康。',
  },
  {
    id: 'h-before-meal-hands',
    emoji: '🧼',
    question: '吃饭之前，要不要先把小手洗干净？',
    answer: true,
    explain: '对啦！饭前洗手可以冲走细菌，吃进肚子里才不会生病。',
  },
  {
    id: 'h-candy',
    emoji: '🍬',
    question: '睡觉前可以吃很多糖果，而且不用刷牙吗？',
    answer: false,
    explain: '不对哦！糖会让牙齿里的小虫虫长大，睡前吃糖后一定要认真刷牙。',
  },
  {
    id: 'h-night-brush',
    emoji: '🌙',
    question: '晚上睡觉前，也要认真刷一次牙吗？',
    answer: true,
    explain: '对啦！早晚各刷一次牙，每次把牙齿的每个面都刷干净。',
  },
  {
    id: 'h-towel',
    emoji: '🧺',
    question: '洗脸的小毛巾，可以和别人混用吗？',
    answer: false,
    explain: '不对哦！毛巾专人专用、经常清洗晒干，才干净卫生。',
  },
  {
    id: 'h-finger-nails',
    emoji: '✂️',
    question: '指甲长长了，藏了黑黑的脏东西，要及时剪短洗干净吗？',
    answer: true,
    explain: '对啦！长指甲容易藏细菌，勤剪指甲、勤洗手是好习惯。',
  },
  {
    id: 'h-after-toilet',
    emoji: '🚽',
    question: '上完厕所之后，需要洗手吗？',
    answer: true,
    explain: '对啦！便后洗手能把细菌冲走，是最重要的卫生习惯之一。',
  },
  {
    id: 'h-veggie',
    emoji: '🥦',
    question: '多吃蔬菜水果、不挑食，身体会更棒吗？',
    answer: true,
    explain: '对啦！蔬菜水果有丰富的维生素，和洗漱运动一起守护健康。',
  },
]

/** 确定性伪随机：同一天同一个洗漱时段抽到固定的习惯题（刷新不变） */
export function pickHabit(day: number, session: WashSession): HabitQuestion {
  const salt = session === 'morning' ? 11 : 29
  const idx = (day * 7 + salt) % HABIT_QUESTIONS.length
  return HABIT_QUESTIONS[idx]
}
