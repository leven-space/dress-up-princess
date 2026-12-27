// 活动舞台：「小公主的一天」的互动核心。
// - 用 useCoverRect 量出 object-fit: cover 背景的实际显示矩形，所有元素按「背景源图 %」定位；
// - 角色可拖拽（Pointer Events + 指针捕获）/ 点击床自动上床 / 点击玩具 / 点击灯 / 点餐盘食物取下；
// - 安睡（被子+闭眼+Zzz）、用餐（落座+桌面前景遮挡+食物逐个消失）、玩耍（玩具贴纸 + 动作 FX）。

import { useRef, useState } from 'react'
import type { CSSProperties, PointerEvent as ReactPointerEvent } from 'react'
import type { Selection } from '../../data/items'
import type { Scene } from '../../data/scenes'
import type { Model } from '../../data/models'
import type { Anchor, Rect, RoomActivity } from '../../data/activities'
import { useCoverRect } from '../../hooks/useCoverRect'
import { findFood } from '../../data/meals'
import { TOYS, findToy } from '../../data/toys'
import CharacterLayers from './CharacterLayers'
import Lamp from './Lamp'
import { Blanket, NightSky, SleepEyes, Zzz } from './SleepFX'
import WashFX from './WashFX'
import type { WashStepId } from '../../game/types'
import './activity.css'

export interface ActivityStageProps {
  /** 当前房间场景（bg 为 1024×1024 方图） */
  scene: Scene
  selection: Selection
  model: Model
  activity: RoomActivity
  /** 公主是否在床上安睡 */
  sleeping: boolean
  /** 是否正在用餐（自动落座 + 用餐动效） */
  eating: boolean
  /** 灯是否亮着 */
  lampOn: boolean
  /** 餐盘上已摆好的食物 id 列表（点击可拿走） */
  plateFoods: string[]
  /** 当前正在玩的玩具 id（触发玩耍动效），null 表示没在玩 */
  playingToy: string | null
  /** 已经玩过的玩具 id（用于打勾） */
  playedToys?: string[]
  /** 舞台顶部引导气泡文案；null 不显示 */
  bubble: string | null
  /** 安睡时是否显示「叫公主起床」入口并允许点击唤醒 */
  canWake: boolean
  onWake: () => void
  onSleep: () => void
  onLampToggle: () => void
  onFoodRemove: (foodId: string) => void
  onToyPlay: (toyId: string) => void
  /** 洗漱阶段当前步骤：非 null 时在角色头侧渲染洗漱氛围 FX */
  washStep?: WashStepId | null
  devMode?: boolean
}

interface DragSession {
  pointerId: number
  startX: number
  startY: number
  offsetX: number
  offsetY: number
  moved: boolean
  hit: boolean
}

const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v))

const rectStyle = (r: Rect): CSSProperties => ({
  left: `${r.x}%`,
  top: `${r.y}%`,
  width: `${r.w}%`,
  height: `${r.h}%`,
})

const insideRect = (r: Rect, x: number, y: number) =>
  x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h

/** 角色容器内头部（眼睛）在画布坐标系中的百分比位置 */
const headOf = (a: Anchor) => ({
  x: a.x + (0.49 - 0.5) * a.height * (2 / 3),
  y: 100 - a.bottom - a.height + 0.27 * a.height,
})

const STAR =
  'M 0 -1 L 0.294 -0.405 L 0.951 -0.309 L 0.476 0.155 L 0.588 0.809 L 0 0.5 L -0.588 0.809 L -0.476 0.155 L -0.951 -0.309 L -0.294 -0.405 Z'
const HEART =
  'M 0 1.05 C -0.55 0.55 -1.35 -0.05 -1.35 -0.75 C -1.35 -1.25 -0.95 -1.55 -0.5 -1.55 C -0.2 -1.55 0 -1.35 0 -1.05 C 0 -1.35 0.2 -1.55 0.5 -1.55 C 0.95 -1.55 1.35 -1.25 1.35 -0.75 C 1.35 -0.05 0.55 0.55 0 1.05 Z'

