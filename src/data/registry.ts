// UGC 资产注册表：把后端 /api/gen/assets 返回的自定义清单与内置清单合并，
// 作为一个单一数据源喂给 React 组件。
//
// 为什么不用 Context：数据函数（itemsOf/findItem/findModel/findScene）被 6+ 处
// 直接 import，引 Context 要做一次大重构。这里用「模块级可变缓存 + 版本号 +
// useSyncExternalStore」实现最小侵入的响应式更新——组件调 useRegistry() 订阅，
// 数据变化时自动重渲染；读数据仍走普通函数 getScenes()/findScene()。
import { useSyncExternalStore } from 'react'
import { SCENES as BUILTIN_SCENES, type Scene } from './scenes'
import { ITEMS, itemsOf as builtinItemsOf, type DressItem, type Category } from './items'
import { MODELS, type Model, type UgcModel } from './models'
import { getAssets, type UgcScene, type UgcItem } from '../api/gen'

let version = 0
const listeners = new Set<() => void>()

let ugcScenes: UgcScene[] = []
let ugcItems: UgcItem[] = []
let ugcModels: UgcModel[] = []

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

export function getVersion(): number {
  return version
}

/** 组件里调一下即可在注册表变化时触发重渲染。getSnapshot 返回稳定的 number，不会死循环。 */
export function useRegistry(): number {
  return useSyncExternalStore(subscribe, getVersion, getVersion)
}

/** 写入后端返回的 UGC 清单（内置清单不动，根因是 id 永不冲突，UGC 一律 u_ 前缀）。 */
export function setUgcAssets(data: {
  scenes?: UgcScene[]
  items?: UgcItem[]
  models?: UgcModel[]
}): void {
  ugcScenes = data.scenes ?? []
  ugcItems = data.items ?? []
  ugcModels = data.models ?? []
  notify()
}

/** 启动时（main.tsx）或增删后调用，从后端重新拉取并把结果写进注册表。 */
export async function refreshAssets(): Promise<void> {
  try {
    const data = await getAssets()
    setUgcAssets(data)
  } catch (e) {
    // 拉取失败不应拖垮整个游戏：静默跳过，内置素材照常可用。
    console.warn('[registry] 拉取自定义素材失败，仅显示内置：', e)
  }
}

/** 内置场景（在前）+ 自定义场景（在后）。 */
export function getScenes(): Scene[] {
  return [...BUILTIN_SCENES, ...ugcScenes]
}

/** 按 id 找场景，内置与自定义通吃；找不到回退内置第一个。 */
export function findScene(id: string): Scene {
  const all = getScenes()
  return all.find((s) => s.id === id) ?? BUILTIN_SCENES[0]
}

/** 是否自定义素材（仅 u_ 前缀可删除）。 */
export function isUgc(id: string): boolean {
  return id.startsWith('u_')
}

/** 内置服饰（在前）+ 自定义服饰（在后），按类目筛选。 */
export function itemsOfGen(category: Category): DressItem[] {
  const ugc = ugcItems.filter((i) => i.category === category) as DressItem[]
  return [...builtinItemsOf(category), ...ugc]
}

/** 全部服饰（内置 + UGC），用于 Stage 叠穿时按 id 查找。 */
export function allItems(): DressItem[] {
  return [...ITEMS, ...(ugcItems as DressItem[])]
}

/** 按 id 找服饰，内置与自定义通吃。 */
export function findItemGen(id: string): DressItem | undefined {
  return allItems().find((i) => i.id === id)
}

/** 内置角色（在前）+ 自定义角色（在后）。两者字段完全一致，合并为 Model[]。 */
export function allModels(): Model[] {
  return [...MODELS, ...(ugcModels as Model[])]
}

/** 按 id 找角色，内置与自定义通吃；找不到回退内置第一个。 */
export function findModelGen(id: string): Model {
  return allModels().find((m) => m.id === id) ?? MODELS[0]
}
