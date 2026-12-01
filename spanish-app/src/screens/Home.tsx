import { useState } from 'react'
import { Es } from '../components/Es'
import { displaySpanish, topics, words, wordsById } from '../lib/content'
import { Path } from '../components/Path'
import { type Story, type StoryRecord, recommendedStory, stories } from '../lib/story'
import { Strengths } from '../components/Strengths'
import { buildPath } from '../lib/path'
import { weakWordIds } from '../lib/adaptive'
import { type Conversation, conversations, recommendedConversation } from '../lib/conversation'
import { dueWordIds, stats, xpToday } from '../lib/progress'
import type { AppState } from '../lib/storage'

const WHATS_NEW_KEY = 'spanish-app:seen-v6'

interface Props {
  state: AppState
  today: string
  onStartLesson: (topicId: string) => void
  onStartReview: () => void
  onStartConjugation: () => void
  onStartPractice: () => void
  onStartStory: (s: Story) => void
  onStartChat: (c: Conversation) => void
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

export function Home({ state, today, onStartLesson, onStartReview, onStartConjugation, onStartPractice, onStartChat, onStartStory, onOpenSettings }: Props) {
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
            <p className="font-bold text-violet-800">✨ חדש: סיפורים קצרים, שיעורים מעורבים ודיבור מגוון</p>
            <p className="mt-1 text-sm text-violet-700">כל שיעור משלב מילים, ביטויים ומשפטים, ויש 4 יחידות חדשות. גיבוי בענן: הגדרות.</p>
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

      <Path path={buildPath(topics, words, state.cards, state.settings.skipBasics)} highlight={due.length === 0} onStart={onStartLesson} />

      {s.wordsLearned >= 4 && (
        <button
          type="button"
          onClick={onStartPractice}
          className="flex min-h-16 flex-col items-center justify-center rounded-2xl border-b-4 border-violet-700 bg-violet-600 px-6 py-2 text-white shadow active:translate-y-0.5 active:border-b-2"
        >
          <span className="text-xl font-semibold">🎯 תרגול אישי</span>
          <span className="text-sm opacity-90">
            {weakWordIds(state.cards, 99).length > 0
              ? `מתמקד ב-${Math.min(7, weakWordIds(state.cards, 99).length)} מילים שקשות לך`
              : 'שומר על מה שאתה כבר יודע'}
          </span>
        </button>
      )}

      <Conversations done={state.conversations} onStart={onStartChat} />

      <Stories done={state.stories} onStart={onStartStory} />

      <Strengths cards={state.cards} skillStats={state.skillStats} />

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

function Conversations({
  done,
  onStart,
}: {
  done: Record<string, { completed: number; bestMistakes: number }>
  onStart: (c: Conversation) => void
}) {
  const recommended = recommendedConversation(done)
  return (
    <section className="flex flex-col gap-3 rounded-2xl bg-white p-4 shadow-sm">
      <div className="flex items-baseline justify-between">
        <h2 className="text-lg font-bold">💬 שיחות</h2>
        <span className="text-sm text-slate-500">
          {Object.keys(done).length}/{conversations.length}
        </span>
      </div>
      <button
        type="button"
        onClick={() => onStart(recommended)}
        className="flex min-h-16 items-center gap-3 rounded-2xl border-b-4 border-sky-600 bg-sky-500 px-4 text-start text-white active:translate-y-0.5 active:border-b-2"
      >
        <span className="text-3xl">{recommended.character.emoji}</span>
        <span className="flex-1">
          <span className="block text-sm opacity-90">{done[recommended.id] ? 'כדאי לתרגל שוב' : 'השיחה הבאה'}</span>
          <span className="block text-lg font-semibold">{recommended.title}</span>
        </span>
        <span className="text-xl">←</span>
      </button>
      <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
        {conversations.map((c) => {
          const d = done[c.id]
          return (
            <button
              key={c.id}
              type="button"
              onClick={() => onStart(c)}
              className="flex min-h-20 w-24 shrink-0 flex-col items-center justify-center gap-1 rounded-xl border-2 border-slate-100 p-2 text-center active:scale-95"
            >
              <span className="text-2xl">{c.character.emoji}</span>
              <span className="text-xs leading-tight">{c.title}</span>
              <span className="text-xs">{d ? (d.bestMistakes === 0 ? '⭐' : '✓') : ' '}</span>
            </button>
          )
        })}
      </div>
    </section>
  )
}

function Stories({ done, onStart }: { done: Record<string, StoryRecord>; onStart: (s: Story) => void }) {
  const next = recommendedStory(done)
  return (
    <section className="flex flex-col gap-3 rounded-2xl bg-white p-4 shadow-sm">
      <div className="flex items-baseline justify-between">
        <h2 className="text-lg font-bold">📖 סיפורים קצרים</h2>
        <span className="text-sm text-slate-500">
          {Object.keys(done).length}/{stories.length}
        </span>
      </div>
      <button
        type="button"
        onClick={() => onStart(next)}
        className="flex min-h-16 items-center gap-3 rounded-2xl border-b-4 border-teal-700 bg-teal-600 px-4 text-start text-white active:translate-y-0.5 active:border-b-2"
      >
        <span className="text-3xl">{next.emoji}</span>
        <span className="flex-1">
          <span className="block text-sm opacity-90">{done[next.id] ? 'כדאי לקרוא שוב' : 'הסיפור הבא'}</span>
          <span className="block text-lg font-semibold">{next.title}</span>
        </span>
        <span className="text-xl">←</span>
      </button>
      <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
        {stories.map((st) => {
          const d = done[st.id]
          return (
            <button
              key={st.id}
              type="button"
              onClick={() => onStart(st)}
              className="flex min-h-20 w-24 shrink-0 flex-col items-center justify-center gap-1 rounded-xl border-2 border-slate-100 p-2 text-center active:scale-95"
            >
              <span className="text-2xl">{st.emoji}</span>
              <span className="text-xs leading-tight">{st.title}</span>
              <span className="text-xs">{d ? (d.bestCorrect === st.questions.length ? '⭐' : '✓') : ' '}</span>
            </button>
          )
        })}
      </div>
    </section>
  )
}
