// 早餐 / 午餐面板：选食物摆到餐盘 → 开饭啦 → 吃完进入下一阶段。
import type { ReactNode } from 'react'
import { foodsOfMeal, MAX_PLATE, type MealKind } from '../data/meals'

interface MealPlannerProps {
  kind: MealKind
  plate: string[]
  eating: boolean
  mealDone: boolean
  mealBalanced: boolean
  onToggleFood: (id: string) => void
  onEatStart: () => void
  onNext: () => void
  /** 网格与底部按钮之间的可选联动卡片（早餐小问号） */
  bonus?: ReactNode
}

export default function MealPlanner({
  kind,
  plate,
  eating,
  mealDone,
  mealBalanced,
  onToggleFood,
  onEatStart,
  onNext,
  bonus,
}: MealPlannerProps) {
  const foods = foodsOfMeal(kind)
  const locked = eating || mealDone
  const title = kind === 'breakfast' ? '早餐时间' : '午餐时间'
  const nextLabel = kind === 'breakfast' ? '早餐吃饱，去学习' : '午餐吃饱，去午休'

  return (
    <div className="day-meal">
      <header className="day-panel-head">
        <h2>{title}</h2>
        {mealDone ? (
          <span className="day-plate-count done">吃饱啦</span>
        ) : (
          <span className="day-plate-count">
            我的餐盘 {plate.length}/{MAX_PLATE}
          </span>
        )}
      </header>

      <div className="day-food-grid" role="group" aria-label="选择食物">
        {foods.map((f) => {
          const on = plate.includes(f.id)
          return (
            <button
              key={f.id}
              type="button"
              className={`day-food-card${on ? ' selected' : ''}`}
              aria-pressed={on}
              disabled={locked}
              onClick={() => onToggleFood(f.id)}
            >
              <img src={f.sticker} alt="" draggable={false} />
              <span className="day-food-name">{f.name}</span>
              {on && (
                <span className="day-food-check" aria-hidden="true">
                  ✓
                </span>
              )}
            </button>
          )
        })}
      </div>

      {bonus}

      <div className="day-meal-foot">
        {mealDone ? (
          <div className={`day-meal-done${mealBalanced ? ' balanced' : ''}`}>
            {mealBalanced ? (
              <>
                <span className="day-star" aria-hidden="true" />
                <span>营养均衡小达人</span>
                <span className="day-star" aria-hidden="true" />
              </>
            ) : (
              <span>吃饱啦，真香～</span>
            )}
          </div>
        ) : eating ? (
          <p className="day-meal-status" role="status">
            小公主正在吃…
          </p>
        ) : (
          <p className="day-meal-tip">
            {plate.length === 0 ? '先选几样食物摆到餐盘里吧～' : '餐盘摆好啦，可以开饭啦～'}
          </p>
        )}

        {mealDone ? (
          <button type="button" className="day-cta primary" onClick={onNext}>
            {nextLabel}
          </button>
        ) : (
          <button
            type="button"
            className="day-cta primary"
            disabled={plate.length === 0 || eating}
            onClick={onEatStart}
          >
            {eating ? '小公主正在吃…' : '开饭啦'}
          </button>
        )}
      </div>
    </div>
  )
}
