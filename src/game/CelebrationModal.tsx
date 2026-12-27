// 一天完成后的庆典弹层：星星 + 鼓励语 + 今日成长小结 + 「开始新的一天」。
interface CelebrationModalProps {
  day: number
  /** 今天玩过的玩具件数 */
  toysPlayed: number
  /** 上午 + 下午学习首次答对的星星数（满分 10） */
  studyStars: number
  /** 完成的洗漱时段数（0–2：晨起 / 睡前） */
  washCount: number
  /** 生活联动小任务星星数（0–2） */
  bonusCount: number
  onNewDay: () => void
}

export default function CelebrationModal({
  day,
  toysPlayed,
  studyStars,
  washCount,
  bonusCount,
  onNewDay,
}: CelebrationModalProps) {
  return (
    <div
      className="day-celebrate-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="day-celebrate-title"
    >
      <div className="day-celebrate-card">
        <div className="day-celebrate-stars" aria-hidden="true">
          <span className="day-star" />
          <span className="day-star big" />
          <span className="day-star" />
        </div>
        <h2 id="day-celebrate-title">第 {day} 天 · 完美的一天！</h2>
        <p className="day-celebrate-sub">从起床洗漱、学习玩耍，到晚安好梦，你都完成啦～</p>
        <ul className="day-celebrate-list">
          <li>
            <span className="day-celebrate-check" aria-hidden="true">
              ✓
            </span>
            <span>早晚刷牙洗脸，完成 {washCount} 次洗漱</span>
          </li>
          <li>
            <span className="day-celebrate-check" aria-hidden="true">
              ✓
            </span>
            <span>数学和英语小练习，收获 {studyStars} 颗学习星</span>
          </li>
          <li>
            <span className="day-celebrate-check" aria-hidden="true">
              ✓
            </span>
            <span>早餐午餐都吃饱，玩了 {toysPlayed} 件玩具</span>
          </li>
          {bonusCount > 0 && (
            <li>
              <span className="day-celebrate-check" aria-hidden="true">
                ✓
              </span>
              <span>生活里的小观察，得到 {bonusCount} 颗联动星</span>
            </li>
          )}
        </ul>
        <button
          type="button"
          className="day-cta primary day-celebrate-btn"
          onClick={onNewDay}
          autoFocus
        >
          开始新的一天
        </button>
      </div>
    </div>
  )
}
