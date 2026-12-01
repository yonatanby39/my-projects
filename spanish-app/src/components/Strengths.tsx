import { useState } from 'react'
import { SKILL_LABELS, type Skill, type SkillStats, skillAccuracy, strengthSummary } from '../lib/adaptive'
import { displaySpanish, wordsById } from '../lib/content'
import type { CardState } from '../lib/srs'
import { Es } from './Es'

const SKILLS: Skill[] = ['vocab', 'listening', 'sentences', 'conversation', 'speaking']

/** "Your strengths" panel: accuracy per skill and the words that are strong / need work. */
export function Strengths({ cards, skillStats }: { cards: Record<string, CardState>; skillStats: SkillStats }) {
  const [open, setOpen] = useState<'weak' | 'strong' | null>(null)
  const summary = strengthSummary(cards, wordsById)
  if (summary.total === 0) return null
  const list = open === 'weak' ? summary.weak : open === 'strong' ? summary.strong : []

  return (
    <section className="flex flex-col gap-3 rounded-2xl bg-white p-4 shadow-sm">
      <h2 className="text-lg font-bold">איפה אני עומד</h2>
      <div className="flex flex-col gap-2">
        {SKILLS.map((skill) => {
          const acc = skillAccuracy(skillStats, skill)
          const pct = acc === null ? null : Math.round(acc * 100)
          const color = pct === null ? 'bg-slate-300' : pct >= 80 ? 'bg-green-500' : pct >= 60 ? 'bg-amber-400' : 'bg-red-400'
          return (
            <div key={skill}>
              <div className="flex justify-between text-sm">
                <span>{SKILL_LABELS[skill]}</span>
                <span className="text-slate-500">{pct === null ? 'עוד אין מספיק נתונים' : `${pct}%`}</span>
              </div>
              <div className="mt-1 h-2.5 overflow-hidden rounded-full bg-slate-100">
                <div className={`h-full rounded-full ${color}`} style={{ width: `${pct ?? 0}%` }} />
              </div>
            </div>
          )
        })}
      </div>
      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => setOpen(open === 'strong' ? null : 'strong')}
          className={`min-h-12 rounded-xl border-2 px-2 text-sm font-semibold ${open === 'strong' ? 'border-green-500 bg-green-50' : 'border-slate-100'}`}
        >
          💪 חזק ב-{summary.strong.length} מילים
        </button>
        <button
          type="button"
          onClick={() => setOpen(open === 'weak' ? null : 'weak')}
          className={`min-h-12 rounded-xl border-2 px-2 text-sm font-semibold ${open === 'weak' ? 'border-red-400 bg-red-50' : 'border-slate-100'}`}
        >
          🎯 {summary.weak.length} מילים לחיזוק
        </button>
      </div>
      {open && (
        <ul className="grid max-h-64 gap-1.5 overflow-y-auto border-t border-slate-100 pt-2">
          {list.length === 0 && <li className="text-sm text-slate-500">עוד אין מילים כאן.</li>}
          {list.map((w) => (
            <li key={w.id} className="flex justify-between gap-3">
              <Es className="font-semibold">{displaySpanish(w)}</Es>
              <span className="text-slate-600">{w.he}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
