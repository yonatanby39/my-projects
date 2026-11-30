import { useState } from 'react'
import { Es } from '../components/Es'
import { displaySpanish, wordsById } from '../lib/content'
import { dueWordIds, stats, xpToday } from '../lib/progress'
import type { AppState } from '../lib/storage'

const WHATS_NEW_KEY = 'spanish-app:seen-interactive'

interface Props {
  state: AppState
  today: string
  newWordsAvailable: number
  onStartLesson: () => void
  onStartReview: () => void
  onStartConjugation: () => void
  onOpenSettings: () => void
}

function Stat({ value, label }: { value: number; label: string }) {
  return (
    <div className="flex flex-col items-center rounded-2xl bg-white p-4 shadow-sm">
      <span className="text-3xl font-bold">{value}</span>
      <span className="mt-1 text-center text-sm text-slate-500">{label}</span>
    </div>
  )
}

export function Home({ state, today, newWordsAvailable, onStartLesson, onStartReview, onStartConjugation, onOpenSettings }: Props) {
  const s = stats(state, today)
  const due = dueWordIds(state, today).flatMap((id) => wordsById.get(id) ?? [])
  const [showDue, setShowDue] = useState(false)
  const [showWhatsNew, setShowWhatsNew] = useState(() => localStorage.getItem(WHATS_NEW_KEY) === null)
  const dismissWhatsNew = () => {
    localStorage.setItem(WHATS_NEW_KEY, '1')
    setShowWhatsNew(false)
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col gap-6 p-6">
      <header className="pt-4">
        <div className="flex items-center justify-between">
          <h1 className="text-3xl font-bold">ספרדית ביום</h1>
          <button
            type="button"
            onClick={onOpenSettings}
            aria-label="הגדרות"
            className="h-12 w-12 rounded-full bg-white text-xl shadow-sm active:scale-95"
          >
            ⚙️
          </button>
        </div>
        <p className="mt-1 text-slate-600">
          {s.practicedToday ? 'כל הכבוד, תרגלת היום! 🎉' : '10 עד 15 דקות של ספרדית ארגנטינאית בכל יום'}
        </p>
      </header>

      {showWhatsNew && (
        <section className="flex items-start justify-between gap-3 rounded-2xl border-2 border-violet-200 bg-violet-50 p-4">
          <div>
            <p className="font-bold text-violet-800">✨ חדש: שיעורים אינטראקטיביים</p>
            <p className="mt-1 text-sm text-violet-700">התאמת זוגות, בניית משפטים, השלמת חסר, האזנה והכתבה.</p>
          </div>
          <button type="button" onClick={dismissWhatsNew} aria-label="סגירה" className="h-10 w-10 shrink-0 text-violet-500">
            ✕
          </button>
        </section>
      )}

      <section className="grid grid-cols-3 gap-3">
        <Stat value={s.streak} label="ימים ברצף 🔥" />
        <Stat value={s.wordsLearned} label="מילים שלמדתי" />
        <Stat value={s.dueToday} label="לחזרה היום" />
      </section>

      <section className="rounded-2xl bg-white p-4 shadow-sm">
        <div className="flex justify-between text-sm font-semibold">
          <span>היעד היומי ⚡</span>
          <span>
            {Math.min(xpToday(state, today), state.settings.dailyGoalXp)} / {state.settings.dailyGoalXp}
          </span>
        </div>
        <div className="mt-2 h-3 overflow-hidden rounded-full bg-slate-200">
          <div
            className="h-full rounded-full bg-amber-400 transition-all"
            style={{ width: `${Math.min(100, (xpToday(state, today) / state.settings.dailyGoalXp) * 100)}%` }}
          />
        </div>
      </section>

      {due.length > 0 && (
        <section className="flex flex-col gap-3 rounded-2xl bg-white p-4 shadow-sm">
          <button
            type="button"
            onClick={onStartReview}
            className="min-h-16 rounded-2xl bg-sky-500 px-6 text-xl font-semibold text-white shadow active:scale-[0.98]"
          >
            חזרה: {due.length} מילים
          </button>
          <button
            type="button"
            onClick={() => setShowDue((v) => !v)}
            className="min-h-12 text-sky-700"
            aria-expanded={showDue}
          >
            {showDue ? 'הסתר את הרשימה ▲' : 'אילו מילים לחזרה היום? ▼'}
          </button>
          {showDue && (
            <ul className="grid gap-2 border-t border-slate-100 pt-3">
              {due.map((w) => (
                <li key={w.id} className="flex justify-between gap-3">
                  <Es className="font-semibold">{displaySpanish(w)}</Es>
                  <span className="text-slate-600">{w.he}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      {newWordsAvailable > 0 ? (
        <button
          type="button"
          onClick={onStartLesson}
          className={`min-h-16 rounded-2xl px-6 text-xl font-semibold shadow active:scale-[0.98] ${
            due.length > 0 ? 'bg-white text-orange-600' : 'bg-orange-500 text-white'
          }`}
        >
          שיעור חדש: {newWordsAvailable} מילים
        </button>
      ) : (
        <p className="rounded-2xl bg-white p-4 text-center">למדת את כל המילים! 🎉</p>
      )}

      <button
        type="button"
        onClick={onStartConjugation}
        className="min-h-16 rounded-2xl bg-white px-6 text-xl font-semibold text-violet-700 shadow-sm active:scale-[0.98]"
      >
        תרגול הטיית פעלים
      </button>
    </main>
  )
}
