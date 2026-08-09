import { useCallback, useEffect, useRef, useState } from 'react'
import { sendVoiceChatStream } from '../api'
import { TARGET_RATE, WavRecorder } from '../recorder'
import { VadRecorder } from '../vadRecorder'

export type VoiceStatus = 'idle' | 'listening' | 'recording' | 'thinking' | 'speaking'

export interface VoiceReply {
  heard: string // 识别出的孩子的话
  text: string // 角色回复文本（流式逐句累积）
}

interface QueuedSentence {
  url: string
  text: string
}

/**
 * 与场景角色语音对话：支持按住说话与免手持（VAD 自动断句），同一 session 多轮。
 * voice 为手动指定的音色 id，留空则由后端用角色默认音色。
 *
 * 播放采用「顺序播放队列」：后端 SSE 逐句推送合成好的句子，前端边收边播，
 * 第一句到达即开播，后续句子在播放间隙并行合成，显著降低首音等待（见 VOICE_SOLUTION §4 P2）。
 */
export function useVoiceChat(characterId: string, voice = '') {
  const [status, setStatus] = useState<VoiceStatus>('idle')
  const [reply, setReply] = useState<VoiceReply | null>(null)
  const [handsFree, setHandsFree] = useState(false)
  const [micLevel, setMicLevel] = useState(0)
  const sessionId = useRef(
    `session-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
  )
  const recorder = useRef<WavRecorder | null>(null)
  const vad = useRef<VadRecorder | null>(null)
  const audioRef = useRef<HTMLAudioElement | null>(null)
  const characterRef = useRef(characterId)
  characterRef.current = characterId
  // 用 ref 读音色：录音过程中改音色也能立刻用上，且不会让回调重新创建
  const voiceRef = useRef(voice)
  voiceRef.current = voice

  // ---- 流式顺序播放队列 ----
  const queueRef = useRef<QueuedSentence[]>([])
  const playingRef = useRef(false)
  const streamDoneRef = useRef(false)
  const submittingRef = useRef(false)

  /** 停止当前回放并解绑回调，避免过期 onended 破坏状态机。 */
  const stopPlayback = useCallback(() => {
    const old = audioRef.current
    if (old) {
      old.onended = null
      old.onerror = null
      old.pause()
      audioRef.current = null
    }
  }, [])

  /** 播放一句并注册结束回调；异常也当作结束处理，保证队列不卡死。 */
  const playSentence = useCallback(
    (url: string, onEnd: () => void) => {
      stopPlayback()
      const audio = new Audio(url)
      audioRef.current = audio
      setStatus('speaking')
      const finish = () => {
        if (audioRef.current !== audio) return
        audioRef.current = null
        onEnd()
      }
      audio.onended = finish
      audio.onerror = finish
      audio.play().catch(finish)
    },
    [stopPlayback],
  )

  /** 恢复聆听（免手持）或回到空闲。 */
  const resumeIdle = useCallback(() => {
    if (vad.current) {
      vad.current.resume()
      setStatus('listening')
    } else {
      setStatus('idle')
    }
  }, [])

  /** 顺序抽取下一句播放；队列空且流已结束则恢复聆听。 */
  const pump = useCallback(() => {
    if (playingRef.current) return
    const next = queueRef.current.shift()
    if (!next) {
      if (streamDoneRef.current) resumeIdle()
      return
    }
    playingRef.current = true
    playSentence(next.url, () => {
      playingRef.current = false
      pump()
    })
  }, [playSentence, resumeIdle])

  /** 清空队列与播放状态（开始新一轮 / 切换角色时调用）。 */
  const resetPlayback = useCallback(() => {
    stopPlayback()
    queueRef.current = []
    playingRef.current = false
    streamDoneRef.current = false
  }, [stopPlayback])

  /** 发送一段 wav 并处理流式回答（两种模式共用）。 */
  const submitVoice = useCallback(
    async (blob: Blob) => {
      // 防重入：VAD 回声/边界可能把同一段录音重复提交（见 VOICE_SOLUTION §5.1）
      if (submittingRef.current) return
      submittingRef.current = true
      vad.current?.pause()
      resetPlayback()
      setStatus('thinking')
      const sentCharacter = characterRef.current
      // 仅在未切换角色时才采纳事件，避免声音/文案串台
      const ifSame = (fn: () => void) => {
        if (characterRef.current === sentCharacter) fn()
      }
      try {
        await sendVoiceChatStream(sessionId.current, blob, sentCharacter, voiceRef.current, {
          onAsr: (text) => ifSame(() => setReply((r) => ({ heard: text, text: r?.text ?? '' }))),
          onSentence: (s) =>
            ifSame(() => {
              setReply((r) => ({ heard: r?.heard ?? '', text: (r?.text ?? '') + s.text }))
              queueRef.current.push({ url: s.audio_url, text: s.text })
              pump()
            }),
          onDone: (d) =>
            ifSame(() => {
              streamDoneRef.current = true
              setReply((r) => ({ heard: r?.heard ?? '', text: r?.text || d.reply_text }))
              if (!playingRef.current && queueRef.current.length === 0) resumeIdle()
            }),
          onError: (message) =>
            ifSame(() => {
              streamDoneRef.current = true
              setReply({ heard: '', text: message })
              resumeIdle()
            }),
        })
      } catch {
        ifSame(() => {
          setReply({ heard: '', text: '哎呀，魔法信号不太好，我们再试一次吧！' })
          resumeIdle()
        })
      } finally {
        submittingRef.current = false
      }
    },
    [resetPlayback, pump, resumeIdle],
  )

  // ---------- 按住说话模式 ----------
  const startRecording = useCallback(async () => {
    if (handsFree || recorder.current || status === 'thinking') return
    stopPlayback()
    const rec = new WavRecorder()
    recorder.current = rec
    try {
      await rec.start()
      if (recorder.current !== rec) {
        // 启动期间已被松开/卸载，释放麦克风
        void rec.stop()
        return
      }
      setStatus('recording')
    } catch {
      if (recorder.current === rec) recorder.current = null
      setReply({ heard: '', text: '需要打开麦克风权限，我才能听到你说话哦！' })
    }
  }, [handsFree, status, stopPlayback])

  const stopRecording = useCallback(async () => {
    // 不以 status 为准：快速点按时 status 可能还没到 recording，但麦克风必须释放
    const rec = recorder.current
    if (!rec) return
    recorder.current = null
    let blob: Blob | null = null
    try {
      blob = await rec.stop()
    } catch {
      blob = null
    }
    // 不足 300ms 的音频视为误触，丢弃
    const minBytes = 44 + TARGET_RATE * 2 * 0.3
    if (!blob || blob.size < minBytes) {
      setStatus((s) => (s === 'recording' ? 'idle' : s))
      return
    }
    await submitVoice(blob)
  }, [submitVoice])

  // ---------- 免手持模式 ----------
  const enableHandsFree = useCallback(async () => {
    if (vad.current) return
    stopPlayback()
    try {
      const v = new VadRecorder({
        onSpeechStart: () => setStatus('recording'),
        onSpeechEnd: (wav) => void submitVoice(wav),
        onLevel: setMicLevel,
      })
      await v.start()
      vad.current = v
      setHandsFree(true)
      setStatus('listening')
    } catch {
      setReply({ heard: '', text: '需要打开麦克风权限，我才能听到你说话哦！' })
    }
  }, [submitVoice, stopPlayback])

  const disableHandsFree = useCallback(() => {
    vad.current?.stop()
    vad.current = null
    setHandsFree(false)
    setMicLevel(0)
    setStatus((s) => (s === 'listening' || s === 'recording' ? 'idle' : s))
  }, [])

  const toggleHandsFree = useCallback(() => {
    if (vad.current) disableHandsFree()
    else void enableHandsFree()
  }, [disableHandsFree, enableHandsFree])

  // 切换角色（场景）：停掉上一个角色的语音回放并清空气泡，改由问候语展示
  useEffect(() => {
    resetPlayback()
    setReply(null)
    if (vad.current) {
      vad.current.resume()
      setStatus((s) => (s === 'speaking' || s === 'thinking' ? 'listening' : s))
    } else {
      setStatus((s) => (s === 'speaking' || s === 'thinking' ? 'idle' : s))
    }
  }, [characterId, resetPlayback])

  // 卸载时释放麦克风与音频回放
  useEffect(() => {
    return () => {
      vad.current?.stop()
      vad.current = null
      const rec = recorder.current
      recorder.current = null
      if (rec) void rec.stop()
      const audio = audioRef.current
      if (audio) {
        audio.onended = null
        audio.onerror = null
        audio.pause()
      }
    }
  }, [])

  return {
    status,
    reply,
    handsFree,
    micLevel,
    startRecording,
    stopRecording,
    toggleHandsFree,
  }
}
