// 学习模块题目类型：所有学科统一为「情境 + 单选」模型，
// StudyPanel 只需一个答题渲染器即可承载数学 / 英语 / 融合题。

export type Subject = 'math' | 'english' | 'mixed'

export type SpeakLang = 'zh-CN' | 'en-US'

export interface QuizOption {
  /** 选项 id（卷内唯一，如 o0/o1/o2） */
  id: string
  /** 选项主文案：数字、英文单词或中文 */
  label: string
  /** 选项图标（emoji），与 label 可同时出现 */
  emoji?: string
  /** 选项大字符（如单个字母 / 数字），用大字号卡片渲染 */
  big?: string
  /** 作答后朗读的文本，默认取 label */
  speak?: string
  /** 朗读语言，默认跟随题目 */
  lang?: SpeakLang
}

export interface QuizQuestion {
  /** 组卷时统一赋予的稳定 id；单题生成器产出时为空 */
  id?: string
  /** 学科标签，用于面板配色与小徽标 */
  subject: Subject
  /** 题干（简短儿童语言） */
  prompt: string
  /** 题干补充说明（更小字号，可选） */
  hint?: string
  /** 题干朗读文本；默认朗读 prompt */
  speakText?: string
  speakLang?: SpeakLang
  /** 题干视觉区：单个大 emoji */
  visualEmoji?: string
  /** 题干视觉区：大字符（字母等） */
  visualText?: string
  /** 题干视觉区：一排 emoji（数数 / 分类题） */
  visualEmojis?: string[]
  options: QuizOption[]
  /** 正确选项 id */
  answerId: string
  /** 答对后的讲解 / 鼓励 */
  explain: string
}

/** 出题器随机源：确定性随机，保证同一天刷新题目不变 */
export type Rng = () => number

export const SUBJECT_LABEL: Record<Subject, string> = {
  math: '数学思维',
  english: '英语启蒙',
  mixed: '学科交叉',
}
