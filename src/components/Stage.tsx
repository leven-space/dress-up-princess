import type { CSSProperties } from 'react'
import { CATEGORIES } from '../data/items'
import type { ItemOffset, Selection } from '../data/items'
import { findItemGen } from '../data/registry'
import type { Scene } from '../data/scenes'
import type { Model } from '../data/models'

interface StageProps {
  selection: Selection
  scene: Scene
  model: Model
  variant?: 'main' | 'thumb'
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

export default function Stage({ selection, scene, model, variant = 'main', devOffsets }: StageProps) {
  return (
    <div className={`stage${variant === 'thumb' ? ' stage--thumb' : ''}`}>
      <img className="stage-bg" src={scene.bg} alt="" draggable={false} />
      <div className="stage-inner">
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
      </div>
    </div>
  )
}
