// 洗漱舞台氛围层：角色头侧的步骤徽章 + 上浮的泡泡 / 水滴 / 星星。
// 纯展示、不拦截指针；真正的洗漱互动全部在右侧 WashPanel 完成。

import { WASH_STEPS } from '../../data/wash'
import type { WashStepId } from '../../game/types'

const FX_EMOJIS: Record<WashStepId, string[]> = {
  hands: ['🫧', '🫧', '✨'],
  brush: ['🫧', '✨', '🪥'],
  rinse: ['💧', '💧', '✨'],
  face: ['🫧', '🌸', '✨'],
  comb: ['💖', '✨', '🎀'],
  feet: ['💧', '🫧', '✨'],
}

interface WashFXProps {
  step: WashStepId
  /** 徽章中心在画布中的横向 % */
  x: number
  /** 徽章中心在画布中的纵向 %（从顶部算） */
  y: number
}

export default function WashFX({ step, x, y }: WashFXProps) {
  const def = WASH_STEPS[step]
  const floats = FX_EMOJIS[step] ?? ['✨']
  return (
    <div
      className="act-wash-fx"
      style={{ left: `${x}%`, top: `${y}%` }}
      aria-hidden="true"
    >
      <span className="act-wash-badge">{def.emoji}</span>
      {floats.map((emoji, i) => (
        <span
          key={`${step}-${i}`}
          className={`act-wash-float f${i + 1}`}
          style={{ animationDelay: `${i * 0.5}s` }}
        >
          {emoji}
        </span>
      ))}
    </div>
  )
}
