// 一天完成后的庆典弹层：星星 + 鼓励语 + 今日小结 + 「开始新的一天」。
interface CelebrationModalProps {
  day: number
  toysPlayed: number
  onNewDay: () => void
}

export default function CelebrationModal({ day, toysPlayed, onNewDay }: CelebrationModalProps) {
  return (
    <div className="day-celebrate-overlay" role="dialog" aria-modal="true" aria-labelledby="day-celebrate-title">
      <div className="day-celebrate-card">
        <div className="day-celebrate-stars" aria-hidden="true">
          <span className="day-star" />
          <span className="day-star big" />
          <span className="day-star" />
        </div>
        <h2 id="day-celebrate-title">第 {day} 天 · 完美的一天！</h2>
        <p className="day-celebrate-sub">从起床换装到晚安好梦，你都完成啦～</p>
        <ul className="day-celebrate-list">
          <li>
            <span className="day-celebrate-check" aria-hidden="true">
              ✓
            </span>
            <span>早餐吃饱啦</span>
          </li>
          <li>
            <span className="day-celebrate-check" aria-hidden="true">
              ✓
            </span>
            <span>午餐吃饱啦</span>
          </li>
          <li>
            <span className="day-celebrate-check" aria-hidden="true">
              ✓
            </span>
            <span>玩了 {toysPlayed} 件玩具</span>
          </li>
        </ul>
        <button type="button" className="day-cta primary day-celebrate-btn" onClick={onNewDay} autoFocus>
          开始新的一天
        </button>
      </div>
    </div>
  )
}
