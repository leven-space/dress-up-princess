// 「小公主的一天」场景活动配置：声明每个房间的落点、热点、道具位置。
//
// 坐标约定：全部为「背景源图像素的百分比（0–100）」，不依赖舞台像素尺寸。
// 背景在所有房间均为 1024×1024 方图，object-fit: cover 后由 ActivityStage
// 用 useCoverRect 量出实际显示矩形，再把百分比映射到该矩形上，横竖屏都不错位。
//
// 锚点 Anchor：x = 角色容器中心横向百分比；bottom = 角色容器底边距画布底部的百分比；
// height = 角色容器高度占画布高度的百分比（容器宽高比固定 2:3，与人物图层一致）。

export interface Rect {
  x: number
  y: number
  w: number
  h: number
}

export interface Anchor {
  x: number
  bottom: number
  height: number
}

export interface BedConfig {
  /** 可投放 / 可点击的床热点矩形 */
  rect: Rect
  /** 安睡时角色的落点锚点（头部落在枕头上） */
  anchor: Anchor
  /** 被子覆盖区域（盖住身体，露出头部） */
  blanket: Rect
}

export interface LampConfig {
  /** 灯罩中心（横向 %） */
  x: number
  /** 灯罩中心（纵向 %，从顶部算） */
  y: number
  /** 灯罩宽度（画布宽度的 %），同时用于决定点击热区大小 */
  w: number
}

export interface DiningConfig {
  /** 用餐时角色落座锚点（站在餐桌后方，被前景桌面遮住下身） */
  seat: Anchor
  /** 桌面餐盘/食物的摆放区域 */
  plate: Rect
  /** 餐桌前景裁剪多边形（CSS polygon 内容，基于图片百分比），用于遮住角色下半身 */
  tableFrontClip: string
}

export interface PlayroomConfig {
  /** 玩耍时角色落点（游戏垫中心） */
  mat: Anchor
}

export interface RoomActivity {
  sceneId: string
  /** 角色自由站立 / 初始落点 */
  home: Anchor
  /** 背景 cover 裁切时的横向焦点（0=靠左裁右边，1=靠右裁左边，0.5 居中）；默认 0.5 */
  focusX?: number
  /** 纵向焦点，默认 0.5 */
  focusY?: number
  bed?: BedConfig
  lamp?: LampConfig
  dining?: DiningConfig
  playroom?: PlayroomConfig
}

// 餐厅餐桌前景裁剪多边形（沿餐桌 + 桌裙 + 桌腿轮廓顺时针描点；桌裙下沿放宽，盖住露出的裙摆）
const DINING_TABLE_CLIP = [
  '17% 67.5%',
  '20.5% 64%',
  '27.5% 62%',
  '40% 61%',
  '52.5% 62%',
  '59.5% 64%',
  '63.5% 67.5%',
  '61.5% 71.5%',
  '58.5% 75%',
  '54% 78%',
  '50% 80%',
  '48.5% 81%',
  '47.5% 82.5%',
  '47.2% 88%',
  '53% 90.5%',
  '53.5% 94%',
  '40% 96.5%',
  '26.5% 94%',
  '27% 90.5%',
  '33% 88%',
  '32.5% 82.5%',
  '31.5% 81%',
  '30% 80%',
  '26% 78%',
  '21.5% 75%',
  '18.5% 71.5%',
].join(', ')

export const ACTIVITIES: Record<string, RoomActivity> = {
  bedroom: {
    sceneId: 'bedroom',
    // 床在画面最右侧：舞台竖长时向右对齐，避免把床和枕头裁掉
    focusX: 1,
    home: { x: 43, bottom: 4, height: 58 },
    bed: {
      rect: { x: 67, y: 43, w: 32, h: 55 },
      anchor: { x: 84, bottom: 6, height: 52 },
      blanket: { x: 69, y: 60.5, w: 30.5, h: 38.5 },
    },
    lamp: { x: 56, y: 11, w: 10.5 },
  },
  dining: {
    sceneId: 'dining',
    home: { x: 29, bottom: 3, height: 50 },
    dining: {
      seat: { x: 40.5, bottom: 8, height: 50 },
      plate: { x: 19.5, y: 60.5, w: 45, h: 14 },
      tableFrontClip: DINING_TABLE_CLIP,
    },
  },
  playroom: {
    sceneId: 'playroom',
    // 略微左偏，平衡两侧玩具的露出程度（皮球/画板 vs 小车/娃娃）
    focusX: 0.44,
    // 角色脚底落在游戏垫 (50, 72)，高度约 42%
    home: { x: 50, bottom: 26.5, height: 42 },
    playroom: {
      mat: { x: 50, bottom: 26.5, height: 42 },
    },
  },
  bathroom: {
    sceneId: 'bathroom',
    // 洗手台在左、浴缸在右，角色站在中间圆地毯前；居中取景保留两侧家具
    focusX: 0.5,
    // 脚底落在地板/圆地毯前缘，高度约 50%（头顶约在窗户下沿）
    home: { x: 50, bottom: 2.5, height: 50 },
  },
  study: {
    sceneId: 'study',
    // 书桌黑板居中对称，居中取景
    focusX: 0.5,
    // 角色站/坐在书桌前的椅子位置（椅子中心 x≈50），高度约 47%
    home: { x: 50, bottom: 5, height: 47 },
  },
}

export const findActivity = (sceneId: string): RoomActivity | undefined => ACTIVITIES[sceneId]
