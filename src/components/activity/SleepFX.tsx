// 安睡表现层：闭眼眼皮（贴在角色容器内）、蕾丝被子（盖住身体）、Zzz、卧室夜色星空。
// 人物眼睛与肤色数据来自底图测量：左眼中心 (41.8%, 26.9%)、右眼 (58.3%, 27.0%)（960×1440 容器）。

import type { Rect } from '../../data/activities'

/** 各角色肤色（取样自 public/assets/chars/girl_*.png 面部主色） */
const SKIN: Record<string, string> = {
  girl_1: '#fdd8bf',
  girl_2: '#c1834c',
  girl_3: '#fdd8bf',
  girl_4: '#fcf1e5',
}

/** 闭眼 + 睫毛：用肤色椭圆盖住睁开的眼睛，再叠弯弯睡眼 */
export function SleepEyes({ modelId }: { modelId: string }) {
  const skin = SKIN[modelId] ?? '#fdd8bf'
  const eyes = [
    { cx: 401, cy: 390, outer: -1 },
    { cx: 560, cy: 390, outer: 1 },
  ]
  return (
    <svg className="act-eyes" viewBox="0 0 960 1440" aria-hidden="true">
      {eyes.map(({ cx, cy, outer }) => (
        <g key={cx}>
          <ellipse cx={cx} cy={cy} rx={45} ry={44} fill={skin} />
          <path
            d={`M ${cx - 31} ${cy + 6} Q ${cx} ${cy + 32} ${cx + 31} ${cy + 6}`}
            fill="none"
            stroke="#3a2b3f"
            strokeWidth={10}
            strokeLinecap="round"
          />
          <path
            d={`M ${cx + outer * 36} ${cy + 8} l ${outer * 10} 8`}
            stroke="#3a2b3f"
            strokeWidth={7}
            strokeLinecap="round"
          />
          <path
            d={`M ${cx + outer * 30} ${cy + 23} l ${outer * 8} 9`}
            stroke="#3a2b3f"
            strokeWidth={6}
            strokeLinecap="round"
          />
        </g>
      ))}
    </svg>
  )
}

const STAR_UNIT =
  'M 0 -1 L 0.294 -0.405 L 0.951 -0.309 L 0.476 0.155 L 0.588 0.809 L 0 0.5 L -0.588 0.809 L -0.476 0.155 L -0.951 -0.309 L -0.294 -0.405 Z'

/** 粉色菱格 + 白色花边被：覆盖 activity.bed.blanket 矩形 */
export function Blanket({ rect }: { rect: Rect }) {
  const { x, y, w, h } = rect
  const rx = Math.min(w, h) * 0.16
  const trimH = h * 0.15
  const n = Math.max(6, Math.round(w / 2.6))
  const step = w / n
  const laceBase = y + trimH * 0.55
  let lace = `M ${x} ${y} L ${x + w} ${y} L ${x + w} ${laceBase}`
  for (let i = 0; i < n; i++) {
    lace += ` q ${-step / 2} ${trimH * 1.5} ${-step} 0`
  }
  lace += ' Z'

  const bodyY = y + trimH * 0.45
  const bodyH = h - trimH * 0.45

  return (
    <svg className="act-svg act-blanket-svg" viewBox="0 0 100 100" aria-hidden="true">
      <defs>
        <linearGradient id="actQuiltGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#ffe1ec" />
          <stop offset="55%" stopColor="#ffc3da" />
          <stop offset="100%" stopColor="#f7a9c8" />
        </linearGradient>
        <pattern
          id="actQuiltPat"
          width="4.2"
          height="4.2"
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(45)"
        >
          <path
            d="M 0 0 H 4.2 M 0 0 V 4.2"
            stroke="rgba(255,255,255,0.5)"
            strokeWidth="0.35"
            fill="none"
          />
        </pattern>
        <clipPath id="actQuiltClip">
          <rect x={x} y={bodyY} width={w} height={bodyH} rx={rx} />
        </clipPath>
      </defs>

      {/* 被面 */}
      <rect x={x} y={bodyY} width={w} height={bodyH} rx={rx} fill="url(#actQuiltGrad)" />
      <g clipPath="url(#actQuiltClip)">
        <rect x={x} y={y} width={w} height={h} fill="url(#actQuiltPat)" />
        {[
          [0.2, 0.4],
          [0.52, 0.58],
          [0.78, 0.4],
          [0.36, 0.76],
          [0.68, 0.8],
        ].map(([px, py], i) => (
          <path
            key={i}
            d={STAR_UNIT}
            transform={`translate(${x + w * px} ${y + h * py}) scale(1.05)`}
            fill="rgba(255,255,255,0.85)"
          />
        ))}
      </g>
      {/* 被面描边 */}
      <rect
        x={x}
        y={bodyY}
        width={w}
        height={bodyH}
        rx={rx}
        fill="none"
        stroke="#3a2b3f"
        strokeWidth={0.55}
      />

      {/* 顶部花边 */}
      <path d={lace} fill="#fff8fb" stroke="#3a2b3f" strokeWidth={0.5} strokeLinejoin="round" />
      <path
        d={`M ${x + 1.2} ${y + trimH * 0.45} Q ${x + w / 2} ${y + trimH * 0.58} ${x + w - 1.2} ${y + trimH * 0.45}`}
        fill="none"
        stroke="rgba(240,150,185,0.55)"
        strokeWidth={0.4}
        strokeDasharray="0.9 1.1"
      />
    </svg>
  )
}

/** 漂浮的 Zzz（放在画布百分比坐标 x / y 处） */
export function Zzz({ x, y, strong }: { x: number; y: number; strong?: boolean }) {
  return (
    <div
      className={`act-zzz${strong ? ' is-strong' : ''}`}
      style={{ left: `${x}%`, top: `${y}%` }}
      aria-hidden="true"
    >
      <span>Z</span>
      <span>z</span>
      <span>z</span>
    </div>
  )
}

/** 关灯后的夜色点缀：月亮 + 闪烁小星星（卧室上方墙面区域） */
export function NightSky() {
  const stars: [number, number, number][] = [
    [23.5, 4.8, 0.5],
    [33.8, 5.4, 0.55],
    [35.5, 11.8, 0.45],
    [25.0, 12.6, 0.5],
    [44.5, 5.2, 0.45],
    [48.8, 10.6, 0.5],
    [56.5, 5.6, 0.42],
    [38.4, 16.2, 0.4],
  ]
  return (
    <svg className="act-svg act-night-sky" viewBox="0 0 100 100" aria-hidden="true">
      <defs>
        <mask id="actMoonMask">
          <rect x="0" y="0" width="100" height="100" fill="#fff" />
          <circle cx="30.4" cy="6.3" r="2.3" fill="#000" />
        </mask>
      </defs>
      <circle cx="28.9" cy="8.0" r="2.9" fill="#fff3b8" mask="url(#actMoonMask)" />
      {stars.map(([sx, sy, sr], i) => (
        <circle
          key={i}
          cx={sx}
          cy={sy}
          r={sr}
          fill="#fff6c9"
          className="act-night-star"
          style={{ animationDelay: `${i * 0.38}s` }}
        />
      ))}
    </svg>
  )
}
