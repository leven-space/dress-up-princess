// 语音对话后端接口（vite 代理到 backend:8100）

export interface ChatResult {
  asr_text?: string
  reply_text: string
  audio_url: string | null
  character: string
}

export interface VoiceOption {
  id: string
  name: string
  desc: string
  pitch: number
}

export interface VoiceGroup {
  group: string
  voices: VoiceOption[]
}

export interface VoiceCatalog {
  groups: VoiceGroup[]
  /** 角色 id -> 后端默认音色 id */
  defaults: Record<string, string>
}

async function toJson<T>(res: Response): Promise<T> {
  // FastAPI 出错会返回合法 JSON（{detail}），必须先检查状态码，让上层 catch 生效
  if (!res.ok) throw new Error(`请求失败: ${res.status}`)
  return res.json() as Promise<T>
}

/**
 * 带限额处理的 fetch：命中 429（今日 AI 体验次数用完）时，由后端直接返回受限提示，
 * 这里透传原始 Response，由调用方（api 封装 / 组件）按状态码提示用户。
 */
export async function authFetch(url: string, init: RequestInit = {}): Promise<Response> {
  return fetch(url, init)
}

export async function sendVoiceChat(
  sessionId: string,
  audio: Blob,
  characterId: string,
  voice = '',
): Promise<ChatResult> {
  const form = new FormData()
  form.append('audio', audio, 'recording.wav')
  form.append('session_id', sessionId)
  form.append('character_id', characterId)
  // 留空表示用角色默认音色，后端会做白名单校验
  form.append('voice', voice)
  const res = await authFetch('/api/voice-chat', { method: 'POST', body: form })
  return toJson<ChatResult>(res)
}

export async function sendTextChat(
  sessionId: string,
  text: string,
  characterId: string,
  voice = '',
): Promise<ChatResult> {
  const res = await authFetch('/api/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ session_id: sessionId, text, character_id: characterId, voice }),
  })
  return toJson<ChatResult>(res)
}

/** 拉取可选音色目录（分组）与各角色默认音色。 */
export async function fetchVoices(): Promise<VoiceCatalog> {
  const res = await fetch('/api/voices')
  return toJson<VoiceCatalog>(res)
}

/** 试听指定音色，返回可播放的音频地址。 */
export async function previewVoice(voice: string): Promise<string> {
  const form = new FormData()
  form.append('voice', voice)
  const res = await authFetch('/api/voice-preview', { method: 'POST', body: form })
  const data = await toJson<{ voice: string; audio_url: string }>(res)
  return data.audio_url
}

// ---- 语音对话（流式 / SSE）----

export interface StreamSentence {
  index: number
  text: string
  audio_url: string
}

export interface StreamHandlers {
  onAsr?: (text: string) => void
  onSentence?: (s: StreamSentence) => void
  onDone?: (d: { reply_text: string; character: string }) => void
  onError?: (message: string) => void
}

/** 解析一段 SSE 报文（可能含多行 data），返回事件名与已解析的 data。 */
function parseSseBlock(block: string): { event: string; data: unknown } | null {
  let event = ''
  let data = ''
  for (const line of block.split('\n')) {
    if (line.startsWith('event:')) event = line.slice(6).trim()
    else if (line.startsWith('data:')) data += line.slice(5).trim()
  }
  if (!event) return null
  let parsed: unknown = data
  try {
    parsed = data ? JSON.parse(data) : null
  } catch {
    parsed = data
  }
  return { event, data: parsed }
}

/**
 * 发送录音并消费 SSE 流式回答：ASR→LLM→逐句 TTS，边合成边回调。
 * 用 fetch + ReadableStream 手动解析 SSE（兼容性好，无需 EventSource 的 GET 限制）。
 */
export async function sendVoiceChatStream(
  sessionId: string,
  audio: Blob,
  characterId: string,
  voice = '',
  handlers: StreamHandlers = {},
): Promise<void> {
  const form = new FormData()
  form.append('audio', audio, 'recording.wav')
  form.append('session_id', sessionId)
  form.append('character_id', characterId)
  form.append('voice', voice)
  const res = await authFetch('/api/voice-chat-stream', { method: 'POST', body: form })
  if (!res.ok || !res.body) throw new Error(`请求失败: ${res.status}`)

  const reader = res.body.getReader()
  const decoder = new TextDecoder()
  let buffer = ''

  const dispatch = (block: string) => {
    const parsed = parseSseBlock(block)
    if (!parsed) return
    const d = parsed.data as Record<string, unknown>
    switch (parsed.event) {
      case 'asr':
        handlers.onAsr?.(d.text as string)
        break
      case 'sentence':
        handlers.onSentence?.(d as unknown as StreamSentence)
        break
      case 'done':
        handlers.onDone?.(d as { reply_text: string; character: string })
        break
      case 'error':
        handlers.onError?.(d.message as string)
        break
    }
  }

  for (;;) {
    const { value, done } = await reader.read()
    if (done) break
    if (value) buffer += decoder.decode(value, { stream: true })
    let idx: number
    while ((idx = buffer.indexOf('\n\n')) !== -1) {
      const block = buffer.slice(0, idx)
      buffer = buffer.slice(idx + 2)
      if (block.trim()) dispatch(block)
    }
  }
  // 冲刷残留（服务端最后一块可能没有尾随空行）
  if (buffer.trim()) dispatch(buffer)
}
