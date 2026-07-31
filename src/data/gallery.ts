// 相册作品数据结构：仅保存「人物 id + 场景 id + 搭配选择 + 时间戳」，
// 回看时用同样的图层重新渲染，无需存储合成图片。

import type { Selection } from './items'

export interface Look {
  id: string
  scene: string
  /** 人物 id；旧数据无此字段，读取时回退默认人物 */
  model?: string
  selection: Selection
  ts: number
}
