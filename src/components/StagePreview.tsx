import { useEffect, useRef } from 'react'
import Stage from './Stage'
import type { Selection } from '../data/items'
import type { Scene } from '../data/scenes'
import type { Model } from '../data/models'

interface StagePreviewProps {
  selection: Selection
  scene: Scene
  model: Model
  onClose: () => void
}

/**
 * 放大查看：把当前搭配好的角色+场景移到最前台全屏显示，
 * 盖住人物选择 / 场景切换 / 语音等浮层组件，查看完整效果。
 * 点空白处或按 Esc 退出。
 */
export default function StagePreview({ selection, scene, model, onClose }: StagePreviewProps) {
  const overlayRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  return (
    <div
      className="stage-preview-overlay"
      ref={overlayRef}
      onClick={(e) => {
        // 仅点击深色空白背景时关闭；点到角色本身不关闭
        if (e.target === overlayRef.current) onClose()
      }}
    >
      <div className="stage-preview-stage">
        <Stage selection={selection} scene={scene} model={model} />
      </div>
      <button className="stage-preview-close" onClick={onClose} aria-label="关闭放大查看">
        ×
      </button>
      <div className="stage-preview-hint">点击空白处或按 Esc 退出</div>
    </div>
  )
}
