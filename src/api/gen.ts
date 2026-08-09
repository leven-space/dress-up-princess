// 在线组件生成后端（/api/gen/*）的前端薄封装。
// 相对路径：开发时由 vite 代理到 :8100，Docker 同源，无需写死域名。

import { authFetch } from '../api'

export interface GenOption {
  key: string
  label: string
  emoji: string
}

export interface GenStep {
  key: string
  title: string
  options: GenOption[]
}

export interface UgcScene {
  id: string
  name: string
  bg: string
  thumb: string
  character_id?: string
  params?: Record<string, string>
  prompt?: string
  created_at?: number
}

export interface UgcItem {
  id: string
  name: string
  category: string
  layer: string
  thumb: string
  offset?: { dx: number; dy: number; scale: number }
  params?: Record<string, string>
  prompt?: string
  created_at?: number
}

export interface UgcModel {
  id: string
  name: string
  base: string
  base_bald: string
  thumb: string
  params?: Record<string, string>
  prompt?: string
  created_at?: number
}

export type JobStatus =
  | 'queued'
  | 'generating'
  | 'preview'
  | 'committed'
  | 'discarded'
  | 'failed'

export interface JobJson {
  job_id: string
  kind: string
  status: JobStatus
  progress: number
  message: string
  preview: { bg?: string; thumb?: string; base?: string; base_bald?: string }
  suggested_name: string
  error: string
  low_quality: boolean
  coverage: number
  asset: UgcScene | UgcItem | UgcModel | null
}

export interface AssetsJson {
  version: number
  scenes: UgcScene[]
  items: UgcItem[]
  models: UgcModel[]
}

export interface OptionsJson {
  ready: boolean
  scene: { kind: string; steps: GenStep[] }
  item: { kind: string; categories: Record<string, GenStep[]> }
  model: { kind: string; steps: GenStep[] }
}

async function json<T>(url: string, init?: RequestInit): Promise<T> {
  const r = await authFetch(url, {
    headers: { 'Content-Type': 'application/json' },
    ...init,
  })
  if (!r.ok) {
    const body = (await r.json().catch(() => ({}))) as { error?: string }
    throw new Error(body.error || `请求失败（${r.status}）`)
  }
  return (await r.json()) as T
}

// 创建向导的选项树（scene / item 共用一个端点，按 kind 取用）
export const getOptions = () =>
  json<OptionsJson>('/api/gen/options')

// 提交一个生成任务，返回可轮询的 job。kind 默认 scene，服饰传 'items'。
export const createJob = (params: Record<string, string>, kind = 'scene') =>
  json<JobJson>('/api/gen/jobs', {
    method: 'POST',
    body: JSON.stringify({ kind, params }),
  })

// 轮询任务状态
export const getJob = (id: string) =>
  json<JobJson>(`/api/gen/jobs/${id}`)

// 确认入库
export const commitJob = (id: string, name: string) =>
  json<{ asset: UgcScene | UgcItem | UgcModel }>(`/api/gen/jobs/${id}/commit`, {
    method: 'POST',
    body: JSON.stringify({ name }),
  })

// 用同样的选项再画一张：服务端会丢掉旧预览再另起任务，避免 tmp 图堆积
export const retryJob = (id: string) =>
  json<JobJson>(`/api/gen/jobs/${id}/retry`, { method: 'POST' })

// 丢弃预览（关掉弹窗时调用）。失败不影响用户，静默即可
export const dropJob = (id: string) =>
  fetch(`/api/gen/jobs/${id}`, { method: 'DELETE' }).catch(() => undefined)

// 拉取全量 UGC 清单
export const getAssets = () =>
  json<AssetsJson>('/api/gen/assets')

// 删除一条 UGC 资产（kind: scenes/items/models）
export const deleteAsset = (kind: string, id: string) =>
  json<{ removed: string }>(`/api/gen/assets/${kind}/${id}`, {
    method: 'DELETE',
  })
