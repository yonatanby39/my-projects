import { useState } from 'react'
import { type Unit, currentUnit } from '../lib/path'

interface Props {
  path: { main: Unit[]; basics: Unit[] }
  highlight: boolean
  onStart: (topicId: string) => void
}

/** The learning path: continue button, units with progress, optional basics. */
export function Path({ path, highlight, onStart }: Props) {
  const [showBasics, setShowBasics] = useState(false)
  const cur = currentUnit(path)

  return (
    <section className="flex flex-col gap-3 rounded-2xl bg-white p-4 shadow-sm">
      <h2 className="text-lg font-bold">🧭 מסלול הלימוד</h2>
      {cur ? (
        <button
          type="button"
          onClick={() => onStart(cur.topic.id)}
          className={`flex min-h-16 items-center gap-3 rounded-2xl border-b-4 px-4 text-start active:translate-y-0.5 active:border-b-2 ${
            highlight ? 'border-orange-600 bg-orange-500 text-white' : 'border-orange-200 bg-orange-50 text-orange-700'
          }`}
        >
          <span className="flex-1">
            <span className="block text-sm opacity-90">{cur.learned > 0 ? 'להמשיך' : 'שיעור חדש'}</span>
            <span className="block text-xl font-semibold">{cur.topic.he}</span>
          </span>
          <span className="text-sm font-semibold">
            {cur.learned}/{cur.total}
          </span>
        </button>
      ) : (
        <p className="text-center">סיימת את כל המסלול! 🎉</p>
      )}

      <ol className="flex flex-col gap-2">
        {path.main.map((u, i) => (
          <UnitRow key={u.topic.id} unit={u} index={i + 1} current={u === cur} onStart={onStart} />
        ))}
      </ol>

      {path.basics.length > 0 && (
        <>
          <button
            type="button"
            onClick={() => setShowBasics((v) => !v)}
            className="min-h-12 text-sm text-slate-600"
            aria-expanded={showBasics}
          >
            {showBasics ? 'הסתר את יחידות הבסיס ▲' : `יחידות בסיס (${path.basics.length}) — לחזרה אם צריך ▼`}
          </button>
          {showBasics && (
            <ol className="flex flex-col gap-2">
              {path.basics.map((u) => (
                <UnitRow key={u.topic.id} unit={u} current={false} onStart={onStart} />
              ))}
            </ol>
          )}
        </>
      )}
    </section>
  )
}

function UnitRow({ unit: u, index, current, onStart }: { unit: Unit; index?: number; current: boolean; onStart: (id: string) => void }) {
  const pct = u.total ? Math.round((u.learned / u.total) * 100) : 0
  return (
    <li>
      <button
        type="button"
        disabled={!u.unlocked || u.complete}
        onClick={() => onStart(u.topic.id)}
        className={`flex min-h-14 w-full items-center gap-3 rounded-xl border-2 px-3 text-start ${
          current ? 'border-orange-300 bg-orange-50' : 'border-slate-100'
        } ${!u.unlocked ? 'opacity-50' : ''}`}
      >
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-100 text-sm font-bold">
          {u.complete ? '✓' : !u.unlocked ? '🔒' : (index ?? '•')}
        </span>
        <span className="flex-1">
          <span className="block font-semibold">{u.topic.he}</span>
          <span className="mt-1 block h-2 overflow-hidden rounded-full bg-slate-100">
            <span className={`block h-full rounded-full ${u.complete ? 'bg-green-500' : 'bg-orange-400'}`} style={{ width: `${pct}%` }} />
          </span>
        </span>
        <span className="w-12 text-end text-xs text-slate-500">
          {u.learned}/{u.total}
        </span>
      </button>
    </li>
  )
}
