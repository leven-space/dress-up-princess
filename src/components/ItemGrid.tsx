import { itemsOfGen, isUgc, useRegistry } from '../data/registry'
import type { Category } from '../data/items'

interface ItemGridProps {
  category: Category
  selectedId: string | null
  onToggle: (id: string) => void
  onCreate: (category: Category) => void
  onDelete: (id: string) => void
}

export default function ItemGrid({ category, selectedId, onToggle, onCreate, onDelete }: ItemGridProps) {
  // 订阅注册表：自定义服饰增删后本组件重渲染
  useRegistry()
  const items = itemsOfGen(category)
  return (
    <div className="item-grid">
      {items.map((it) => {
        const selected = selectedId === it.id
        const ugc = isUgc(it.id)
        return (
          <button
            key={it.id}
            className={`item-card${selected ? ' selected' : ''}${ugc ? ' ugc' : ''}`}
            onClick={() => onToggle(it.id)}
          >
            {ugc && (
              <span
                className="item-del"
                role="button"
                aria-label="删除"
                onClick={(e) => {
                  e.stopPropagation()
                  onDelete(it.id)
                }}
              >
                ×
              </span>
            )}
            <img src={it.thumb} alt="" draggable={false} />
            <span>{it.name}</span>
          </button>
        )
      })}
      {/* 自己做一张：在当前类目下创建自定义服饰 */}
      <button
        className="item-card make"
        onClick={() => onCreate(category)}
        aria-label="自己做一件"
      >
        <span className="make-plus">＋</span>
        <span>自己做</span>
      </button>
    </div>
  )
}
