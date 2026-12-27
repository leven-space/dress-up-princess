// 学习面板：题组进度 + 题干/视觉区 + 大选项卡片 + 即时鼓励反馈 + 成绩结算。
// 题目由 buildQuiz(session, day) 确定性生成；作答进度持久化在 dayMachine.study。

import { useEffect, useMemo, useState } from 'react'
import { buildQuiz, QUIZ_LENGTH } from '../data/study/quiz'
import { SUBJECT_LABEL } from '../data/study/types'
import type { StudySession, StudySessionProgress } from './types'
import { useSpeech } from '../hooks/useSpeech'
import './study.css'

interface StudyPanelProps {
  session: StudySession
  day: number
  progress: StudySessionProgress
  onAnswer: (questionId: string, firstTry: boolean) => void
  onNext: () => void
  onFinish: () => void
}

type AnswerStatus = 'answering' | 'correct' | 'wrong'

export default function StudyPanel({
  session,
  day,
  progress,
  onAnswer,
  onNext,
  onFinish,
}: StudyPanelProps) {
  const quiz = useMemo(() => buildQuiz(session, day), [session, day])
  const { speak, cancel } = useSpeech()

  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [status, setStatus] = useState<AnswerStatus>('answering')
  const [wrongIds, setWrongIds] = useState<string[]>([])

  const finished = progress.done
  const question = !finished ? quiz[Math.min(progress.index, QUIZ_LENGTH - 1)] : null
  const isLast = progress.index >= QUIZ_LENGTH - 1

  // 切题 / 切时段时重置本地作答状态，并自动朗读题干
  useEffect(() => {
    setSelectedId(null)
    setStatus('answering')
    setWrongIds([])
    if (question) {
      const t = window.setTimeout(() => {
        speak(question.speakText ?? question.prompt, question.speakLang ?? 'zh-CN')
      }, 250)
      return () => window.clearTimeout(t)
    }
    cancel()
    return undefined
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [question?.id, session])

  // 卸载时停止朗读
  useEffect(() => () => cancel(), [cancel])

  const replayQuestion = () => {
    if (!question) return
    speak(question.speakText ?? question.prompt, question.speakLang ?? 'zh-CN')
  }

  const handleSelect = (optionId: string) => {
    if (!question || status === 'correct') return
    const option = question.options.find((o) => o.id === optionId)
    if (!option) return
    setSelectedId(optionId)

    if (optionId === question.answerId) {
      const firstTry = wrongIds.length === 0
      setStatus('correct')
      onAnswer(question.id ?? `${session}-${progress.index}`, firstTry)
      // 英语 / 融合题答对后朗读正确选项的英文发音
      if (option.lang === 'en-US' || question.speakLang === 'en-US') {
        speak(option.speak ?? option.label, 'en-US')
      }
    } else {
      setStatus('wrong')
      setWrongIds((ids) => (ids.includes(optionId) ? ids : [...ids, optionId]))
      if (option.lang === 'en-US') speak(option.speak ?? option.label, 'en-US')
    }
  }

  const finishLabel = session === 'am' ? '学习完成，去玩具屋玩' : '下午学习完成，去洗漱'
  const title = session === 'am' ? '上午学习 · 幼小衔接' : '下午学习 · 进阶挑战'
  const resultWord =
    progress.stars >= QUIZ_LENGTH
      ? '全部一次答对，太厉害啦！'
      : progress.stars >= 3
        ? '做得很棒，继续加油！'
        : '认真思考的你最可爱，明天再来挑战！'

  return (
    <div className="day-study">
      <header className="day-panel-head">
        <h2>{title}</h2>
        <span className="day-plate-count study-score">⭐ {progress.stars}/{QUIZ_LENGTH}</span>
      </header>

      {finished ? (
        <div className="study-result">
          <div className="study-result-card">
            <div className="study-result-stars" aria-label={`获得 ${progress.stars} 颗星`}>
              {Array.from({ length: QUIZ_LENGTH }, (_, i) => (
                <span key={i} className={`study-result-star${i < progress.stars ? ' on' : ''}`}>
                  ★
                </span>
              ))}
            </div>
            <p className="study-result-word">{resultWord}</p>
            <p className="study-result-sub">
              今天{session === 'am' ? '上午' : '下午'}完成了 {QUIZ_LENGTH} 道数学、英语和交叉小题
            </p>
          </div>
          <div className="day-meal-foot">
            <button type="button" className="day-cta primary breathe" onClick={onFinish}>
              {finishLabel}
            </button>
          </div>
        </div>
      ) : question ? (
        <>
          <div className="study-progress">
            <span className="study-progress-text">
              第 {progress.index + 1}/{QUIZ_LENGTH} 题
            </span>
            <span className="study-dots" aria-hidden="true">
              {quiz.map((q, i) => (
                <span
                  key={q.id ?? i}
                  className={`study-dot${i < progress.index ? ' done' : ''}${
                    i === progress.index ? ' current' : ''
                  }`}
                />
              ))}
            </span>
          </div>

          <div className="study-q-card" key={question.id}>
            <div className="study-q-top">
              <span className={`study-subject sub-${question.subject}`}>
                {SUBJECT_LABEL[question.subject]}
              </span>
              <button type="button" className="study-speak-btn" onClick={replayQuestion}>
                <span aria-hidden="true">🔊</span> 听题
              </button>
            </div>

            <h3 className="study-prompt">{question.prompt}</h3>
            {question.hint && <p className="study-hint">{question.hint}</p>}

            {question.visualEmojis && (
              <div className="study-visual-row" aria-hidden="true">
                {question.visualEmojis.map((e, i) => (
                  <span key={i} className="study-visual-emoji">
                    {e}
                  </span>
                ))}
              </div>
            )}
            {question.visualEmoji && <div className="study-visual-big" aria-hidden="true">{question.visualEmoji}</div>}
            {question.visualText && <div className="study-visual-text" aria-hidden="true">{question.visualText}</div>}

            <div
              className={`study-options${question.options.every((o) => o.big) ? ' grid-big' : ''}`}
              role="group"
              aria-label="答案选项"
            >
              {question.options.map((opt) => {
                const isAnswer = opt.id === question.answerId
                const isSelected = opt.id === selectedId
                const isWrong = wrongIds.includes(opt.id)
                const showCorrect = status === 'correct' && isAnswer
                return (
                  <button
                    key={opt.id}
                    type="button"
                    className={[
                      'study-option',
                      opt.big ? 'is-big' : '',
                      showCorrect ? 'correct' : '',
                      isWrong ? 'wrong' : '',
                      isSelected && status === 'wrong' ? 'picked-wrong' : '',
                      status === 'correct' && !isAnswer ? 'dim' : '',
                    ]
                      .filter(Boolean)
                      .join(' ')}
                    disabled={status === 'correct'}
                    onClick={() => handleSelect(opt.id)}
                  >
                    {opt.emoji && <span className="study-opt-emoji" aria-hidden="true">{opt.emoji}</span>}
                    {opt.big ? (
                      <span className="study-opt-big">{opt.big}</span>
                    ) : (
                      <span className="study-opt-label">{opt.label}</span>
                    )}
                    {showCorrect && (
                      <span className="study-opt-check" aria-hidden="true">
                        ✓
                      </span>
                    )}
                  </button>
                )
              })}
            </div>

            <div className="study-feedback" aria-live="polite">
              {status === 'correct' ? (
                <p className="study-feedback-ok">🎉 {question.explain}</p>
              ) : status === 'wrong' ? (
                <p className="study-feedback-wrong">差一点点，再选一次试试～</p>
              ) : null}
            </div>
          </div>

          <div className="day-meal-foot">
            {status === 'correct' ? (
              <button type="button" className="day-cta primary" onClick={onNext} autoFocus>
                {isLast ? '查看小星星成绩 →' : '下一题 →'}
              </button>
            ) : (
              <p className="day-meal-tip">点一点你认为正确的答案吧～</p>
            )}
          </div>
        </>
      ) : null}
    </div>
  )
}
