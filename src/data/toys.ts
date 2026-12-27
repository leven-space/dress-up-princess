// 「小公主的一天」玩具屋数据：玩具热点（背景源图百分比）+ 玩耍动效类型。
// 热点坐标以最终 playroom.png 为准（校准阶段用 ?dev=1 可视化对齐）。

import type { Rect } from './activities'

/** 玩耍动效：拥抱 / 搭积木 / 推小车 / 画画 / 拍皮球 / 抱洋娃娃 */
export type ToyFx = 'hug' | 'stack' | 'drive' | 'draw' | 'bounce' | 'doll'

/** 玩具分类：用于玩具屋「整理小挑战」分类任务 */
export type ToyCategory = 'plush' | 'blocks' | 'vehicle' | 'art' | 'ball'

export const TOY_CATEGORY_LABEL: Record<ToyCategory, string> = {
  plush: '毛绒朋友',
  blocks: '积木',
  vehicle: '小汽车',
  art: '画画工具',
  ball: '皮球',
}

export interface ToyItem {
  id: string
  name: string
  /** 玩具贴纸（透明底 PNG） */
  sticker: string
  fx: ToyFx
  /** 分类（整理小挑战用） */
  category: ToyCategory
  /** 背景源图上可点击的热点矩形（%） */
  spot: Rect
  /** 玩耍时角色身边出现的提示语气泡文案 */
  cheer: string
}

export const TOYS: ToyItem[] = [
  {
    id: 'teddy',
    name: '泰迪熊',
    sticker: '/assets/activity/toys/teddy.png',
    fx: 'hug',
    category: 'plush',
    spot: { x: 18, y: 23.5, w: 18, h: 21.5 },
    cheer: '抱抱小熊～',
  },
  {
    id: 'blocks',
    name: '积木',
    sticker: '/assets/activity/toys/blocks.png',
    fx: 'stack',
    category: 'blocks',
    spot: { x: 62.5, y: 26.5, w: 12.5, h: 14.5 },
    cheer: '搭高高！',
  },
  {
    id: 'car',
    name: '小汽车',
    sticker: '/assets/activity/toys/car.png',
    fx: 'drive',
    category: 'vehicle',
    spot: { x: 76, y: 35, w: 14.5, h: 11 },
    cheer: '滴滴——出发啦！',
  },
  {
    id: 'paint',
    name: '画板',
    sticker: '/assets/activity/toys/paint.png',
    fx: 'draw',
    category: 'art',
    spot: { x: 4.5, y: 57, w: 20, h: 19.5 },
    cheer: '画一朵小花～',
  },
  {
    id: 'ball',
    name: '皮球',
    sticker: '/assets/activity/toys/ball.png',
    fx: 'bounce',
    category: 'ball',
    spot: { x: 8, y: 42, w: 11.5, h: 11 },
    cheer: '拍拍皮球！',
  },
  {
    id: 'doll',
    name: '洋娃娃',
    sticker: '/assets/activity/toys/doll.png',
    fx: 'doll',
    category: 'plush',
    spot: { x: 84.5, y: 47.5, w: 10, h: 14 },
    cheer: '和娃娃过家家～',
  },
]

export const findToy = (id: string): ToyItem | undefined => TOYS.find((t) => t.id === id)

/** 玩过几件玩具即视为「玩好了」 */
export const PLAY_GOAL = 3
