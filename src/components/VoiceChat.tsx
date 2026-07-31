import { findCharacter } from '../data/characters'
import { useVoiceChat } from '../hooks/useVoiceChat'
import type { VoiceStatus } from '../hooks/useVoiceChat'

interface VoiceChatProps {
  characterId: string
}

const STATUS_HINT: Record<VoiceStatus, string> = {
  idle: '按住和我说话',
  listening: '我在听哦，直接说吧',
  recording: '我在听，说完松开哦',
  thinking: '让我想一想…',
  speaking: '我在说话啦',
}

const HANDSFREE_HINT: Record<VoiceStatus, string> = {
  idle: '我在听哦，直接说吧',
  listening: '我在听哦，直接说吧',
  recording: '你说，我记着呢…',
  thinking: '让我想一想…',
  speaking: '我在说话啦',
}

/** 浮在舞台上的语音对话：顶部角色气泡 + 右下角麦克风（按住说话 / 免手持）。 */
export default function VoiceChat({ characterId }: VoiceChatProps) {
  const character = findCharacter(characterId)
  const {
    status,
    reply,
    handsFree,
    micLevel,
    startRecording,
    stopRecording,
    toggleHandsFree,
  } = useVoiceChat(characterId)

  const bubbleText = status === 'thinking' ? '想一想…' : reply ? reply.text : character.greeting

  return (
    <>
      <div className={`chat-bubble ${status}`}>
        <span className="chat-name">{character.name}</span>
        {reply?.heard && <span className="chat-heard">你说：{reply.heard}</span>}
        <p className="chat-text">{bubbleText}</p>
      </div>

      <div className="voice-controls">
        <button
          className={`handsfree-toggle ${handsFree ? 'on' : ''}`}
          onClick={toggleHandsFree}
          aria-label="免手持聊天"
        >
          {handsFree ? '自由聊 开' : '自由聊 关'}
        </button>
        <div className="mic-wrap">
          {handsFree && (status === 'listening' || status === 'recording') && (
            <span
              className="mic-ripple"
              style={{ transform: `scale(${1 + micLevel * 0.9})` }}
            />
          )}
          <button
            className={`mic-button ${status} ${handsFree ? 'handsfree' : ''}`}
            disabled={status === 'thinking' || handsFree}
            onPointerDown={(e) => {
              e.preventDefault()
              if (!handsFree) void startRecording()
            }}
            onPointerUp={(e) => {
              e.preventDefault()
              if (!handsFree) void stopRecording()
            }}
            onPointerLeave={() => {
              if (!handsFree && status === 'recording') void stopRecording()
            }}
            onContextMenu={(e) => e.preventDefault()}
            aria-label="按住说话"
          >
            {status === 'recording' ? '🔴' : status === 'listening' ? '👂' : '🎤'}
          </button>
        </div>
        <span className="mic-hint">
          {handsFree ? HANDSFREE_HINT[status] : STATUS_HINT[status]}
        </span>
      </div>
    </>
  )
}
