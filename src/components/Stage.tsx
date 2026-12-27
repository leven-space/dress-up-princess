import type { ItemOffset, Selection } from '../data/items'
import type { Scene } from '../data/scenes'
import type { Model } from '../data/models'
import CharacterLayers from './activity/CharacterLayers'

interface StageProps {
  selection: Selection
  scene: Scene
  model: Model
  variant?: 'main' | 'thumb'
  devOffsets?: Record<string, ItemOffset>
}

export default function Stage({ selection, scene, model, variant = 'main', devOffsets }: StageProps) {
  return (
    <div className={`stage${variant === 'thumb' ? ' stage--thumb' : ''}`}>
      <img className="stage-bg" src={scene.bg} alt="" draggable={false} />
      <div className="stage-inner">
        <CharacterLayers selection={selection} model={model} devOffsets={devOffsets} />
      </div>
    </div>
  )
}
