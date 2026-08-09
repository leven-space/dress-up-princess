import Stage from './Stage'
import { findScene } from '../data/registry'
import { findModel } from '../data/models'
import type { Look } from '../data/gallery'

interface GalleryModalProps {
  looks: Look[]
  onClose: () => void
  onLoad: (look: Look) => void
  onDelete: (id: string) => void
}

export default function GalleryModal({ looks, onClose, onLoad, onDelete }: GalleryModalProps) {
  return (
    <div className="gallery-modal" onClick={onClose}>
      <div className="gallery-panel" onClick={(e) => e.stopPropagation()}>
        <header className="gallery-head">
          <h2>我的相册</h2>
          <button className="gallery-close" onClick={onClose} aria-label="关闭">
            ×
          </button>
        </header>

        {looks.length === 0 ? (
          <div className="gallery-empty">
            <p>还没有作品哦～</p>
            <p>快去搭配，点「拍照保存」收进相册吧！</p>
          </div>
        ) : (
          <div className="gallery-grid">
            {looks.map((look) => (
              <div key={look.id} className="gallery-card">
                <div className="gallery-thumb">
                  <Stage
                    selection={look.selection}
                    scene={findScene(look.scene)}
                    model={findModel(look.model ?? '')}
                    variant="thumb"
                  />
                </div>
                <div className="gallery-card-actions">
                  <button className="gallery-btn load" onClick={() => onLoad(look)}>
                    穿上
                  </button>
                  <button className="gallery-btn del" onClick={() => onDelete(look.id)} aria-label="删除">
                    删除
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
