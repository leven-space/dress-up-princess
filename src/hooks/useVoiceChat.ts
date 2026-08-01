import { useCallback, useEffect, useRef, useState } from 'react'
import { sendVoiceChat } from '../api'
import { TARGET_RATE, WavRecorder } from '../recorder'
import { VadRecorder } from '../vadRecorder'

export type VoiceStatus = 'idle' | 'listening' | 'recording' | 'thinking' | 'speaking'

export interface VoiceReply {
  heard: string // 识别出的孩子的话
  text: string // 角色回复文本
}

/**
 * 与场景角色语音对话：支持按住说话与免手持（VAD 自动断句），同一 session 多轮。
 * voice 为手动指定的音色 id，留空则由后端用角色默认音色。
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

  const playReply = useCallback(
    (url: string | null) => {
      stopPlayback()
      const resumeIdle = () => {
        if (vad.current) {
          vad.current.resume()
          setStatus('listening')
        } else {
          setStatus('idle')
        }
      }
      if (!url) {
        resumeIdle()
        return
      }
      const audio = new Audio(url)
      audioRef.current = audio
      setStatus('speaking')
      const backToIdle = () => {
        // 仅当自己仍是当前音频时才恢复状态，防止旧回调在新语音播放中误恢复聆听
        if (audioRef.current !== audio) return
        audioRef.current = null
        resumeIdle()
      }
      audio.onended = backToIdle
      audio.onerror = backToIdle
      audio.play().catch(backToIdle)
    },
    [stopPlayback],
  )

  /** 发送一段 wav 并处理回答（两种模式共用）。 */
  const submitVoice = useCallback(
    async (blob: Blob) => {
      vad.current?.pause()
      setStatus('thinking')
      const sentCharacter = characterRef.current
      try {
        const result = await sendVoiceChat(
          sessionId.current,
          blob,
          sentCharacter,
          voiceRef.current,
        )
        // 等待期间切换了场景角色：丢弃旧角色的回复，避免声音/文案串台
        if (characterRef.current !== sentCharacter) return
        setReply({ heard: result.asr_text ?? '', text: result.reply_text })
        playReply(result.audio_url)
      } catch {
        if (characterRef.current !== sentCharacter) return
        setReply({ heard: '', text: '哎呀，魔法信号不太好，我们再试一次吧！' })
        if (vad.current) {
          vad.current.resume()
          setStatus('listening')
        } else {
          setStatus('idle')
        }
      }
    },
    [playReply],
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
    stopPlayback()
    setReply(null)
    if (vad.current) {
      vad.current.resume()
      setStatus((s) => (s === 'speaking' || s === 'thinking' ? 'listening' : s))
    } else {
      setStatus((s) => (s === 'speaking' || s === 'thinking' ? 'idle' : s))
    }
  }, [characterId, stopPlayback])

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
