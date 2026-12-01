import { useState } from 'react'
import { sendLoginEmail, signOut, verifyLoginCode } from '../lib/cloud'
import type { SyncStatus } from '../useCloudSync'

interface Props {
  email: string | null
  status: SyncStatus
  lastSynced: Date | null
}

const STATUS_TEXT: Record<SyncStatus, string> = {
  off: 'לא מחובר',
  syncing: 'מסנכרן…',
  synced: 'ההתקדמות שמורה בענן',
  error: 'אין חיבור כרגע. ננסה שוב כשתחזור לאפליקציה.',
}

const field = 'min-h-12 w-full rounded-xl border border-slate-200 px-3 text-lg'
const button = 'min-h-12 rounded-2xl bg-sky-500 px-4 text-lg font-semibold text-white shadow active:scale-[0.98] disabled:opacity-50'

export function CloudBackup({ email, status, lastSynced }: Props) {
  const [input, setInput] = useState('')
  const [code, setCode] = useState('')
  const [sent, setSent] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  if (email) {
    return (
      <section className="flex flex-col gap-2 rounded-2xl bg-white p-4 shadow-sm">
        <h2 className="text-lg font-semibold">גיבוי בענן</h2>
        <p className="text-slate-600">
          מחובר בתור <span dir="ltr">{email}</span>
        </p>
        <p className={status === 'error' ? 'text-orange-600' : 'text-emerald-700'}>
          {STATUS_TEXT[status]}
          {status === 'synced' && lastSynced && ` (${lastSynced.toLocaleTimeString('he-IL', { hour: '2-digit', minute: '2-digit' })})`}
        </p>
        <p className="text-sm text-slate-500">התחבר עם אותו מייל בטלפון ובמחשב, וההתקדמות תתמזג אוטומטית.</p>
        <button type="button" className="min-h-12 rounded-2xl bg-slate-100 text-slate-700 active:scale-[0.98]" onClick={() => void signOut()}>
          התנתק
        </button>
      </section>
    )
  }

  const send = async () => {
    setBusy(true)
    setError(null)
    const err = await sendLoginEmail(input)
    setBusy(false)
    if (err) setError('לא הצלחנו לשלוח. בדוק את כתובת המייל ונסה שוב.')
    else setSent(true)
  }

  const verify = async () => {
    setBusy(true)
    setError(null)
    const err = await verifyLoginCode(input, code)
    setBusy(false)
    if (err) setError('הקוד לא מתאים או שפג תוקפו.')
  }

  return (
    <section className="flex flex-col gap-3 rounded-2xl bg-white p-4 shadow-sm">
      <h2 className="text-lg font-semibold">גיבוי בענן</h2>
      <p className="text-sm text-slate-600">שמור את ההתקדמות כדי לא לאבד אותה ולהמשיך ממכשיר אחר. בלי סיסמה: נשלח לך קישור למייל.</p>
      {!sent ? (
        <>
          <input
            className={field}
            type="email"
            dir="ltr"
            inputMode="email"
            autoComplete="email"
            placeholder="name@example.com"
            value={input}
            onChange={(e) => setInput(e.target.value)}
          />
          <button type="button" className={button} disabled={busy || !input.includes('@')} onClick={() => void send()}>
            {busy ? 'שולח…' : 'שלח לי קישור התחברות'}
          </button>
        </>
      ) : (
        <>
          <p className="text-slate-700">
            שלחנו מייל ל־<span dir="ltr">{input}</span>. לחץ על הקישור שבו.
          </p>
          <p className="text-sm text-slate-500">אם המייל כולל קוד בן 6 ספרות (נוח באפליקציה המותקנת באייפון), אפשר להקליד אותו כאן:</p>
          <input
            className={field}
            dir="ltr"
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={8}
            placeholder="123456"
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
          />
          <button type="button" className={button} disabled={busy || code.length < 6} onClick={() => void verify()}>
            התחבר עם הקוד
          </button>
          <button type="button" className="text-sm text-slate-500 underline" onClick={() => setSent(false)}>
            מייל אחר / שלח שוב
          </button>
        </>
      )}
      {error && <p className="text-orange-600">{error}</p>}
    </section>
  )
}
