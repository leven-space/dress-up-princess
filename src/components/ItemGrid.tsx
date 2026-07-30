import { itemsOf } from '../data/items'
import type { Category } from '../data/items'

interface ItemGridProps {
  category: Category
  selectedId: string | null
  onToggle: (id: string) => void
}

export default function ItemGrid({ category, selectedId, onToggle }: ItemGridProps) {
  return (
    <div className="item-grid">
      {itemsOf(category).map((it) => {
        const selected = selectedId === it.id
        return (
          <button
            key={it.id}
            className={`item-card${selected ? ' selected' : ''}`}
            onClick={() => onToggle(it.id)}
          >
            <img src={it.thumb} alt="" draggable={false} />
            <span>{it.name}</span>
          </button>
        )
      })}
    </div>
  )
}
