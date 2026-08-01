import { useEffect, useRef, useState } from 'react'
import { previewVoice } from '../api'
import type { VoiceCatalog } from '../api'

interface VoicePickerProps {
  characterName: string
  /** 当前生效的音色 id（手选优先，否则为角色默认） */
  currentVoice: string
  /** 是否手动指定过（否则跟随默认） */
  isCustom: boolean
  catalog: VoiceCatalog | null
  loading: boolean
  error: boolean
  onRetry: () => void
  onSelect: (voiceId: string) => void
  onReset: () => void
  onClose: () => void
}

/** 音色手动选择面板：分组展示、点选即生效、可单独试听。 */
export default function VoicePicker({
  characterName,
  currentVoice,
  isCustom,
  catalog,
  loading,
  error,
  onRetry,
  onSelect,
  onReset,
  onClose,
}: VoicePickerProps) {
  const [playing, setPlaying] = useState<string | null>(null)
  const [failed, setFailed] = useState<string | null>(null)
  const audioRef = useRef<HTMLAudioElement | null>(null)
  // 试听是异步的，用序号丢弃过期请求，避免连点后旧音频抢播
  const reqRef = useRef(0)

  const stopAudio = () => {
    const old = audioRef.current
    if (old) {
      old.onended = null
      old.onerror = null
      old.pause()
      audioRef.current = null
    }
  }

  // 关闭面板时必须停掉试听，否则声音会一直播下去
  useEffect(() => stopAudio, [])

  const preview = async (voiceId: string) => {
    stopAudio()
    setFailed(null)
    const seq = ++reqRef.current
    setPlaying(voiceId)
    try {
      const url = await previewVoice(voiceId)
      if (reqRef.current !== seq) return
      const audio = new Audio(url)
      audioRef.current = audio
      const done = () => {
        if (audioRef.current !== audio) return
        audioRef.current = null
        setPlaying(null)
      }
      audio.onended = done
      audio.onerror = done
      await audio.play().catch(done)
    } catch {
      if (reqRef.current !== seq) return
      setPlaying(null)
      setFailed(voiceId)
    }
  }

  const choose = (voiceId: string) => {
    onSelect(voiceId)
    void preview(voiceId)
  }

  return (
    <div className="voice-modal" onClick={onClose}>
      <div className="voice-panel" onClick={(e) => e.stopPropagation()}>
        <header className="voice-panel-head">
          <h2>{characterName}的声音</h2>
          {isCustom && (
            <button className="voice-reset" onClick={onReset}>
              恢复默认
            </button>
          )}
          <button className="voice-close" onClick={onClose} aria-label="关闭">
            ×
          </button>
        </header>

        <p className="voice-tip">点一下就能换声音，还会马上念一句给你听～</p>

        {loading && <div className="voice-state">正在找声音…</div>}

        {error && (
          <div className="voice-state">
            <p>没能拿到声音清单</p>
            <button className="voice-retry" onClick={onRetry}>
              再试一次
            </button>
          </div>
        )}

        {catalog && (
          <div className="voice-groups">
            {catalog.groups.map((g) => (
              <section key={g.group} className="voice-group">
                <h3>{g.group}</h3>
                <div className="voice-grid">
                  {g.voices.map((v) => {
                    const active = v.id === currentVoice
                    return (
                      <div
                        key={v.id}
                        className={`voice-card ${active ? 'active' : ''}`}
                        onClick={() => choose(v.id)}
                        role="button"
                        tabIndex={0}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') choose(v.id)
                        }}
                      >
                        <div className="voice-card-main">
                          <span className="voice-name">{v.name}</span>
                          <span className="voice-desc">{v.desc}</span>
                        </div>
                        <button
                          className="voice-play"
                          onClick={(e) => {
                            e.stopPropagation()
                            void preview(v.id)
                          }}
                          aria-label={`试听${v.name}`}
                        >
                          {playing === v.id ? '🔊' : failed === v.id ? '↻' : '▶'}
                        </button>
                        {active && <span className="voice-check">✓</span>}
                      </div>
                    )
                  })}
                </div>
              </section>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