/** 玩耍 / 用餐时的星星闪光 */
function Sparkles({ x, y }: { x: number; y: number }) {
  const pts = [
    { dx: -8, dy: -4, s: 1.5, d: 0 },
    { dx: 8, dy: -6, s: 1.2, d: 0.35 },
    { dx: -3, dy: -10, s: 1.0, d: 0.6 },
    { dx: 6, dy: 5, s: 1.1, d: 0.2 },
    { dx: -9, dy: 5, s: 0.9, d: 0.5 },
  ]
  return (
    <svg className="act-svg act-sparkles-svg" viewBox="0 0 100 100" aria-hidden="true">
      {pts.map((p, i) => (
        <g key={i} transform={`translate(${x + p.dx} ${y + p.dy}) scale(${p.s})`}>
          <path d={STAR} className="act-spark" style={{ animationDelay: `${p.d}s` }} />
        </g>
      ))}
    </svg>
  )
}

/** 用餐时飘起的小爱心 */
function Hearts({ x, y }: { x: number; y: number }) {
  const pts = [
    { dx: 0, dy: 0, s: 1.25, d: 0 },
    { dx: 4.2, dy: -3.2, s: 1.0, d: 0.45 },
    { dx: -3.4, dy: -4.4, s: 0.9, d: 0.9 },
  ]
  return (
    <svg className="act-svg act-hearts-svg" viewBox="0 0 100 100" aria-hidden="true">
      {pts.map((p, i) => (
        <g key={i} transform={`translate(${x + p.dx} ${y + p.dy}) scale(${p.s})`}>
          <path d={HEART} className="act-heart" style={{ animationDelay: `${p.d}s` }} />
        </g>
      ))}
    </svg>
  )
}

function SunIcon() {
  const rays = Array.from({ length: 8 }, (_, i) => {
    const a = (i * Math.PI) / 4
    return (
      <line
        key={i}
        x1={12 + Math.cos(a) * 7.4}
        y1={12 + Math.sin(a) * 7.4}
        x2={12 + Math.cos(a) * 10.4}
        y2={12 + Math.sin(a) * 10.4}
        stroke="#fff"
        strokeWidth={1.9}
        strokeLinecap="round"
      />
    )
  })
  return (
    <svg className="act-sun-icon" viewBox="0 0 24 24" aria-hidden="true">
      {rays}
      <circle cx="12" cy="12" r="5.2" fill="#ffe27a" stroke="#fff" strokeWidth={1.5} />
    </svg>
  )
}

