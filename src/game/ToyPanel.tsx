// 玩具屋面板：玩具卡片网格 + 玩耍进度（玩过 x/3 件）+ 去餐厅吃午饭。
import type { ReactNode } from 'react'
import { PLAY_GOAL, TOYS } from '../data/toys'

interface ToyPanelProps {
  playedToys: string[]
  playingToy: string | null
  onPlayToy: (id: string) => void
  onNext: () => void
  /** 网格与底部按钮之间的可选联动卡片（整理小挑战） */
  challenge?: ReactNode
}

export default function ToyPanel({
  playedToys,
  playingToy,
  onPlayToy,
  onNext,
  challenge,
}: ToyPanelProps) {
  const count = playedToys.length
  const reached = count >= PLAY_GOAL
  const shownCount = Math.min(count, PLAY_GOAL)

  return (
    <div className="day-toys">
      <header className="day-panel-head">
        <h2>玩具屋</h2>
        <div className="day-toy-progress" aria-label={`玩过 ${shownCount}/${PLAY_GOAL} 件玩具`}>
          <span className="day-toy-progress-text">
            玩过 {shownCount}/{PLAY_GOAL} 件玩具
          </span>
          <span className="day-toy-stars" aria-hidden="true">
            {Array.from({ length: PLAY_GOAL }, (_, i) => (
              <span key={i} className={`day-star${i < count ? ' on' : ''}`} />
            ))}
          </span>
        </div>
      </header>

      <div className="day-toy-grid" role="group" aria-label="选择玩具">
        {TOYS.map((t) => {
          const played = playedToys.includes(t.id)
          const playing = playingToy === t.id
          return (
            <button
              key={t.id}
              type="button"
              className={`day-toy-card${played ? ' played' : ''}${playing ? ' playing' : ''}`}
              aria-pressed={played}
              disabled={!!playingToy}
              onClick={() => onPlayToy(t.id)}
            >
              <img src={t.sticker} alt="" draggable={false} />
              <span className="day-toy-name">{t.name}</span>
              {played && (
                <span className="day-toy-check" aria-hidden="true">
                  ✓
                </span>
              )}
            </button>
          )
        })}
      </div>

      {challenge}

      <div className="day-toy-foot">
        {reached ? (
          <button type="button" className="day-cta primary breathe" onClick={onNext}>
            去餐厅吃午饭
          </button>
        ) : (
          <>
            <p className="day-toy-tip">
              再玩 {PLAY_GOAL - shownCount} 件玩具，小公主会更开心哦～
            </p>
            <button type="button" className="day-cta ghost" onClick={onNext}>
              玩好了，直接去吃午饭
            </button>
          </>
        )}
      </div>
    </div>
  )
}
