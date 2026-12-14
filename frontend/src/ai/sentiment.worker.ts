import { pipeline, type TextClassificationPipeline } from '@huggingface/transformers'
import { SENTIMENT_MODEL } from './model'

const CHUNK_WORDS = 200
let loading: Promise<TextClassificationPipeline> | null = null

function load() {
  loading ??= pipeline('text-classification', SENTIMENT_MODEL, {
    dtype: 'q8',
    progress_callback: (p: { status: string; file?: string; progress?: number }) => {
      if (p.status === 'progress' && p.file?.endsWith('.onnx')) self.postMessage({ type: 'download', percent: Math.round(p.progress ?? 0) })
    },
  }) as Promise<TextClassificationPipeline>
  return loading
}

function chunks(text: string): string[] {
  const all = text.split(/\s+/)
  if (all.length <= CHUNK_WORDS) return [text]
  return [all.slice(0, CHUNK_WORDS).join(' '), all.slice(-CHUNK_WORDS).join(' ')]
}

self.onmessage = async (event: MessageEvent<{ texts: string[] }>) => {
  try {
    const classify = await load()
    const { texts } = event.data
    for (let i = 0; i < texts.length; i++) {
      let total = 0
      const parts = chunks(texts[i])
      for (const part of parts) {
        const labels = (await classify(part, { top_k: null })) as { label: string; score: number }[]
        const positive = labels.find((l) => l.label === 'POSITIVE')?.score ?? 0
        total += positive * 2 - 1
      }
      self.postMessage({ type: 'score', text: texts[i], score: total / parts.length, done: i + 1, total: texts.length })
    }
    self.postMessage({ type: 'finished' })
  } catch (error) {
    loading = null
    self.postMessage({ type: 'error', message: error instanceof Error ? error.message : String(error) })
  }
}
