import { useState } from 'react'
import Stage from './components/Stage'
import CategoryTabs from './components/CategoryTabs'
import ItemGrid from './components/ItemGrid'
import Calibrator from './components/Calibrator'
import { CATEGORIES, EMPTY_SELECTION, findItem, itemsOf } from './data/items'
import type { Category, ItemOffset, Selection } from './data/items'
import './App.css'

const DEV_MODE = new URLSearchParams(window.location.search).has('dev')

export default function App() {
  const [selection, setSelection] = useState<Selection>(EMPTY_SELECTION)
  const [activeCategory, setActiveCategory] = useState<Category>('hair')
  const [devOffsets, setDevOffsets] = useState<Record<string, ItemOffset>>({})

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

  return (
    <div className="app">
      <header className="app-header">
        <img className="app-logo" src="/assets/ui/icon_accessory.png" alt="" draggable={false} />
        <h1>小公主换装屋</h1>
        <div className="header-actions">
          <button className="action-btn random" onClick={randomize}>
            <img src="/assets/ui/icon_random.png" alt="" draggable={false} />
            随机搭配
          </button>
          <button className="action-btn reset" onClick={reset}>
            <img src="/assets/ui/icon_reset.png" alt="" draggable={false} />
            重新开始
          </button>
        </div>
      </header>

      <main className="app-main">
        <Stage selection={selection} devOffsets={DEV_MODE ? devOffsets : undefined} />
        <section className="panel">
          <CategoryTabs active={activeCategory} onChange={setActiveCategory} />
          <ItemGrid
            category={activeCategory}
            selectedId={selection[activeCategory]}
            onToggle={toggleItem}
          />
        </section>
      </main>

      {DEV_MODE && (
        <Calibrator selection={selection} devOffsets={devOffsets} onChange={setDevOffsets} />
      )}
    </div>
  )
}
