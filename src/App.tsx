import { useState } from 'react'
import Stage from './components/Stage'
import CategoryTabs from './components/CategoryTabs'
import ItemGrid from './components/ItemGrid'
import Calibrator from './components/Calibrator'
import SceneSwitcher from './components/SceneSwitcher'
import ModelSwitcher from './components/ModelSwitcher'
import GalleryModal from './components/GalleryModal'
import VoiceChat from './components/VoiceChat'
import { useGallery } from './hooks/useGallery'
import { CATEGORIES, EMPTY_SELECTION, findItem, itemsOf } from './data/items'
import type { Category, ItemOffset, Selection } from './data/items'
import { DEFAULT_SCENE, findScene } from './data/scenes'
import { DEFAULT_MODEL, findModel } from './data/models'
import type { Look } from './data/gallery'
import './App.css'

const DEV_MODE = new URLSearchParams(window.location.search).has('dev')

const newId = (): string =>
  typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `look_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`

export default function App() {
  const [selection, setSelection] = useState<Selection>(EMPTY_SELECTION)
  const [activeCategory, setActiveCategory] = useState<Category>('hair')
  const [scene, setScene] = useState<string>(DEFAULT_SCENE)
  const [model, setModel] = useState<string>(DEFAULT_MODEL)
  const [galleryOpen, setGalleryOpen] = useState(false)
  const [toast, setToast] = useState<string | null>(null)
  const [devOffsets, setDevOffsets] = useState<Record<string, ItemOffset>>({})
  const { looks, add, remove } = useGallery()

  const toggleItem = (id: string) => {
    const it = findItem(id)
    if (!it) return
    setSelection((prev) => ({
      ...prev,
      [it.category]: prev[it.category] === id ? null : id,
    }))
  }

  const randomize = () => {
    const next = { ...EMPTY_SELECTION }
    for (const cat of CATEGORIES) {
      const list = itemsOf(cat.key)
      next[cat.key] = list[Math.floor(Math.random() * list.length)].id
    }
    setSelection(next)
  }

  const reset = () => setSelection(EMPTY_SELECTION)

  const showToast = (msg: string) => {
    setToast(msg)
    window.setTimeout(() => setToast(null), 1600)
  }

  const saveLook = () => {
    const dressed = CATEGORIES.some((c) => selection[c.key])
    if (!dressed) {
      showToast('先给小公主搭配一下吧～')
      return
    }
    add({ id: newId(), scene, model, selection: { ...selection }, ts: Date.now() })
    showToast('已保存到相册 ✨')
  }

  const loadLook = (look: Look) => {
    setSelection({ ...look.selection })
    setScene(look.scene)
    setModel(look.model ?? DEFAULT_MODEL)
    setGalleryOpen(false)
  }

  return (
    <div className="app">
      <header className="app-header">
        <img className="app-logo" src="/assets/ui/icon_accessory.png" alt="" draggable={false} />
        <h1>小公主换装屋</h1>
        <div className="header-actions">
          <button className="action-btn random" onClick={randomize}>
            <img src="/assets/ui/icon_random.png" alt="" draggable={false} />
            <span className="btn-label">随机搭配</span>
          </button>
          <button className="action-btn reset" onClick={reset}>
            <img src="/assets/ui/icon_reset.png" alt="" draggable={false} />
            <span className="btn-label">重新开始</span>
          </button>
          <button className="action-btn save" onClick={saveLook}>
            <img src="/assets/ui/icon_save.png" alt="" draggable={false} />
            <span className="btn-label">拍照保存</span>
          </button>
          <button className="action-btn album" onClick={() => setGalleryOpen(true)}>
            <img src="/assets/ui/icon_album.png" alt="" draggable={false} />
            <span className="btn-label">相册</span>
            {looks.length > 0 && <span className="badge">{looks.length}</span>}
          </button>
        </div>
      </header>

      <main className="app-main">
        <div className="stage-wrap">
          <Stage
            selection={selection}
            scene={findScene(scene)}
            model={findModel(model)}
            devOffsets={DEV_MODE ? devOffsets : undefined}
          />
          <ModelSwitcher current={model} onSelect={setModel} />
          <VoiceChat characterId={scene} />
          <SceneSwitcher current={scene} onSelect={setScene} />
        </div>
        <section className="panel">
          <CategoryTabs active={activeCategory} onChange={setActiveCategory} />
          <ItemGrid
            category={activeCategory}
            selectedId={selection[activeCategory]}
            onToggle={toggleItem}
          />
        </section>
      </main>

      {toast && <div className="toast">{toast}</div>}

      {galleryOpen && (
        <GalleryModal
          looks={looks}
          onClose={() => setGalleryOpen(false)}
          onLoad={loadLook}
          onDelete={remove}
        />
      )}

      {DEV_MODE && (
        <Calibrator selection={selection} devOffsets={devOffsets} onChange={setDevOffsets} />
      )}
    </div>
  )
}
