import { CATEGORIES } from '../data/items'
import type { Category } from '../data/items'

interface CategoryTabsProps {
  active: Category
  onChange: (category: Category) => void
}

export default function CategoryTabs({ active, onChange }: CategoryTabsProps) {
  return (
    <nav className="category-tabs">
      {CATEGORIES.map((cat) => (
        <button
          key={cat.key}
          className={`category-tab${active === cat.key ? ' active' : ''}`}
          onClick={() => onChange(cat.key)}
        >
          <img src={cat.icon} alt="" draggable={false} />
          <span>{cat.label}</span>
        </button>
      ))}
    </nav>
  )
}
