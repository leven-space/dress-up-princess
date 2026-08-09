import { useState } from 'react'
import { CATEGORIES } from '../data/items'
import type { ItemOffset, Selection } from '../data/items'
import { findItemGen } from '../data/registry'

interface CalibratorProps {
  selection: Selection
  devOffsets: Record<string, ItemOffset>
  onChange: (offsets: Record<string, ItemOffset>) => void
}

const ZERO: ItemOffset = { dx: 0, dy: 0, scale: 1 }

// 开发校准模式（?dev=1 开启）：对当前已穿的某个图层微调位移/缩放，
// 结果打印到控制台，回填 src/data/items.ts 的 offset 字段。
export default function Calibrator({ selection, devOffsets, onChange }: CalibratorProps) {
  const wornIds = CATEGORIES.map((c) => selection[c.key]).filter((id): id is string => !!id)
  const [targetId, setTargetId] = useState<string>('')
  const active = wornIds.includes(targetId) ? targetId : (wornIds[0] ?? '')
  const cur = devOffsets[active] ?? ZERO

  if (wornIds.length === 0) return <div className="calibrator">校准：先穿上一件衣服</div>

  const update = (patch: Partial<ItemOffset>) => {
    const next = { ...devOffsets, [active]: { ...cur, ...patch } }
    onChange(next)
    console.log(`[calibrate] ${active}:`, JSON.stringify(next[active]))
  }

  return (
    <div className="calibrator">
      <select value={active} onChange={(e) => setTargetId(e.target.value)}>
        {wornIds.map((id) => (
          <option key={id} value={id}>
            {findItemGen(id)?.name ?? id}
          </option>
        ))}
      </select>
      <div className="calibrator-row">
        <button onClick={() => update({ dx: +(cur.dx - 0.25).toFixed(2) })}>←</button>
        <button onClick={() => update({ dx: +(cur.dx + 0.25).toFixed(2) })}>→</button>
        <button onClick={() => update({ dy: +(cur.dy - 0.25).toFixed(2) })}>↑</button>
        <button onClick={() => update({ dy: +(cur.dy + 0.25).toFixed(2) })}>↓</button>
        <button onClick={() => update({ scale: +(cur.scale - 0.01).toFixed(3) })}>-</button>
        <button onClick={() => update({ scale: +(cur.scale + 0.01).toFixed(3) })}>+</button>
        <button onClick={() => update({ ...ZERO })}>0</button>
      </div>
      <code>{`{ dx: ${cur.dx}, dy: ${cur.dy}, scale: ${cur.scale} }`}</code>
    </div>
  )
}
