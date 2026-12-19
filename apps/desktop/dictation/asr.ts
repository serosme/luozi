import type { Buffer } from 'node:buffer'
import { buffer } from 'node:stream/consumers'
import { Microphone } from 'decibri'
import { getSettings } from '../server/index.ts'

const endpoint = 'https://ws-lcd36h8nvhamvqa8.cn-beijing.maas.aliyuncs.com/api/v1/services/aigc/multimodal-generation/generation'
const SAMPLE_RATE = 16000
const MIN_PCM_BYTES = SAMPLE_RATE * 2 / 10 // 100ms，单声道 16 位 PCM

export async function record() {
  const mic = await Microphone.open({ sampleRate: SAMPLE_RATE, channels: 1 })
  const pcm = buffer(mic)
  // 设备断开时立即接住拒绝，stop 仍返回原 Promise 供提交时报告错误。
  pcm.catch(() => {})

  return {
    stop() {
      mic.stop()
      return pcm
    },
  }
}

export async function transcribe(pcm: Buffer): Promise<string> {
  if (pcm.length < MIN_PCM_BYTES || pcm.every(byte => byte === 0))
    return ''

  const { asr } = await getSettings()
  if (!asr.sk)
    throw new Error('Enter your API key in Settings first.')

  const vocabulary = asr.hotwords.length
    ? Object.fromEntries(asr.hotwords.map(word => [word, 4]))
    : undefined

  const res = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${asr.sk}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: 'qwen-audio-3.1-asr-flash',
      input: {
        messages: [
          {
            role: 'user',
            content: [
              {
                type: 'input_audio',
                input_audio: { data: `data:audio/pcm;base64,${pcm.toString('base64')}` },
              },
            ],
          },
        ],
      },
      parameters: { format: 'pcm', sample_rate: SAMPLE_RATE, vocabulary },
    }),
    signal: AbortSignal.timeout(20_000),
  })

  const body = await res.json().catch(() => null) as { code?: string, message?: string, text?: string } | null
  if (!res.ok) {
    // 此接口将未检测到有效语音作为 HTTP 400 返回。
    if (res.status === 400 && body?.code === 'CLIENT_ERROR' && body.message === 'ASR_RESPONSE_HAVE_NO_WORDS')
      return ''
    const detail = typeof body?.code === 'string'
      ? ` (${body.code})`
      : ''
    throw new Error(`Speech recognition service returned HTTP ${res.status}${detail}`)
  }
  if (typeof body?.text !== 'string')
    throw new TypeError('The speech recognition service returned an invalid transcript.')
  return body.text.trim()
}
