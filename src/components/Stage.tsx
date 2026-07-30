import type { CSSProperties } from 'react'
import { CATEGORIES, findItem } from '../data/items'
import type { ItemOffset, Selection } from '../data/items'

interface StageProps {
  selection: Selection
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

export default function Stage({ selection, devOffsets }: StageProps) {
  return (
    <div className="stage">
      <div className="stage-inner">
        <img className="stage-layer" style={{ zIndex: 1 }} src="/assets/base.png" alt="小女孩" draggable={false} />
        {CATEGORIES.map((cat) => {
          const id = selection[cat.key]
          if (!id) return null
          const it = findItem(id)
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
