import { useCallback, useEffect, useState } from 'react'
import type { Look } from '../data/gallery'

const STORAGE_KEY = 'dressup-gallery'

function load(): Look[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? (parsed as Look[]) : []
  } catch {
    return []
  }
}

export function useGallery() {
  const [looks, setLooks] = useState<Look[]>(load)

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(looks))
    } catch {
      // 存储不可用时静默降级为内存态
    }
  }, [looks])

  const add = useCallback((look: Look) => {
    setLooks((prev) => [look, ...prev])
  }, [])

  const remove = useCallback((id: string) => {
    setLooks((prev) => prev.filter((l) => l.id !== id))
  }, [])

  return { looks, add, remove }
}
