// 吊灯（SVG 绘制）：卧室唯一光源，点击开关由外层透明热区按钮负责。
// viewBox 与画布同为 100×100 方坐标系，x / y / w 直接使用背景源图百分比。

interface LampProps {
  on: boolean
  /** 灯罩中心横向 % */
  x: number
  /** 灯罩中心纵向 % */
  y: number
  /** 灯罩宽度（画布宽度 %） */
  w: number
}

export default function Lamp({ on, x, y, w }: LampProps) {
  const h = w * 0.66
  const top = y - h / 2
  const rimY = top + h * 0.78
  const bottomY = top + h
  const dome = [
    `M ${x - w * 0.16} ${top}`,
    `Q ${x} ${top - h * 0.24} ${x + w * 0.16} ${top}`,
    `L ${x + w * 0.5} ${rimY}`,
    `Q ${x} ${rimY + h * 0.52} ${x - w * 0.5} ${rimY}`,
    'Z',
  ].join(' ')
  const beamTop = bottomY + h * 0.06
  const beamBottom = Math.min(96, y + w * 4.6)

  return (
    <svg className="act-svg act-lamp-svg" viewBox="0 0 100 100" aria-hidden="true">
      <defs>
        <radialGradient id="actLampGlow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#fff6c4" stopOpacity="0.95" />
          <stop offset="40%" stopColor="#ffe89a" stopOpacity="0.55" />
          <stop offset="100%" stopColor="#ffe89a" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="actLampBeam" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#fff3b0" stopOpacity="0.5" />
          <stop offset="100%" stopColor="#fff3b0" stopOpacity="0" />
        </linearGradient>
      </defs>

      {on && (
        <g className="act-lamp-glow">
          <circle cx={x} cy={y + h * 0.3} r={w * 1.9} fill="url(#actLampGlow)" />
          <polygon
            points={`${x - w * 0.36},${beamTop} ${x + w * 0.36},${beamTop} ${x + w * 1.45},${beamBottom} ${x - w * 1.45},${beamBottom}`}
            fill="url(#actLampBeam)"
            opacity="0.5"
          />
        </g>
      )}

      {/* 吊线 + 顶座 */}
      <line
        x1={x}
        y1="0"
        x2={x}
        y2={top - h * 0.08}
        stroke={on ? '#9a5b52' : '#4c3d63'}
        strokeWidth={0.55}
        strokeLinecap="round"
      />
      <ellipse
        cx={x}
        cy="0.9"
        rx={w * 0.3}
        ry={w * 0.1}
        fill={on ? '#ffc3d3' : '#6a5a86'}
        stroke="#3a2b3f"
        strokeWidth={0.5}
      />

      {/* 灯罩 */}
      <path
        d={dome}
        fill={on ? '#ffd3dd' : '#8d7fa6'}
        stroke="#3a2b3f"
        strokeWidth={0.6}
        strokeLinejoin="round"
      />
      {/* 灯罩下沿装饰 */}
      <path
        d={`M ${x - w * 0.5} ${rimY} Q ${x} ${rimY + h * 0.52} ${x + w * 0.5} ${rimY}`}
        fill="none"
        stroke={on ? '#ff9fb8' : '#5e5078'}
        strokeWidth={0.7}
        strokeLinecap="round"
      />
      {/* 灯泡 */}
      <circle
        cx={x}
        cy={rimY + h * 0.3}
        r={w * 0.12}
        fill={on ? '#fff3a8' : '#4a3f62'}
        stroke="#3a2b3f"
        strokeWidth={0.45}
      />
    </svg>
  )
}
