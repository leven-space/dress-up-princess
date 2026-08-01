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
  const res = await fetch('/api/voice-chat', { method: 'POST', body: form })
  return toJson<ChatResult>(res)
}

export async function sendTextChat(
  sessionId: string,
  text: string,
  characterId: string,
  voice = '',
): Promise<ChatResult> {
  const res = await fetch('/api/chat', {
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
  const res = await fetch('/api/voice-preview', { method: 'POST', body: form })
  const data = await toJson<{ voice: string; audio_url: string }>(res)
  return data.audio_url
}
