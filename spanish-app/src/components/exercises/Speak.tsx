import { useEffect, useRef, useState } from 'react'
import { acceptedAnswers, displaySpanish } from '../../lib/content'
import { type ListenError, type Listening, gradeSpoken, listenOnce } from '../../lib/recognition'
import { speak } from '../../lib/speech'
import { Es } from '../Es'
import { Prompt } from './Prompt'
import type { ExerciseProps } from './types'

const MAX_TRIES = 3

const ERROR_TEXT: Record<ListenError, string> = {
  'no-speech': 'לא שמעתי כלום. לחץ על המיקרופון ודבר.',
  blocked: 'אין גישה למיקרופון. אפשר לאשר אותה בהגדרות הדפדפן, או לדלג.',
  failed: 'הזיהוי לא עבד הפעם. נסה שוב או דלג.',
}

/** Say the word or phrase out loud; graded with speech recognition. */
export function Speak({ exercise, voiceURI, result, onAnswer }: ExerciseProps<'speak'>) {
  const text = displaySpanish(exercise.word)
  const [listening, setListening] = useState(false)
  const [tries, setTries] = useState(0)
  const [heard, setHeard] = useState<string | null>(null)
  const [error, setError] = useState<ListenError | null>(null)
  const active = useRef<Listening | null>(null)

  useEffect(() => () => active.current?.stop(), [])

  const start = () => {
    if (listening || result) return
    setError(null)
    setHeard(null)
    setListening(true)
    active.current = listenOnce((alts, err) => {
      setListening(false)
      active.current = null
      if (!alts) {
        setError(err ?? 'failed')
        return
      }
      const r = gradeSpoken([text, ...acceptedAnswers(exercise.word)], alts)
      setHeard(r.heard)
      const used = tries + 1
      setTries(used)
      if (r.correct) onAnswer({ correct: true, status: 'exact', expected: text })
      else if (used >= MAX_TRIES) onAnswer({ correct: false, status: 'wrong', expected: text })
    })
  }

  // Skipping does not count against the learner.
  const skip = () => onAnswer({ correct: true, status: 'exact', expected: text })

  return (
    <Prompt title="אמור בקול">
      <div className="flex flex-col items-center gap-2 rounded-3xl bg-white p-5 text-center shadow-sm">
        <Es className="text-3xl font-bold">{text}</Es>
        <p className="text-lg text-slate-500">{exercise.word.he}</p>
        <button
          type="button"
          onClick={() => void speak(text, voiceURI)}
          className="mt-1 rounded-full bg-sky-100 px-4 py-2 text-sky-700 active:scale-95"
        >
          🔊 איך אומרים?
        </button>
      </div>

      <div className="flex flex-col items-center gap-3 py-2">
        <button
          type="button"
          aria-label="דבר"
          disabled={!!result}
          onClick={start}
          className={`h-28 w-28 rounded-full border-b-4 text-5xl text-white shadow active:translate-y-0.5 active:border-b-2 ${
            listening ? 'animate-pulse border-red-700 bg-red-500' : 'border-orange-600 bg-orange-500'
          }`}
        >
          🎤
        </button>
        <p className="text-slate-600">{listening ? 'מקשיב… דבר עכשיו' : tries === 0 ? 'לחץ ודבר' : ''}</p>
        {heard !== null && !result && (
          <p className="text-center text-slate-700">
            שמעתי: <Es className="font-semibold">{heard}</Es>
            <span className="block text-sm text-orange-600">כמעט! נסה שוב ({MAX_TRIES - tries} ניסיונות נשארו)</span>
          </p>
        )}
        {error && <p className="text-center text-orange-600">{ERROR_TEXT[error]}</p>}
        {!result && (
          <button type="button" onClick={skip} className="text-sm text-slate-500 underline">
            לא יכול לדבר עכשיו, דלג
          </button>
        )}
      </div>
    </Prompt>
  )
}
