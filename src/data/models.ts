// 可更换的人物清单：每个人物一张全幅底图（与服装图层同尺寸对齐）与头像缩略图。
// 底图通过 gen_assets.py chars 在原底图上仅改肤色/发色生成，姿势轮廓一致，服装图层通用。

export interface Model {
  id: string
  name: string
  base: string        // 默认底图（含人物原生发色）
  base_bald: string   // 无发 scalp 底图，装备发型时使用，避免底层发色透出
  thumb: string
}

// 在线自定义人物：字段与内置 Model 完全一致，可直接当作 Model 使用
export interface UgcModel {
  id: string
  name: string
  base: string
  base_bald: string
  thumb: string
  params?: Record<string, string>
  prompt?: string
  created_at?: number
}

const model = (id: string, name: string): Model => ({
  id,
  name,
  base: `/assets/chars/${id}.png`,
  base_bald: `/assets/chars/${id}_bald.png`,
  thumb: `/assets/chars/thumbs/${id}.png`,
})

export const MODELS: Model[] = [
  model('girl_1', '桃桃'),
  model('girl_2', '可可'),
  model('girl_3', '阳阳'),
  model('girl_4', '薇薇'),
]

export const DEFAULT_MODEL = MODELS[0].id

export const findModel = (id: string): Model =>
  MODELS.find((m) => m.id === id) ?? MODELS[0]
