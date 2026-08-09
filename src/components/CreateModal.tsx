// 自定义场景创建向导：模板化点选（不暴露任何文本框/参数），
// 出图预览 → 一键收进衣柜 / 再画一张。全程为大孩子（6 岁）设计的大按钮。
import { useEffect, useRef, useState } from 'react'
import {
  getOptions,
  createJob,
  getJob,
  commitJob,
  retryJob,
  dropJob,
  type JobJson,
  type GenStep,
} from '../api/gen'

interface CreateModalProps {
  onClose: () => void
  onCreated: () => void
}

// 向导四步，与后端 options 步骤顺序一致
const STEP_KEYS = ['place', 'time', 'mood', 'buddy'] as const
type StepKey = (typeof STEP_KEYS)[number]

type Phase = 'loading' | 'pick' | 'gen' | 'preview' | 'error'

export default function CreateModal({ onClose, onCreated }: CreateModalProps) {
  const [steps, setSteps] = useState<GenStep[]>([])
  const [phase, setPhase] = useState<Phase>('loading')
  const [stepIdx, setStepIdx] = useState(0)
  const [answers, setAnswers] = useState<Partial<Record<StepKey, string>>>({})
  const [job, setJob] = useState<JobJson | null>(null)
  const [name, setName] = useState('')
  const [busy, setBusy] = useState(false)
  const [errMsg, setErrMsg] = useState('')

  const pollRef = useRef<number | null>(null)
  // 卸载时要丢弃未认领的预览，但 cleanup 拿不到最新 state，故用 ref 记一份
  const pendingRef = useRef<string | null>(null)
  const stopPoll = () => {
    if (pollRef.current !== null) {
      clearInterval(pollRef.current)
      pollRef.current = null
    }
  }

  // 载入选项树
  useEffect(() => {
    getOptions()
      .then((o) => {
        setSteps(o.scene.steps)
        if (!o.ready) {
          setPhase('error')
          setErrMsg('小画笔还没充好电呀～（没连上画图服务，请检查 NAS 上的密钥配置）')
        } else {
          setPhase('pick')
        }
      })
      .catch(() => {
        setPhase('error')
        setErrMsg('小画笔没连上，请确认画画服务在运行，再试一次～')
      })
    return () => {
      stopPoll()
      // 没入库就离开：让服务端把 tmp 预览图清掉
      if (pendingRef.current) dropJob(pendingRef.current)
    }
  }, [])

  // 接管一个已提交的任务并轮询到出预览
  const track = (j: JobJson) => {
    setJob(j)
    pendingRef.current = j.job_id
    pollRef.current = window.setInterval(async () => {
      try {
        const cur = await getJob(j.job_id)
        setJob(cur)
        if (cur.status === 'preview') {
          stopPoll()
          setBusy(false)
          setPhase('preview')
          setName(cur.suggested_name || '')
        } else if (cur.status === 'failed') {
          stopPoll()
          setBusy(false)
          pendingRef.current = null
          setPhase('error')
          setErrMsg(cur.error || cur.message || '这次没画成功')
        }
      } catch {
        // 轮询偶发失败：继续等下一次，不中断体验
      }
    }, 1500)
  }

  const fail = (msg: string) => {
    stopPoll()
    setBusy(false)
    setPhase('error')
    setErrMsg(msg)
  }

  const startJob = (params: Record<string, string>) => {
    stopPoll()
    setPhase('gen')
    setJob(null)
    setBusy(true)
    createJob(params).then(track).catch((e: Error) => fail(e.message))
  }

  const choose = (key: StepKey, val: string) => {
    const next = { ...answers, [key]: val }
    setAnswers(next)
    const idx = STEP_KEYS.indexOf(key)
    if (idx < STEP_KEYS.length - 1) {
      setStepIdx(idx + 1)
    } else {
      startJob({
        place: next.place!,
        time: next.time!,
        mood: next.mood!,
        buddy: next.buddy!,
      })
    }
  }

  // 再画一张：交给服务端 retry（它会先丢掉旧预览再另起任务），
  // 直接 startJob 会把上一张预览留成没人回收的僵尸任务。
  const retry = () => {
    if (!job && !answers.place) return
    stopPoll()
    setPhase('gen')
    setBusy(true)
    const next = job
      ? retryJob(job.job_id)
      : createJob({
          place: answers.place!,
          time: answers.time!,
          mood: answers.mood!,
          buddy: answers.buddy!,
        })
    next.then(track).catch((e: Error) => fail(e.message))
  }

  const commit = async () => {
    if (!job) return
    setBusy(true)
    try {
      await commitJob(job.job_id, name.trim())
      pendingRef.current = null // 已入库，别再丢
      onCreated()
      onClose()
    } catch (e) {
      setBusy(false)
      setPhase('error')
      setErrMsg((e as Error).message)
    }
  }

  const cur = steps[stepIdx]

  return (
    <div className="create-modal" onClick={onClose}>
      <div className="create-panel" onClick={(e) => e.stopPropagation()}>
        <header className="create-head">
          <h2>做一个新场景 ✨</h2>
          <button className="create-close" onClick={onClose} aria-label="关闭">
            ×
          </button>
        </header>

        {phase === 'loading' && (
          <div className="create-state">
            <div className="spinner" />
            <p>正在准备小画笔…</p>
          </div>
        )}

        {phase === 'pick' && cur && (
          <div className="create-pick">
            <div className="create-progress">
              {STEP_KEYS.map((k, i) => (
                <span
                  key={k}
                  className={`dot${i === stepIdx ? ' on' : ''}${i < stepIdx ? ' done' : ''}`}
                />
              ))}
            </div>
            <h3 className="create-step-title">{cur.title}</h3>
            <div className="create-options">
              {cur.options.map((o) => (
                <button
                  key={o.key}
                  className="create-opt"
                  onClick={() => choose(cur.key as StepKey, o.key)}
                >
                  <span className="opt-emoji">{o.emoji}</span>
                  <span className="opt-label">{o.label}</span>
                </button>
              ))}
            </div>
            {stepIdx > 0 && (
              <button className="create-back" onClick={() => setStepIdx(stepIdx - 1)}>
                ← 上一步
              </button>
            )}
          </div>
        )}

        {phase === 'gen' && (
          <div className="create-state">
            <div className="spinner" />
            <p>{job?.message || '小仙女拿起画笔啦…'}</p>
          </div>
        )}

        {phase === 'preview' && job?.preview.bg && (
          <div className="create-preview">
            <img className="preview-img" src={job.preview.bg} alt="预览" draggable={false} />
            <label className="create-name">
              给它起个名字：
              <input
                value={name}
                maxLength={12}
                onChange={(e) => setName(e.target.value)}
                placeholder="我的场景"
              />
            </label>
            <div className="create-actions">
              <button className="cbtn primary" disabled={busy} onClick={commit}>
                收进衣柜 ✨
              </button>
              <button className="cbtn" disabled={busy} onClick={retry}>
                再画一张 🔄
              </button>
            </div>
          </div>
        )}

        {phase === 'error' && (
          <div className="create-state">
            <p className="create-err">{errMsg || '出错啦'}</p>
            <div className="create-actions">
              {phase === 'error' && job && (
                <button className="cbtn" onClick={retry}>
                  再试一次 🔄
                </button>
              )}
              <button className="cbtn primary" onClick={onClose}>
                关闭
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
