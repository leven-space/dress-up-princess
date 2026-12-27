// 场景背景清单：每个场景对应一张全幅背景图与一张方形缩略图。
// 背景图铺满舞台（object-fit: cover），换装图层叠加其上。
//
// 注意：自定义场景（后端 /api/gen 生成）不在这里，运行时由
// src/data/registry.ts 把内置清单与自定义清单合并后统一下发。
// 这里的 findScene 已迁移到 registry（需要通吃内置 + 自定义 id）。

export interface Scene {
  id: string
  name: string
  bg: string
  thumb: string
  // 语音角色绑定：内置场景 id 与角色 id 同名（sky↔sky）天然同绑；
  // 自定义场景由后端显式写入绑定的小伙伴。留空时语音回退默认角色。
  character_id?: string
}

const scene = (id: string, name: string): Scene => ({
  id,
  name,
  bg: `/assets/scenes/${id}.png`,
  thumb: `/assets/scenes/thumbs/${id}.png`,
  character_id: id, // 内置场景：场景 id 即角色 id
})

// 内置场景（id 与角色 id 同名）
export const SCENES: Scene[] = [
  scene('sky', '梦幻天空'),
  scene('garden', '花园草地'),
  scene('beach', '海边沙滩'),
  scene('castle', '城堡大厅'),
  scene('bedroom', '温馨卧室'),
  scene('snow', '雪国星空'),
  // 「小公主的一天」新增房间
  scene('dining', '温馨餐厅'),
  scene('playroom', '玩具屋'),
  scene('bathroom', '洗漱间'),
  scene('study', '阳光书房'),
]

export const DEFAULT_SCENE = SCENES[0].id
