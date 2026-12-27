// 游戏模式里的换装面板：顶部角色切换横排头像条 + 复用现有 CategoryTabs / ItemGrid。
import CategoryTabs from '../components/CategoryTabs'
import ItemGrid from '../components/ItemGrid'
import { allModels, isUgc, useRegistry } from '../data/registry'
import type { Category, Selection } from '../data/items'

interface DressPanelProps {
  selection: Selection
  activeCategory: Category
  onCategoryChange: (category: Category) => void
  onToggleItem: (id: string) => void
  model: string
  onSelectModel: (id: string) => void
  onCreateModel: () => void
  onDeleteModel: (id: string) => void
  onDeleteItem?: (id: string) => void
}

export default function DressPanel({
  selection,
  activeCategory,
  onCategoryChange,
  onToggleItem,
  model,
  onSelectModel,
  onCreateModel,
  onDeleteModel,
  onDeleteItem,
}: DressPanelProps) {
  // 订阅注册表：自定义角色增删后本组件重渲染
  useRegistry()
  const models = allModels()

  return (
    <div className="day-dress">
      <div className="day-model-strip" role="group" aria-label="选择小公主">
        {models.map((m) => {
          const active = m.id === model
          return (
            <div
              key={m.id}
              className={`day-model-chip${active ? ' active' : ''}${isUgc(m.id) ? ' ugc' : ''}`}
            >
              <button
                type="button"
                className="day-model-btn"
                aria-pressed={active}
                aria-label={`选择 ${m.name}`}
                title={m.name}
                onClick={() => onSelectModel(m.id)}
              >
                <img src={m.thumb} alt="" draggable={false} />
                <span className="day-model-name">{m.name}</span>
              </button>
              {isUgc(m.id) && (
                <button
                  type="button"
                  className="day-model-del"
                  aria-label={`删除 ${m.name}`}
                  onClick={() => onDeleteModel(m.id)}
                >
                  ×
                </button>
              )}
            </div>
          )
        })}
        <button
          type="button"
          className="day-model-add"
          title="做一个新朋友"
          aria-label="做一个新朋友"
          onClick={onCreateModel}
        >
          <span className="day-model-plus" aria-hidden="true">
            ＋
          </span>
          <span>自己做</span>
        </button>
      </div>
      <CategoryTabs active={activeCategory} onChange={onCategoryChange} />
      <ItemGrid
        category={activeCategory}
        selectedId={selection[activeCategory]}
        onToggle={onToggleItem}
        onDelete={onDeleteItem ?? (() => {})}
        hideCreate
      />
    </div>
  )
}
