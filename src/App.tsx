import { useEffect, useState } from 'react'
import Stage from './components/Stage'
import CategoryTabs from './components/CategoryTabs'
import ItemGrid from './components/ItemGrid'
import Calibrator from './components/Calibrator'
import SceneSwitcher from './components/SceneSwitcher'
import ModelSwitcher from './components/ModelSwitcher'
import GalleryModal from './components/GalleryModal'
import VoiceChat from './components/VoiceChat'
import StagePreview from './components/StagePreview'
import { useGallery } from './hooks/useGallery'
import { CATEGORIES, EMPTY_SELECTION } from './data/items'
import type { Category, ItemOffset, Selection } from './data/items'
import { DEFAULT_SCENE } from './data/scenes'
import { DEFAULT_MODEL } from './data/models'
import { findScene, findItemGen, itemsOfGen, findModelGen, useRegistry, refreshAssets } from './data/registry'
import { deleteAsset } from './api/gen'
import type { Look } from './data/gallery'
import CreateModal from './components/CreateModal'
import ItemCreateModal from './components/ItemCreateModal'
import CharacterCreateModal from './components/CharacterCreateModal'
import ConfirmModal from './components/ConfirmModal'
import { useAiLimit, fetchStatus } from './data/aiLimitStore'
import { useVoiceChatVisibility } from './hooks/useVoiceChatVisibility'
import DayGame from './game/DayGame'
import './App.css'

const DEV_MODE = new URLSearchParams(window.location.search).has('dev')

type AppMode = 'day' | 'dressup'

const newId = (): string =>
  typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `look_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`

