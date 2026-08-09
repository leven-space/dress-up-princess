import { useRegistry, getScenes, isUgc } from '../data/registry'

interface SceneSwitcherProps {
  current: string
  onSelect: (id: string) => void
  onCreate: () => void
  onDelete: (id: string) => void
}

export default function SceneSwitcher({
  current,
  onSelect,
  onCreate,
  onDelete,
}: SceneSwitcherProps) {
  // 订阅注册表：自定义场景增删后自动重渲染
  useRegistry()
  const scenes = getScenes()

  return (
    <div className="scene-switcher">
      {scenes.map((s) => (
        <div key={s.id} className="scene-chip-wrap">
          <button
            className={`scene-chip${s.id === current ? ' active' : ''}`}
            onClick={() => onSelect(s.id)}
            title={s.name}
            aria-label={s.name}
          >
            <img src={s.thumb} alt="" draggable={false} />
          </button>
          {isUgc(s.id) && (
            <button
              className="scene-del"
              onClick={(e) => {
                e.stopPropagation()
                onDelete(s.id)
              }}
              aria-label={`删除${s.name}`}
              title="删除这个场景"
            >
              ×
            </button>
          )}
        </div>
      ))}

      <button
        className="scene-chip create"
        onClick={onCreate}
        title="自己做一个"
        aria-label="自己做一个新场景"
      >
        <span className="create-plus">＋</span>
        <span className="create-label">自己做</span>
      </button>
    </div>
  )
}
