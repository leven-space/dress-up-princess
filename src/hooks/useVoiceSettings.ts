import { useCallback, useEffect, useState } from 'react'
import { fetchVoices } from '../api'
import type { VoiceCatalog } from '../api'

const STORAGE_KEY = 'dressup-voices'

/** 角色 id -> 手动指定的音色 id。空串/缺失表示跟随后端默认。 */
type VoiceMap = Record<string, string>

function load(): VoiceMap {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return {}
    const parsed: unknown = JSON.parse(raw)
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {}
    // 只收字符串值，防止旧版本/脏数据把非法结构带进来
    return Object.fromEntries(
      Object.entries(parsed as Record<string, unknown>).filter(
        ([, v]) => typeof v === 'string' && v,
      ),
    ) as VoiceMap
  } catch {
    return {}
  }
}

/**
 * 手动音色设置：按角色分别保存，写 localStorage 持久化。
 * 音色目录首次使用时才拉取，避免拖慢首屏。
 */
export function useVoiceSettings() {
  const [overrides, setOverrides] = useState<VoiceMap>(load)
  const [catalog, setCatalog] = useState<VoiceCatalog | null>(null)
  const [catalogError, setCatalogError] = useState(false)
  const [loadingCatalog, setLoadingCatalog] = useState(false)

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(overrides))
    } catch {
      // 存储不可用时静默降级为内存态
    }
  }, [overrides])

  /** 拉取音色目录（幂等，可重复调用做重试）。 */
  const loadCatalog = useCallback(async () => {
    if (catalog || loadingCatalog) return
    setLoadingCatalog(true)
    setCatalogError(false)
    try {
      setCatalog(await fetchVoices())
    } catch {
      setCatalogError(true)
    } finally {
      setLoadingCatalog(false)
    }
  }, [catalog, loadingCatalog])

  /** 当前角色选中的音色 id：手选优先，否则用后端默认（目录未到时为空串）。 */
  const voiceOf = useCallback(
    (characterId: string): string =>
      overrides[characterId] || catalog?.defaults[characterId] || '',
    [overrides, catalog],
  )

  /** 是否为手动指定（用于界面上标注「已自定义」）。 */
  const isCustom = useCallback(
    (characterId: string): boolean => Boolean(overrides[characterId]),
    [overrides],
  )

  const setVoice = useCallback((characterId: string, voiceId: string) => {
    setOverrides((prev) => ({ ...prev, [characterId]: voiceId }))
  }, [])

  /** 恢复该角色的默认音色。 */
  const resetVoice = useCallback((characterId: string) => {
    setOverrides((prev) => {
      if (!(characterId in prev)) return prev
      const next = { ...prev }
      delete next[characterId]
      return next
    })
  }, [])

  return {
    catalog,
    catalogError,
    loadingCatalog,
    loadCatalog,
    voiceOf,
    isCustom,
    setVoice,
    resetVoice,
  }
}
