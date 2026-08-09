import { allModels, useRegistry, isUgc } from '../data/registry'

interface ModelSwitcherProps {
  current: string
  onSelect: (id: string) => void
  onCreate: () => void
  onDelete: (id: string) => void
}

export default function ModelSwitcher({ current, onSelect, onCreate, onDelete }: ModelSwitcherProps) {
  // 订阅 UGC 注册表：自定义角色增删后本组件重渲染
  useRegistry()
  const models = allModels()

  return (
    <div className="model-switcher">
      {models.map((m) => (
        <div
          key={m.id}
          className={`model-chip${m.id === current ? ' active' : ''}${isUgc(m.id) ? ' ugc' : ''}`}
          onClick={() => onSelect(m.id)}
          title={m.name}
          role="button"
          aria-label={m.name}
        >
          <img src={m.thumb} alt="" draggable={false} />
          <span className="model-name">{m.name}</span>
          {/* 仅自制角色可删除（内置是 u_ 前缀，误删内置会丢默认素材） */}
          {isUgc(m.id) && (
            <button
              className="model-del"
              aria-label={`删除 ${m.name}`}
              onClick={(e) => {
                e.stopPropagation()
                onDelete(m.id)
              }}
            >
              ×
            </button>
          )}
        </div>
      ))}
      {/* 自己做入口：点开人物创建向导 */}
      <button className="model-chip make" onClick={onCreate} title="做一个新朋友" aria-label="做一个新朋友">
        <span className="make-plus">＋</span>
        <span className="model-name">自己做</span>
      </button>
    </div>
  )
}
