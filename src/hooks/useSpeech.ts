// 轻量语音朗读：封装浏览器原生 speechSynthesis，中英文均可，无需后端与密钥。
// 语音是学习模块的增强能力——不支持时所有题目仍可完整阅读作答。

import { useCallback, useEffect, useRef } from 'react'

export type SpeechLang = 'zh-CN' | 'en-US'

export function useSpeech() {
  const supported =
    typeof window !== 'undefined' && typeof window.speechSynthesis !== 'undefined'
  const voiceCache = useRef<SpeechSynthesisVoice[]>([])

  // 语音列表在部分浏览器异步加载，挂载时触发一次加载并监听更新
  useEffect(() => {
    if (!supported) return
    const load = () => {
      voiceCache.current = window.speechSynthesis.getVoices()
    }
    load()
    window.speechSynthesis.onvoiceschanged = load
    return () => {
      window.speechSynthesis.onvoiceschanged = null
      try {
        window.speechSynthesis.cancel()
      } catch {
        /* ignore */
      }
    }
  }, [supported])

  const speak = useCallback(
    (text: string, lang: SpeechLang = 'zh-CN') => {
      if (!supported || !text) return
      try {
        const synth = window.speechSynthesis
        synth.cancel()
        const utter = new SpeechSynthesisUtterance(text)
        utter.lang = lang
        utter.rate = lang === 'en-US' ? 0.82 : 0.96
        utter.pitch = 1.15
        utter.volume = 1
        const voices = voiceCache.current.length ? voiceCache.current : synth.getVoices()
        const prefix = lang.toLowerCase().slice(0, 2)
        // 优先精确匹配（zh-CN / en-US），退而求其次匹配语言前缀
        const voice =
          voices.find((v) => v.lang?.toLowerCase() === lang.toLowerCase()) ??
          voices.find((v) => v.lang?.toLowerCase().startsWith(prefix))
        if (voice) utter.voice = voice
        synth.speak(utter)
      } catch {
        /* 朗读失败不影响答题 */
      }
    },
    [supported],
  )

  const cancel = useCallback(() => {
    if (!supported) return
    try {
      window.speechSynthesis.cancel()
    } catch {
      /* ignore */
    }
  }, [supported])

  return { supported, speak, cancel }
}
