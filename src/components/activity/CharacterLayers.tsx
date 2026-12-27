// 人物 + 服饰叠层：从 Stage 抽出，静态舞台与活动舞台共用，保证换装渲染完全一致。
// 所有图层与人物底图同尺寸（2:3），直接铺满父容器（position: relative）。

import type { CSSProperties } from 'react'
import { CATEGORIES } from '../../data/items'
import type { ItemOffset, Selection } from '../../data/items'
import { findItemGen } from '../../data/registry'
import type { Model } from '../../data/models'

interface CharacterLayersProps {
  selection: Selection
  model: Model
  devOffsets?: Record<string, ItemOffset>
}

const layerStyle = (offset?: ItemOffset): CSSProperties => {
  if (!offset || (offset.dx === 0 && offset.dy === 0 && offset.scale === 1)) {
    return {}
  }
  return {
    transform: `translate(${offset.dx}%, ${offset.dy}%) scale(${offset.scale})`,
  }
}

export default function CharacterLayers({ selection, model, devOffsets }: CharacterLayersProps) {
  return (
    <>
      {/* 装备发型时换用无发 scalp 底图，防止人物自带发色从发型图层缝隙中透出 */}
      <img
        className="stage-layer"
        style={{ zIndex: 1 }}
        src={selection.hair ? model.base_bald : model.base}
        alt={model.name}
        draggable={false}
      />
      {CATEGORIES.map((cat) => {
        const id = selection[cat.key]
        if (!id) return null
        const it = findItemGen(id)
        if (!it) return null
        const offset = devOffsets?.[it.id] ?? it.offset
        return (
          <img
            key={it.id}
            className="stage-layer"
            style={{ zIndex: cat.zIndex, ...layerStyle(offset) }}
            src={it.layer}
            alt={it.name}
            draggable={false}
          />
        )
      })}
    </>
  )
}
