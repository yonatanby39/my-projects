import { useEffect, useMemo, useRef, useState } from 'react'
import { Es } from '../components/Es'
import { Options } from '../components/exercises/Options'
import { playComplete, playCorrect, playWrong } from '../lib/sound'
import { speak } from '../lib/speech'
import { type Story, isCorrectAnswer, shuffledAnswers } from '../lib/story'

interface Props {
  story: Story
  voiceURI: string | null
  soundOn: boolean
  onFinish: (correct: number) => void
  onExit: () => void
}

/** Read and hear a short story line by line, then answer questions about it. */
export function StoryScreen({ story, voiceURI, soundOn, onFinish, onExit }: Props) {
  const [shown, setShown] = useState(1)
  const [openHe, setOpenHe] = useState<number | null>(null)
  const [phase, setPhase] = useState<'read' | 'questions'>('read')
  const [qi, setQi] = useState(0)
  const [answered, setAnswered] = useState<boolean | null>(null)
  const [correct, setCorrect] = useState(0)
  const bottom = useRef<HTMLDivElement>(null)
  const options = useMemo(() => story.questions.map((q) => shuffledAnswers(q)), [story])

  const allShown = shown >= story.lines.length
  const total = story.lines.length + story.questions.length
  const done = phase === 'read' ? shown - 1 : story.lines.length + qi

  useEffect(() => {
    if (phase !== 'read') return
    void speak(story.lines[shown - 1].es, voiceURI)
    bottom.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
  }, [phase, shown, story, voiceURI])

  const question = story.questions[qi]
  const pick = (opt: string) => {
    const ok = isCorrectAnswer(question, opt)
    setAnswered(ok)
    if (ok) setCorrect((c) => c + 1)
    if (soundOn) (ok ? playCorrect : playWrong)()
  }
  const nextQuestion = () => {
    if (qi + 1 >= story.questions.length) {
      if (soundOn) playComplete()
      onFinish(correct)
      return
    }
    setQi(qi + 1)
    setAnswered(null)
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col gap-4 p-5 pb-40">
      <header className="flex items-center gap-3 pt-2">
        <button
          type="button"
          onClick={onExit}
          aria-label="יציאה"
          className="h-11 w-11 shrink-0 rounded-full bg-white text-lg shadow-sm active:scale-95"
        >
          ✕
        </button>
        <div className="h-4 flex-1 overflow-hidden rounded-full bg-slate-200">
          <div
            className="h-full rounded-full bg-teal-500 transition-all duration-500"
            style={{ width: `${Math.max(4, (done / total) * 100)}%` }}
          />
        </div>
      </header>

      <h1 className="text-2xl font-bold">
        {story.emoji} {story.title}
      </h1>

      {phase === 'read' ? (
        <>
          <p className="text-sm text-slate-500">לחץ על משפט כדי לראות תרגום. 🔊 משמיע שוב.</p>
          <div className="flex flex-col gap-3">
            {story.lines.slice(0, shown).map((line, i) => (
              <div key={i} className="animate-fade-in flex items-start gap-2 rounded-2xl bg-white p-4 shadow-sm">
                <button
                  type="button"
                  className="flex-1 text-start"
                  onClick={() => setOpenHe(openHe === i ? null : i)}
                  aria-expanded={openHe === i}
                >
                  <Es className="block text-xl leading-relaxed">{line.es}</Es>
                  {openHe === i && <span className="mt-1 block text-slate-500">{line.he}</span>}
                </button>
                <button
                  type="button"
                  aria-label="השמע"
                  onClick={() => void speak(line.es, voiceURI)}
                  className="h-11 w-11 shrink-0 rounded-full bg-sky-100 text-lg active:scale-95"
                >
                  🔊
                </button>
              </div>
            ))}
          </div>
          <div ref={bottom} />
          <div className="fixed inset-x-0 bottom-0 z-10 bg-amber-50/95">
            <div className="mx-auto flex max-w-md flex-col p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
              <button
                type="button"
                onClick={() => (allShown ? setPhase('questions') : setShown(shown + 1))}
                className="min-h-14 rounded-2xl border-b-4 border-teal-700 bg-teal-600 text-lg font-bold text-white active:translate-y-0.5 active:border-b-2"
              >
                {allShown ? 'לשאלות ←' : 'המשך'}
              </button>
            </div>
          </div>
        </>
      ) : (
        <div key={qi} className="animate-fade-in flex flex-col gap-4">
          <p className="text-sm font-semibold text-teal-700">
            שאלה {qi + 1} מתוך {story.questions.length}
          </p>
          <h2 className="text-xl font-bold">{question.q}</h2>
          <Options options={options[qi]} answer={question.options[0]} spanish={false} locked={answered !== null} onPick={pick} />
          {answered !== null && (
            <div
              className={`fixed inset-x-0 bottom-0 z-10 animate-slide-up ${answered ? 'bg-green-100' : 'bg-red-100'}`}
            >
              <div className="mx-auto flex max-w-md flex-col gap-3 p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
                <p className={`text-xl font-bold ${answered ? 'text-green-800' : 'text-red-800'}`}>
                  {answered ? '✓ נכון!' : `✗ התשובה: ${question.options[0]}`}
                </p>
                <button
                  type="button"
                  onClick={nextQuestion}
                  className={`min-h-14 rounded-2xl border-b-4 text-lg font-bold text-white active:translate-y-0.5 active:border-b-2 ${
                    answered ? 'border-green-700 bg-green-600' : 'border-red-700 bg-red-500'
                  }`}
                >
                  המשך
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </main>
  )
}
