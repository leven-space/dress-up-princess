import { SCENES } from '../data/scenes'

interface SceneSwitcherProps {
  current: string
  onSelect: (id: string) => void
}

export default function SceneSwitcher({ current, onSelect }: SceneSwitcherProps) {
  return (
    <div className="scene-switcher">
      {SCENES.map((s) => (
        <button
          key={s.id}
          className={`scene-chip${s.id === current ? ' active' : ''}`}
          onClick={() => onSelect(s.id)}
          title={s.name}
          aria-label={s.name}
        >
          <img src={s.thumb} alt="" draggable={false} />
        </button>
      ))}
    </div>
  )
}
