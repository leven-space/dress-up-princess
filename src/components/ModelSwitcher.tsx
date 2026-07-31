import { MODELS } from '../data/models'

interface ModelSwitcherProps {
  current: string
  onSelect: (id: string) => void
}

export default function ModelSwitcher({ current, onSelect }: ModelSwitcherProps) {
  return (
    <div className="model-switcher">
      {MODELS.map((m) => (
        <button
          key={m.id}
          className={`model-chip${m.id === current ? ' active' : ''}`}
          onClick={() => onSelect(m.id)}
          title={m.name}
          aria-label={m.name}
        >
          <img src={m.thumb} alt="" draggable={false} />
        </button>
      ))}
    </div>
  )
}
