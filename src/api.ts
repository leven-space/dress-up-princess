// 语音对话后端接口（vite 代理到 backend:8100）

export interface ChatResult {
  asr_text?: string
  reply_text: string
  audio_url: string | null
  character: string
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
): Promise<ChatResult> {
  const form = new FormData()
  form.append('audio', audio, 'recording.wav')
  form.append('session_id', sessionId)
  form.append('character_id', characterId)
  const res = await fetch('/api/voice-chat', { method: 'POST', body: form })
  return toJson<ChatResult>(res)
}

export async function sendTextChat(
  sessionId: string,
  text: string,
  characterId: string,
): Promise<ChatResult> {
  const res = await fetch('/api/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ session_id: sessionId, text, character_id: characterId }),
  })
  return toJson<ChatResult>(res)
}