export default function ActivityStage({
  scene,
  selection,
  model,
  activity,
  sleeping,
  eating,
  lampOn,
  plateFoods,
  playingToy,
  playedToys,
  bubble,
  canWake,
  onWake,
  onSleep,
  onLampToggle,
  onFoodRemove,
  onToyPlay,
  washStep = null,
  devMode,
}: ActivityStageProps) {
  const { ref: stageRef, rect } = useCoverRect<HTMLDivElement>(
    1024,
    1024,
    activity.focusX ?? 0.5,
    activity.focusY ?? 0.5,
  )
  // 角色自由站立位置（画布 %）；null 表示回到房间 home 锚点
  const [pos, setPos] = useState<{ x: number; bottom: number } | null>(null)
  const [dragging, setDragging] = useState(false)
  const [hoverBed, setHoverBed] = useState(false)
  const dragRef = useRef<DragSession | null>(null)

  const actorHeight = activity.home.height

  // 当前落点：安睡 > 用餐 > 玩耍 > 自由位置 > home
  let anchor: Anchor = activity.home
  if (sleeping && activity.bed) anchor = activity.bed.anchor
  else if (eating && activity.dining) anchor = activity.dining.seat
  else if (playingToy && activity.playroom) anchor = activity.playroom.mat
  else if (pos) anchor = { ...activity.home, x: pos.x, bottom: pos.bottom }

  const head = headOf(anchor)
  const toy = playingToy ? findToy(playingToy) : undefined

  /** 客户端坐标 → 画布 % 坐标（bottom 为距画布底部 %） */
  const toCanvas = (clientX: number, clientY: number) => {
    const st = stageRef.current
    if (!st || !rect) return { x: 0, bottom: 0 }
    const box = st.getBoundingClientRect()
    const xPx = clientX - box.left - st.clientLeft - rect.left
    const yPx = clientY - box.top - st.clientTop - rect.top
    const x = (xPx / rect.width) * 100
    const y = (yPx / rect.height) * 100
    return { x, bottom: 100 - y }
  }

  const hitBed = (x: number, bottom: number) => {
    if (!activity.bed) return false
    const cy = 100 - bottom - actorHeight * 0.45
    return insideRect(activity.bed.rect, x, cy)
  }

  const wake = () => {
    setPos(null)
    setHoverBed(false)
    onWake()
  }

  const onActorPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return
    e.preventDefault()
    if (sleeping) {
      // 安睡时：点一下（或轻轻一拉）叫醒
      if (!canWake) return
      dragRef.current = {
        pointerId: e.pointerId,
        startX: e.clientX,
        startY: e.clientY,
        offsetX: 0,
        offsetY: 0,
        moved: false,
        hit: false,
      }
      try {
        e.currentTarget.setPointerCapture(e.pointerId)
      } catch {
        /* ignore */
      }
      return
    }
    if (eating || playingToy) return
    const cur = pos ?? { x: activity.home.x, bottom: activity.home.bottom }
    const c = toCanvas(e.clientX, e.clientY)
    dragRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      offsetX: c.x - cur.x,
      offsetY: c.bottom - cur.bottom,
      moved: false,
      hit: false,
    }
    try {
      e.currentTarget.setPointerCapture(e.pointerId)
    } catch {
      /* ignore */
    }
  }

  const onActorPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const d = dragRef.current
    if (!d || d.pointerId !== e.pointerId) return
    if (!d.moved) {
      if (Math.hypot(e.clientX - d.startX, e.clientY - d.startY) < 6) return
      d.moved = true
      if (sleeping) {
        dragRef.current = null
        wake()
        return
      }
      setDragging(true)
    }
    const c = toCanvas(e.clientX, e.clientY)
    const nx = clamp(c.x - d.offsetX, 8, 92)
    const nb = clamp(c.bottom - d.offsetY, 1, 56)
    d.hit = hitBed(nx, nb)
    setPos({ x: nx, bottom: nb })
    setHoverBed(d.hit)
  }

  const endDrag = (e: ReactPointerEvent<HTMLDivElement>, cancelled: boolean) => {
    const d = dragRef.current
    if (!d || d.pointerId !== e.pointerId) return
    dragRef.current = null
    try {
      e.currentTarget.releasePointerCapture(e.pointerId)
    } catch {
      /* ignore */
    }
    if (!d.moved) {
      if (sleeping && canWake) wake()
      return
    }
    setDragging(false)
    setHoverBed(false)
    if (cancelled || sleeping) return
    if (d.hit && activity.bed) {
      setPos(null)
      onSleep()
    }
  }

  const actorClass = [
    'act-actor',
    sleeping ? 'is-sleeping' : '',
    sleeping && canWake ? 'can-wake' : '',
    eating ? 'is-eating' : '',
    toy ? 'is-playing' : '',
    dragging ? 'is-dragging' : '',
  ]
    .filter(Boolean)
    .join(' ')

  const bobClass = [
    'act-actor-bob',
    eating ? 'is-eating' : '',
    toy ? `is-playing fx-${toy.fx}` : '',
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <div className="stage stage--activity" ref={stageRef}>
      {/* 背景图：用与热点层同一份 cover rect 以 background-size/position 精确绘制，
          保证背景像素与所有百分比定位元素严格对齐 */}
      <div
        className="stage-bg stage-bg--activity"
        style={{
          backgroundImage: `url("${scene.bg}")`,
          backgroundSize: rect ? `${rect.width}px ${rect.height}px` : 'cover',
          backgroundPosition: rect
            ? `${rect.left}px ${rect.top}px`
            : `${(activity.focusX ?? 0.5) * 100}% ${(activity.focusY ?? 0.5) * 100}%`,
        }}
        aria-hidden="true"
      />

      {rect && (
        <div
          className="act-canvas"
          style={{ left: rect.left, top: rect.top, width: rect.width, height: rect.height }}
        >
          {/* 餐桌前景裁剪层：盖在角色身前，让公主看起来「坐在餐桌后面」 */}
          {activity.dining && (
            <img
              className="act-front"
              src={scene.bg}
              alt=""
              draggable={false}
              style={{ clipPath: `polygon(${activity.dining.tableFrontClip})` }}
            />
          )}

          {/* 吊灯（卧室） */}
          {activity.lamp && (
            <Lamp on={lampOn} x={activity.lamp.x} y={activity.lamp.y} w={activity.lamp.w} />
          )}

          {/* 床热点：点击让公主自动上床 */}
          {activity.bed && !sleeping && (
            <button
              type="button"
              className={`act-bed-hotspot${hoverBed ? ' is-hover' : ''}`}
              style={rectStyle(activity.bed.rect)}
              onClick={() => onSleep()}
              aria-label="让公主上床睡觉"
              title="点一下，让公主上床睡觉"
            />
          )}

          {/* 玩具热点（玩具屋） */}
          {activity.playroom &&
            !toy &&
            TOYS.map((t) => {
              const played = !!playedToys?.includes(t.id)
              return (
                <button
                  key={t.id}
                  type="button"
                  className={`act-toy-spot${played ? ' played' : ''}`}
                  style={rectStyle(t.spot)}
                  onClick={() => onToyPlay(t.id)}
                  aria-label={`和${t.name}玩`}
                  title={`和${t.name}玩一玩`}
                >
                  {played && (
                    <span className="act-toy-check" aria-hidden="true">
                      ✓
                    </span>
                  )}
                </button>
              )
            })}

          {/* 角色 */}
          <div
            className={actorClass}
            style={{ left: `${anchor.x}%`, bottom: `${anchor.bottom}%`, height: `${anchor.height}%` }}
            onPointerDown={onActorPointerDown}
            onPointerMove={onActorPointerMove}
            onPointerUp={(e) => endDrag(e, false)}
            onPointerCancel={(e) => endDrag(e, true)}
            aria-label={sleeping ? `${model.name}在睡觉` : `${model.name}，可以拖动`}
          >
            <div className={bobClass}>
              <CharacterLayers selection={selection} model={model} />
              {sleeping && <SleepEyes modelId={model.id} />}
            </div>
          </div>

          {/* 被子 */}
          {sleeping && activity.bed && <Blanket rect={activity.bed.blanket} />}

          {/* 餐盘食物（在餐桌前景之上） */}
          {activity.dining && plateFoods.length > 0 && (
            <div
              className={`act-plate${eating ? ' is-eating' : ''}`}
              style={rectStyle(activity.dining.plate)}
            >
              {plateFoods.map((id, i) => {
                const f = findFood(id)
                if (!f) return null
                return (
                  <button
                    key={id}
                    type="button"
                    className="act-food"
                    style={{ '--i': i } as CSSProperties}
                    onClick={() => onFoodRemove(id)}
                    disabled={eating}
                    aria-label={`拿走${f.name}`}
                    title={`点一下拿走${f.name}`}
                  >
                    <img src={f.sticker} alt={f.name} draggable={false} />
                  </button>
                )
              })}
            </div>
          )}

          {/* 夜色：关灯后的暗幕 + 月亮星星 */}
          {!lampOn && activity.lamp && <div className="act-night-veil" aria-hidden="true" />}
          {!lampOn && activity.lamp && scene.id === 'bedroom' && <NightSky />}

          {/* 玩耍的玩具贴纸 */}
          {toy && (
            <>
              <img
                className={`act-play-toy fx-${toy.fx}`}
                src={toy.sticker}
                alt=""
                draggable={false}
                style={{
                  left: `${anchor.x}%`,
                  top: `${100 - anchor.bottom - anchor.height * 0.58}%`,
                  width: `${anchor.height * 0.52}%`,
                }}
              />
              <Sparkles x={anchor.x} y={100 - anchor.bottom - anchor.height * 0.74} />
            </>
          )}

          {/* 用餐氛围：星星 + 爱心 + 啊呜气泡 */}
          {eating && (
            <>
              <Sparkles x={head.x - 9} y={head.y - 9} />
              <div
                className="act-eat-pop"
                style={{ left: `${head.x + 12}%`, top: `${head.y - 15.5}%` }}
                aria-hidden="true"
              >
                啊呜～
              </div>
              <Hearts x={head.x + 12} y={head.y - 5} />
            </>
          )}

          {/* Zzz */}
          {sleeping && <Zzz x={head.x + 5} y={head.y - 12.5} strong={!lampOn} />}

          {/* 洗漱氛围 FX（步骤徽章 + 泡泡水滴） */}
          {washStep && !sleeping && (
            <WashFX step={washStep} x={head.x + 9} y={head.y - 13} />
          )}

          {/* 引导气泡 */}
          {bubble && (
            <div className="act-bubble" role="status">
              {bubble}
            </div>
          )}

          {/* 叫公主起床 */}
          {sleeping && canWake && (
            <button type="button" className="act-wake-btn" onClick={wake}>
              <SunIcon />
              <span>叫公主起床</span>
            </button>
          )}

          {/* 灯的点击热区（透明按钮，大于灯罩） */}
          {activity.lamp && (
            <button
              type="button"
              className={`act-lamp-hit${lampOn ? '' : ' off'}`}
              style={{
                left: `${activity.lamp.x}%`,
                top: `${activity.lamp.y}%`,
                width: `${activity.lamp.w * 2.1}%`,
                height: `${activity.lamp.w * 2.1}%`,
              }}
              onClick={onLampToggle}
              aria-label={lampOn ? '关灯' : '开灯'}
              title={lampOn ? '点一下关灯' : '点一下开灯'}
            />
          )}

          {/* ?dev=1 校准辅助 */}
          {devMode && (
            <div className="act-dev" aria-hidden="true">
              {activity.bed && (
                <div className="act-dev-box" style={rectStyle(activity.bed.rect)}>
                  <span>bed rect</span>
                </div>
              )}
              {activity.bed && (
                <div className="act-dev-box alt" style={rectStyle(activity.bed.blanket)}>
                  <span>blanket</span>
                </div>
              )}
              {activity.lamp && (
                <div
                  className="act-dev-box round"
                  style={{
                    left: `${activity.lamp.x - activity.lamp.w / 2}%`,
                    top: `${activity.lamp.y - activity.lamp.w / 2}%`,
                    width: `${activity.lamp.w}%`,
                    height: `${activity.lamp.w}%`,
                  }}
                >
                  <span>lamp</span>
                </div>
              )}
              {activity.dining && (
                <div className="act-dev-box alt" style={rectStyle(activity.dining.plate)}>
                  <span>plate</span>
                </div>
              )}
              {TOYS.map((t) => (
                <div key={t.id} className="act-dev-box round" style={rectStyle(t.spot)}>
                  <span>{t.id}</span>
                </div>
              ))}
              <div
                className="act-dev-cross"
                style={{ left: `${anchor.x}%`, top: `${100 - anchor.bottom}%` }}
              />
              <div className="act-dev-tag">
                {scene.id} · anchor x{anchor.x.toFixed(1)} bottom{anchor.bottom.toFixed(1)} h
                {anchor.height.toFixed(1)}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
