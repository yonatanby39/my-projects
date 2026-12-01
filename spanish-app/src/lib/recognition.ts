/**
 * Speaking practice with the browser's speech recognition (Web Speech API).
 * Grading is lenient: accents, punctuation and small slips are ignored, and any of the
 * recognizer's alternatives may match.
 */
import { normalize } from './answer'

/** Share of the expected words that must be heard for the answer to count. */
export const SPOKEN_PASS = 0.75

export interface SpokenResult {
  correct: boolean
  /** 0..1, share of expected words heard (best alternative). */
  score: number
  /** The alternative that matched best, as recognized. */
  heard: string
}

/** Words of a phrase, normalized; parenthesized hints and article markers like "(la)" are dropped. */
function tokens(text: string): string[] {
  return normalize(text.replace(/\([^)]*\)/g, ' ')).split(' ').filter(Boolean)
}

/** Edit distance, for forgiving one wrong letter in longer words. */
function distance(a: string, b: string): number {
  const prev = Array.from({ length: b.length + 1 }, (_, i) => i)
  for (let i = 1; i <= a.length; i++) {
    let diag = prev[0]
    prev[0] = i
    for (let j = 1; j <= b.length; j++) {
      const tmp = prev[j]
      prev[j] = Math.min(prev[j] + 1, prev[j - 1] + 1, diag + (a[i - 1] === b[j - 1] ? 0 : 1))
      diag = tmp
    }
  }
  return prev[b.length]
}

function sameWord(a: string, b: string): boolean {
  if (a === b) return true
  return Math.min(a.length, b.length) >= 5 && distance(a, b) <= 1
}

/** Share of expected words found, in order, in what was heard. */
export function spokenScore(expected: string, heard: string): number {
  const want = tokens(expected)
  const got = tokens(heard)
  if (want.length === 0) return 0
  let found = 0
  let from = 0
  for (const w of want) {
    const at = got.findIndex((g, i) => i >= from && sameWord(w, g))
    if (at >= 0) {
      found++
      from = at + 1
    }
  }
  return found / want.length
}

export function gradeSpoken(expected: string | string[], alternatives: string[]): SpokenResult {
  const targets = Array.isArray(expected) ? expected : [expected]
  let best: SpokenResult = { correct: false, score: 0, heard: alternatives[0] ?? '' }
  for (const heard of alternatives) {
    for (const t of targets) {
      const score = spokenScore(t, heard)
      if (score > best.score) best = { correct: score >= SPOKEN_PASS, score, heard }
    }
  }
  return best
}

// ---------- browser wrapper ----------

interface RecognitionLike {
  lang: string
  interimResults: boolean
  maxAlternatives: number
  continuous: boolean
  start(): void
  abort(): void
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null
  onerror: ((e: { error: string }) => void) | null
  onend: (() => void) | null
}
type RecognitionCtor = new () => RecognitionLike

function recognitionCtor(): RecognitionCtor | null {
  if (typeof window === 'undefined') return null
  const w = window as unknown as { SpeechRecognition?: RecognitionCtor; webkitSpeechRecognition?: RecognitionCtor }
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null
}

const BLOCKED_KEY = 'spanish-app:mic-blocked'

/** Whether this browser can do speech recognition and the learner has not blocked it here. */
export function recognitionSupported(): boolean {
  if (!recognitionCtor()) return false
  try {
    return globalThis.localStorage?.getItem(BLOCKED_KEY) !== '1'
  } catch {
    return true
  }
}

export type ListenError = 'no-speech' | 'blocked' | 'failed'

export interface Listening {
  stop: () => void
}

/** Listens for one utterance in Argentine Spanish and returns the recognizer's alternatives. */
export function listenOnce(onDone: (alternatives: string[] | null, error?: ListenError) => void): Listening {
  const Ctor = recognitionCtor()
  if (!Ctor) {
    onDone(null, 'failed')
    return { stop: () => {} }
  }
  const rec = new Ctor()
  rec.lang = 'es-AR'
  rec.interimResults = false
  rec.maxAlternatives = 5
  rec.continuous = false
  let finished = false
  const finish = (alts: string[] | null, error?: ListenError) => {
    if (finished) return
    finished = true
    onDone(alts, error)
  }
  rec.onresult = (e) => {
    const first = e.results[0]
    const alts: string[] = []
    for (let i = 0; i < (first?.length ?? 0); i++) alts.push(first[i].transcript)
    finish(alts.length ? alts : null, alts.length ? undefined : 'no-speech')
  }
  rec.onerror = (e) => {
    if (e.error === 'not-allowed' || e.error === 'service-not-allowed') {
      try {
        globalThis.localStorage?.setItem(BLOCKED_KEY, '1')
      } catch {
        // ignore
      }
      finish(null, 'blocked')
    } else finish(null, e.error === 'no-speech' ? 'no-speech' : 'failed')
  }
  rec.onend = () => finish(null, 'no-speech')
  try {
    rec.start()
  } catch {
    finish(null, 'failed')
  }
  return { stop: () => rec.abort() }
}

/** Allow speaking practice again after it was blocked (from settings). */
export function unblockMic(): void {
  try {
    globalThis.localStorage?.removeItem(BLOCKED_KEY)
  } catch {
    // ignore
  }
}
