// 舞台上方的一日行程条：第 N 天 + 5 个步骤节点（起床/早餐/玩耍/午餐/休息）。
// 当前节点高亮跳动，已完成节点显示星星并支持点击回跳重温。
import { PHASE_LABEL, PHASE_ORDER, type DayPhase } from './types'

interface JourneyBarProps {
  day: number
  /** 真实进度所在阶段 */
  phase: DayPhase
  /** 当前舞台上正在展示的阶段（重温时为被重温的阶段） */
  viewingPhase: DayPhase
  /** 是否允许点击已完成节点回跳重温（午休完成等待庆典时禁用） */
  canRevisit: boolean
  onRevisit: (phase: DayPhase) => void
}

export default function JourneyBar({
  day,
  phase,
  viewingPhase,
  canRevisit,
  onRevisit,
}: JourneyBarProps) {
  const currentIdx = PHASE_ORDER.indexOf(phase)
  const revisiting = viewingPhase !== phase

  return (
    <nav className="day-journey" aria-label="小公主的一天行程">
      <span className="day-badge">第 {day} 天</span>
      <ol className="day-steps">
        {PHASE_ORDER.map((p, i) => {
          const done = i < currentIdx
          const current = i === currentIdx
          const viewing = revisiting && viewingPhase === p
          // 已完成节点可回跳重温；重温时点「当前真实阶段」节点可回到现在
          const clickable = done ? canRevisit : current && revisiting
          return (
            <li
              key={p}
              className={`day-step${done ? ' done' : ''}${current ? ' current' : ''}${viewing ? ' viewing' : ''}`}
            >
              <button
                type="button"
                className="day-step-btn"
                disabled={!clickable}
                onClick={() => onRevisit(p)}
                aria-current={current && !revisiting ? 'step' : undefined}
                aria-label={
                  done
                    ? `重温${PHASE_LABEL[p]}`
                    : `${PHASE_LABEL[p]}${current ? '（当前）' : '（还没到）'}`
                }
                title={done && canRevisit ? `点一下重温${PHASE_LABEL[p]}` : PHASE_LABEL[p]}
              >
                <span className="day-step-dot">
                  {done ? (
                    <span className="day-star" aria-hidden="true" />
                  ) : (
                    <span className="day-step-num">{i + 1}</span>
                  )}
                </span>
                <span className="day-step-label">{PHASE_LABEL[p]}</span>
              </button>
            </li>
          )
        })}
      </ol>
    </nav>
  )
}
