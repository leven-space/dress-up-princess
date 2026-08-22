import { useRef, useState } from 'react'
import { useVoiceChat } from '../hooks/useVoiceChat'
import type { VoiceStatus } from '../hooks/useVoiceChat'
import { useVoiceSettings } from '../hooks/useVoiceSettings'
import VoicePicker from './VoicePicker'
import { findCharacter } from '../data/characters'

interface VoiceChatProps {
  characterId: string
  /** 收起整块语音对话（由外层显隐开关控制）。 */
  onHide?: () => void
}

const STATUS_HINT: Record<VoiceStatus, string> = {
  idle: '按住和我说话',
  listening: '我在听哦，直接说吧',
  recording: '我在听，说完松开哦',
  thinking: '让我想一想…',
  speaking: '我在说话啦',
}

const HANDSFREE_HINT: Record<VoiceStatus, string> = {
  idle: '我在听哦，直接说吧',
  listening: '我在听哦，直接说吧',
  recording: '你说，我记着呢…',
  thinking: '让我想一想…',
  speaking: '我在说话啦',
}

interface Pos {
  left: number
  top: number
}

/** 浮在舞台上的语音对话：可自由拖动的悬浮麦克风（按住说话 / 免手持）。不显示气泡，避免遮挡换装效果。 */
export default function VoiceChat({ characterId, onHide }: VoiceChatProps) {
  const {
    catalog,
    catalogError,
    loadingCatalog,
    loadCatalog,
    voiceOf,
    isCustom,
    setVoice,
    resetVoice,
  } = useVoiceSettings()
  const voice = voiceOf(characterId)

  const {
    status,
    handsFree,
    micLevel,
    startRecording,
    stopRecording,
    toggleHandsFree,
  } = useVoiceChat(characterId, voice)

  const rootRef = useRef<HTMLDivElement>(null)
  const dragRef = useRef<{ dx: number; dy: number } | null>(null)
  const [pos, setPos] = useState<Pos | null>(null)
  const [pickerOpen, setPickerOpen] = useState(false)

  const openPicker = () => {
    setPickerOpen(true)
    void loadCatalog()
  }

  const onHandleDown = (e: React.PointerEvent) => {
    e.preventDefault()
    const el = rootRef.current
    const parent = el?.offsetParent as HTMLElement | null
    if (!el || !parent) return
    const rect = el.getBoundingClientRect()
    dragRef.current = { dx: e.clientX - rect.left, dy: e.clientY - rect.top }
    e.currentTarget.setPointerCapture(e.pointerId)
  }

  const onHandleMove = (e: React.PointerEvent) => {
    const drag = dragRef.current
    const el = rootRef.current
    const parent = el?.offsetParent as HTMLElement | null
    if (!drag || !el || !parent) return
    const prect = parent.getBoundingClientRect()
    const maxLeft = prect.width - el.offsetWidth
    const maxTop = prect.height - el.offsetHeight
    const left = Math.max(0, Math.min(e.clientX - prect.left - drag.dx, maxLeft))
    const top = Math.max(0, Math.min(e.clientY - prect.top - drag.dy, maxTop))
    setPos({ left, top })
  }

  const onHandleUp = (e: React.PointerEvent) => {
    dragRef.current = null
    try {
      e.currentTarget.releasePointerCapture(e.pointerId)
    } catch {
      /* ignore */
    }
  }

  return (
    <>
      <div
        ref={rootRef}
        className="voice-controls"
        style={pos ? { left: pos.left, top: pos.top, right: 'auto' } : undefined}
      >
        {onHide && (
          <button
            className="voice-hide-btn"
            onClick={onHide}
            aria-label="收起语音对话"
            title="收起语音对话"
          >
            ×
          </button>
        )}
        <div
          className="voice-drag-handle"
          onPointerDown={onHandleDown}
          onPointerMove={onHandleMove}
          onPointerUp={onHandleUp}
          onPointerCancel={onHandleUp}
          title="拖动我可以移动"
          aria-label="拖动移动麦克风"
        >
          ⠿
        </div>
        <button
          className={`handsfree-toggle ${handsFree ? 'on' : ''}`}
          onClick={toggleHandsFree}
          aria-label="免手持聊天"
        >
          {handsFree ? '自由聊 开' : '自由聊 关'}
        </button>
        <button
          className={`voice-pick-btn ${isCustom(characterId) ? 'custom' : ''}`}
          onClick={openPicker}
          aria-label="挑选声音"
        >
          🎵 挑声音
        </button>
        <div className="mic-wrap">
          {handsFree && (status === 'listening' || status === 'recording') && (
            <span
              className="mic-ripple"
              style={{ transform: `scale(${1 + micLevel * 0.9})` }}
            />
          )}
          <button
            className={`mic-button ${status} ${handsFree ? 'handsfree' : ''}`}
            disabled={status === 'thinking' || status === 'speaking' || handsFree}
            onPointerDown={(e) => {
              e.preventDefault()
              if (!handsFree) void startRecording()
            }}
            onPointerUp={(e) => {
              e.preventDefault()
              if (!handsFree) void stopRecording()
            }}
            onPointerLeave={() => {
              if (!handsFree && status === 'recording') void stopRecording()
            }}
            onContextMenu={(e) => e.preventDefault()}
            aria-label="按住说话"
          >
            {status === 'recording' ? '🔴' : status === 'listening' ? '👂' : '🎤'}
          </button>
        </div>
        <span className="mic-hint">
          {handsFree ? HANDSFREE_HINT[status] : STATUS_HINT[status]}
        </span>
      </div>

      {pickerOpen && (
        <VoicePicker
          characterName={findCharacter(characterId).name}
          currentVoice={voice}
          isCustom={isCustom(characterId)}
          catalog={catalog}
          loading={loadingCatalog}
          error={catalogError}
          onRetry={() => void loadCatalog()}
          onSelect={(v) => setVoice(characterId, v)}
          onReset={() => resetVoice(characterId)}
          onClose={() => setPickerOpen(false)}
        />
      )}
    </>
  )
}
