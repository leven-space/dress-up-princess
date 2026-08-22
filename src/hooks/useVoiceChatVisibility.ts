import { useEffect, useState } from 'react'

const STORAGE_KEY = 'dressup-voice-visible'

/**
 * 语音对话悬浮组件的显隐设置，持久化到 localStorage。
 * 默认显示（true），保持历史行为；用户收起后下次进入仍保持收起状态。
 */
export function useVoiceChatVisibility() {
  const [visible, setVisibleState] = useState<boolean>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      // 缺失视为默认显示
      return raw !== 'false'
    } catch {
      return true
    }
  })

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, visible ? 'true' : 'false')
    } catch {
      // 存储不可用时静默降级为内存态
    }
  }, [visible])

  const setVisible = (v: boolean) => setVisibleState(v)
  const toggle = () => setVisibleState((v) => !v)

  return { visible, setVisible, toggle }
}