export default function App() {
  // 玩法模式：默认进入「小公主的一天」，可切到自由换装屋；selection / model 两种模式共用
  const [mode, setMode] = useState<AppMode>('day')
  const [selection, setSelection] = useState<Selection>(EMPTY_SELECTION)
  const [activeCategory, setActiveCategory] = useState<Category>('hair')
  const [scene, setScene] = useState<string>(DEFAULT_SCENE)
  const [model, setModel] = useState<string>(DEFAULT_MODEL)
  const [galleryOpen, setGalleryOpen] = useState(false)
  const [toast, setToast] = useState<string | null>(null)
  const [devOffsets, setDevOffsets] = useState<Record<string, ItemOffset>>({})
  const { looks, add, remove } = useGallery()

  // 订阅 UGC 注册表：自定义场景/服饰增删后本组件重渲染
  useRegistry()
  // 订阅 AI 限额状态（剩余次数）
  const { status: quota } = useAiLimit()
  useEffect(() => {
    fetchStatus()
  }, [])
  // 语音对话悬浮组件的显隐设置（持久化）
  const { visible: voiceVisible, setVisible: setVoiceVisible } = useVoiceChatVisibility()
  const [createOpen, setCreateOpen] = useState(false)
  const [itemCreateOpen, setItemCreateOpen] = useState(false)
  const [itemCreateCategory, setItemCreateCategory] = useState<Category>('hair')
  const [modelCreateOpen, setModelCreateOpen] = useState(false)
  // 放大查看：把当前搭配移到最前台全屏显示
  const [previewOpen, setPreviewOpen] = useState(false)
  // 待确认删除的自制素材（kind 决定调哪个接口）
  const [pendingDel, setPendingDel] = useState<
    { kind: 'scenes' | 'items' | 'models'; id: string; name: string; thumb?: string } | null
  >(null)

  const toggleItem = (id: string) => {
    const it = findItemGen(id)
    if (!it) return
    setSelection((prev) => ({
      ...prev,
      [it.category]: prev[it.category] === id ? null : id,
    }))
  }

  const randomize = () => {
    const next = { ...EMPTY_SELECTION }
    for (const cat of CATEGORIES) {
      const list = itemsOfGen(cat.key)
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

  // 删除入口只负责弹确认，真正的删除在 confirmDelete
  const askDeleteScene = (id: string) => {
    const s = findScene(id)
    setPendingDel({ kind: 'scenes', id, name: s?.name ?? '这个场景', thumb: s?.thumb })
  }

  const askDeleteItem = (id: string) => {
    const it = findItemGen(id)
    setPendingDel({ kind: 'items', id, name: it?.name ?? '这件衣服', thumb: it?.thumb })
  }

  const askDeleteModel = (id: string) => {
    const m = findModelGen(id)
    setPendingDel({ kind: 'models', id, name: m?.name ?? '这个朋友', thumb: m?.thumb })
  }

  const confirmDelete = async () => {
    if (!pendingDel) return
    const { kind, id } = pendingDel
    setPendingDel(null)
    try {
      await deleteAsset(kind, id)
      if (kind === 'items') {
        // 正穿在身上的那件被删了：顺手脱下来，否则会留个找不到素材的悬空选中
        setSelection((prev) => {
          const next = { ...prev }
          for (const c of CATEGORIES) if (next[c.key] === id) next[c.key] = null
          return next
        })
      } else if (kind === 'models') {
        // 当前角色被删了，退回默认角色，否则 Stage 会找不到底图
        setModel((prev) => (prev === id ? DEFAULT_MODEL : prev))
      } else if (scene === id) {
        setScene(DEFAULT_SCENE) // 当前场景被删了，退回默认场景
      }
      await refreshAssets()
      showToast(
        kind === 'items' ? '衣服删掉啦' : kind === 'models' ? '朋友删掉啦' : '场景删掉啦',
      )
    } catch {
      showToast('删除失败了，再试一次～')
    }
  }

  return (
    <div className="app">
      <header className="app-header">
        <img className="app-logo" src="/assets/ui/icon_accessory.png" alt="" draggable={false} />
        <h1>小公主换装屋</h1>
        <div className="mode-switch" role="group" aria-label="切换玩法">
          <button
            type="button"
            className={`mode-switch-btn${mode === 'day' ? ' active' : ''}`}
            aria-pressed={mode === 'day'}
            aria-label="小公主的一天"
            title="小公主的一天"
            onClick={() => setMode('day')}
          >
            <span className="mode-label-full">小公主的一天</span>
            <span className="mode-label-short" aria-hidden="true">
              一天
            </span>
          </button>
          <button
            type="button"
            className={`mode-switch-btn${mode === 'dressup' ? ' active' : ''}`}
            aria-pressed={mode === 'dressup'}
            aria-label="自由换装屋"
            title="自由换装屋"
            onClick={() => setMode('dressup')}
          >
            <span className="mode-label-full">自由换装屋</span>
            <span className="mode-label-short" aria-hidden="true">
              换装
            </span>
          </button>
        </div>
        <div className="header-actions">
          {mode === 'dressup' && (
            <>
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
            </>
          )}
          <button className="action-btn album" onClick={() => setGalleryOpen(true)}>
            <img src="/assets/ui/icon_album.png" alt="" draggable={false} />
            <span className="btn-label">相册</span>
            {looks.length > 0 && <span className="badge">{looks.length}</span>}
          </button>
          {mode === 'dressup' && (
            <button className="action-btn preview" onClick={() => setPreviewOpen(true)}>
              <span className="btn-label">放大查看</span>
            </button>
          )}
          {/* 今日 AI 体验剩余次数（每天 12:00 重置），仅展示指标 */}
          {quota?.enabled && (
            <button
              className="action-btn quota"
              title="今日 AI 体验剩余次数（每天 12:00 重置）"
            >
              <span className="btn-label">今日剩 {quota.remaining ?? quota.daily_quota}</span>
            </button>
          )}
          {mode === 'dressup' && (
            <button
              className={`action-btn voice ${voiceVisible ? '' : 'off'}`}
              onClick={() => setVoiceVisible(!voiceVisible)}
              title="显示或隐藏语音对话"
            >
              <span className="btn-icon" aria-hidden="true">🎤</span>
              <span className="btn-label">{voiceVisible ? '语音对话' : '语音已关'}</span>
            </button>
          )}
        </div>
      </header>

      {mode === 'day' ? (
        <DayGame
          selection={selection}
          onToggleItem={toggleItem}
          model={model}
          onSelectModel={setModel}
          onCreateModel={() => setModelCreateOpen(true)}
          onDeleteModel={askDeleteModel}
          onDeleteItem={askDeleteItem}
          devMode={DEV_MODE}
        />
      ) : (
        <main className="app-main">
          <div className="stage-wrap">
            <Stage
              selection={selection}
              scene={findScene(scene)}
              model={findModelGen(model)}
              devOffsets={DEV_MODE ? devOffsets : undefined}
            />
            <ModelSwitcher
              current={model}
              onSelect={setModel}
              onCreate={() => setModelCreateOpen(true)}
              onDelete={askDeleteModel}
            />
            {voiceVisible && (
              <VoiceChat
                characterId={findScene(scene).character_id ?? scene}
                onHide={() => setVoiceVisible(false)}
              />
            )}
            <SceneSwitcher
              current={scene}
              onSelect={setScene}
              onCreate={() => setCreateOpen(true)}
              onDelete={askDeleteScene}
            />
          </div>
          <section className="panel">
            <CategoryTabs active={activeCategory} onChange={setActiveCategory} />
            <ItemGrid
              category={activeCategory}
              selectedId={selection[activeCategory]}
              onToggle={toggleItem}
              onCreate={(c) => {
                setItemCreateCategory(c)
                setItemCreateOpen(true)
              }}
              onDelete={askDeleteItem}
            />
          </section>
        </main>
      )}

      {toast && <div className="toast">{toast}</div>}

      {galleryOpen && (
        <GalleryModal
          looks={looks}
          onClose={() => setGalleryOpen(false)}
          onLoad={loadLook}
          onDelete={remove}
        />
      )}

      {mode === 'dressup' && DEV_MODE && (
        <Calibrator selection={selection} devOffsets={devOffsets} onChange={setDevOffsets} />
      )}

      {createOpen && (
        <CreateModal onClose={() => setCreateOpen(false)} onCreated={refreshAssets} />
      )}

      {itemCreateOpen && (
        <ItemCreateModal
          category={itemCreateCategory}
          onClose={() => setItemCreateOpen(false)}
          onCreated={refreshAssets}
        />
      )}

      {modelCreateOpen && (
        <CharacterCreateModal
          onClose={() => setModelCreateOpen(false)}
          onCreated={refreshAssets}
        />
      )}

      {pendingDel && (
        <ConfirmModal
          title={`「${pendingDel.name}」不要了吗？`}
          thumb={pendingDel.thumb}
          onConfirm={confirmDelete}
          onCancel={() => setPendingDel(null)}
        />
      )}

      {previewOpen && (
        <StagePreview
          selection={selection}
          scene={findScene(scene)}
          model={findModelGen(model)}
          onClose={() => setPreviewOpen(false)}
        />
      )}
    </div>
  )
}
