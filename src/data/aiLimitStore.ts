// AI 调用每日限额的前端状态：仅做「今日剩余 N 次 / 12:00 重置」轻量展示。
// 配额计数与拦截都在后端（quota.py + AILimitMiddleware）完成；前端只订阅指标。
import { useSyncExternalStore } from 'react'

export interface QuotaStatus {
  enabled: boolean
  daily_quota: number
  used: number
  /** 开关关闭时为 null；开启时为剩余次数。 */
  remaining: number | null
  resets_at: string
  now: string
  allowed: boolean
}

let status: QuotaStatus | null = null
const listeners = new Set<() => void>()
let version = 0

function notify(): void {
  version++
  listeners.forEach((l) => l())
}

export function subscribe(cb: () => void): () => void {
  listeners.add(cb)
  return () => {
    listeners.delete(cb)
  }
}

/** 组件订阅：限额状态变化时重渲染。 */
export function useAiLimit(): { status: QuotaStatus | null } {
  useSyncExternalStore(subscribe, () => version, () => version)
  return { status }
}

/** 拉取 /api/ai-limit-status，更新「今日剩余 N 次」指标。 */
export async function fetchStatus(): Promise<void> {
  try {
    const res = await fetch('/api/ai-limit-status')
    if (res.ok) {
      status = (await res.json()) as QuotaStatus
      notify()
    }
  } catch {
    /* 拉取失败不阻塞体验，下次再试 */
  }
}
