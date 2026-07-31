// 场景背景清单：每个场景对应一张全幅背景图与一张方形缩略图。
// 背景图铺满舞台（object-fit: cover），换装图层叠加其上。

export interface Scene {
  id: string
  name: string
  bg: string
  thumb: string
}

const scene = (id: string, name: string): Scene => ({
  id,
  name,
  bg: `/assets/scenes/${id}.png`,
  thumb: `/assets/scenes/thumbs/${id}.png`,
})

export const SCENES: Scene[] = [
  scene('sky', '梦幻天空'),
  scene('garden', '花园草地'),
  scene('beach', '海边沙滩'),
  scene('castle', '城堡大厅'),
  scene('bedroom', '温馨卧室'),
  scene('snow', '雪国星空'),
]

export const DEFAULT_SCENE = SCENES[0].id

export const findScene = (id: string): Scene =>
  SCENES.find((s) => s.id === id) ?? SCENES[0]
