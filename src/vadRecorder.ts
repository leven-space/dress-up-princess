/** 免手持 VAD 录音器：麦克风常开，能量检测自动断句，说完一句回调 wav Blob。 */

import { TARGET_RATE, encodeWav, mergeChunks, resample } from './recorder'

/** 判定为人声的 RMS 能量阈值（回声消除后环境噪声一般 < 0.01） */
const SPEECH_THRESHOLD = 0.02
/** 静音多久判定"说完了"（ms） */
const SILENCE_MS = 800
/** 短于此时长的语音段视为杂音丢弃（ms） */
const MIN_SPEECH_MS = 400
/** 语音段开头回补的缓冲帧数（避免吃掉第一个字） */
const PREROLL_FRAMES = 3
/** 单句最长录音时长（ms），防止持续噪声导致无限录音 */
const MAX_SPEECH_MS = 15000

export interface VadCallbacks {
  /** 检测到开始说话 */
  onSpeechStart: () => void
  /** 一句话说完，返回 16k wav */
  onSpeechEnd: (wav: Blob) => void
  /** 实时音量 0~1（用于 UI 波纹动画） */
  onLevel?: (level: number) => void
}

export class VadRecorder {
  private stream: MediaStream | null = null
  private ctx: AudioContext | null = null
  private processor: ScriptProcessorNode | null = null
  private source: MediaStreamAudioSourceNode | null = null
  private sampleRate = 48000

  private paused = false
  private speaking = false
  private silentMs = 0
  private speechMs = 0
  private chunks: Float32Array[] = []
  private preroll: Float32Array[] = []
  private callbacks: VadCallbacks

  constructor(callbacks: VadCallbacks) {
    this.callbacks = callbacks
  }

  async start(): Promise<void> {
    this.stream = await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: true, noiseSuppression: true },
    })
    this.ctx = new AudioContext()
    this.sampleRate = this.ctx.sampleRate
    this.source = this.ctx.createMediaStreamSource(this.stream)
    this.processor = this.ctx.createScriptProcessor(4096, 1, 1)
    this.processor.onaudioprocess = (e) => this.handleFrame(e.inputBuffer.getChannelData(0))
    this.source.connect(this.processor)
    this.processor.connect(this.ctx.destination)
  }

  /** 老师说话/思考期间暂停聆听，防止回声自触发。 */
  pause(): void {
    this.paused = true
    this.resetSegment()
  }

  resume(): void {
    this.paused = false
  }

  stop(): void {
    this.processor?.disconnect()
    this.source?.disconnect()
    this.stream?.getTracks().forEach((t) => t.stop())
    this.ctx?.close().catch(() => {})
    this.stream = null
    this.ctx = null
    this.processor = null
    this.source = null
    this.resetSegment()
  }

  private resetSegment(): void {
    this.speaking = false
    this.silentMs = 0
    this.speechMs = 0
    this.chunks = []
    this.preroll = []
  }

  private handleFrame(data: Float32Array): void {
    const frameMs = (data.length / this.sampleRate) * 1000
    let sum = 0
    for (let i = 0; i < data.length; i++) sum += data[i] * data[i]
    const rms = Math.sqrt(sum / data.length)
    this.callbacks.onLevel?.(Math.min(1, rms * 12))

    if (this.paused) return

    const isSpeech = rms >= SPEECH_THRESHOLD

    if (!this.speaking) {
      // 空闲：维护 preroll 环形缓冲，检测到人声进入录音态
      this.preroll.push(new Float32Array(data))
      if (this.preroll.length > PREROLL_FRAMES) this.preroll.shift()
      if (isSpeech) {
        this.speaking = true
        this.chunks = [...this.preroll]
        this.preroll = []
        this.speechMs = frameMs
        this.silentMs = 0
        this.callbacks.onSpeechStart()
      }
      return
    }

    // 录音中
    this.chunks.push(new Float32Array(data))
    this.speechMs += frameMs
    this.silentMs = isSpeech ? 0 : this.silentMs + frameMs

    if (this.silentMs >= SILENCE_MS || this.speechMs >= MAX_SPEECH_MS) {
      const voicedMs = this.speechMs - this.silentMs
      const chunks = this.chunks
      this.resetSegment()
      if (voicedMs < MIN_SPEECH_MS) return // 杂音，丢弃
      const pcm = mergeChunks(chunks)
      const wav = encodeWav(resample(pcm, this.sampleRate, TARGET_RATE), TARGET_RATE)
      this.callbacks.onSpeechEnd(wav)
    }
  }
}
