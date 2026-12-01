import { useEffect, useMemo, useRef, useState } from 'react'
import { Es } from '../components/Es'
import {
  type ChatState,
  type Conversation,
  type Line,
  type ReplyOption,
  advanceNpc,
  conversationXp,
  currentTurn,
  isFinished,
  pick,
  shuffledOptions,
  startChat,
  totalMistakes,
} from '../lib/conversation'
import { playComplete, playCorrect, playWrong } from '../lib/sound'
import { speak } from '../lib/speech'

interface Props {
  conversation: Conversation
  voiceURI: string | null
  soundOn: boolean
  onFinish: (result: { xp: number; mistakes: number; turns: number }) => void
  onExit: () => void
}

const NPC_DELAY_MS = 900

export function Chat({ conversation: c, voiceURI, soundOn, onFinish, onExit }: Props) {
  const [chat, setChat] = useState<ChatState>(startChat)
  const [typing, setTyping] = useState(true)
  const [showHelp, setShowHelp] = useState(false)
  const [lastWrong, setLastWrong] = useState<ReplyOption | null>(null)
  const bottom = useRef<HTMLDivElement>(null)

  // Character speaks: show a typing indicator, then the next lines.
  const npcTurn = (from: ChatState) =>
    setTimeout(() => {
      const next = advanceNpc(c, from)
      const newLines = next.log.slice(from.log.length).map((m) => m.line.es)
      setChat(next)
      setTyping(false)
      if (newLines.length) void speak(newLines.join(' '), voiceURI)
      if (isFinished(c, next) && soundOn) playComplete()
    }, NPC_DELAY_MS)

  useEffect(() => {
    const t = npcTurn(startChat())
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    bottom.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
  }, [chat.log.length, typing, lastWrong])

  const turn = typing ? null : currentTurn(c, chat)
  const options = useMemo(() => (turn ? shuffledOptions(turn.options) : []), [turn])
  const finished = !typing && isFinished(c, chat)
  const turnsDone = chat.log.filter((m) => m.from === 'you').length
  const totalTurns = c.steps.filter((s) => 'you' in s).length

  const choose = (o: ReplyOption) => {
    const next = pick(c, chat, o)
    if (!o.ok) {
      if (soundOn) playWrong()
      setLastWrong(o)
      setChat(next)
      return
    }
    if (soundOn) playCorrect()
    void speak(o.es, voiceURI)
    setLastWrong(null)
    setShowHelp(false)
    setChat(next)
    if (!isFinished(c, next)) {
      setTyping(true)
      npcTurn(next)
    }
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col">
      <header className="sticky top-0 z-10 flex items-center gap-3 bg-amber-50/95 p-4 backdrop-blur">
        <button
          type="button"
          onClick={onExit}
          aria-label="יציאה"
          className="h-11 w-11 shrink-0 rounded-full bg-white text-lg shadow-sm active:scale-95"
        >
          ✕
        </button>
        <span className="flex h-11 w-11 items-center justify-center rounded-full bg-white text-2xl shadow-sm">
          {c.character.emoji}
        </span>
        <div className="flex-1">
          <p className="font-bold leading-tight">{c.character.name}</p>
          <p className="text-sm text-slate-500">
            {c.character.role} · {c.title}
          </p>
        </div>
        <span className="text-sm font-semibold text-slate-500">
          {turnsDone}/{totalTurns}
        </span>
      </header>

      <div className="flex flex-1 flex-col gap-3 px-4 pb-4">
        {chat.log.map((m, i) => (
          <Bubble key={i} from={m.from} line={m.line} voiceURI={voiceURI} />
        ))}
        {typing && (
          <div className="flex items-center gap-1 self-start rounded-2xl rounded-ss-sm bg-white px-4 py-3 shadow-sm">
            {[0, 1, 2].map((d) => (
              <span
                key={d}
                className="h-2 w-2 animate-bounce rounded-full bg-slate-400"
                style={{ animationDelay: `${d * 0.15}s` }}
              />
            ))}
          </div>
        )}
        <div ref={bottom} />
      </div>

      <div className="sticky bottom-0 border-t border-amber-100 bg-amber-50/95 p-4 pb-[max(1rem,env(safe-area-inset-bottom))] backdrop-blur">
        {turn && (
          <div className="flex flex-col gap-2 animate-fade-in">
            <div className="flex items-center justify-between">
              <p className="font-bold text-slate-700">{turn.prompt ?? 'מה תענה?'}</p>
              <button
                type="button"
                onClick={() => setShowHelp((v) => !v)}
                className="min-h-10 rounded-full bg-white px-3 text-sm text-slate-600 shadow-sm"
              >
                {showHelp ? 'הסתר תרגום' : 'הצג תרגום'}
              </button>
            </div>
            {lastWrong && (
              <div className="rounded-xl bg-red-100 p-3 text-sm text-red-800 animate-shake">
                ✗ "{lastWrong.he}". {lastWrong.why ?? 'זה לא מתאים כאן, נסה שוב.'}
              </div>
            )}
            {options.map((o) => {
              const wrong = chat.wrongPicks.includes(o.es)
              return (
                <button
                  key={o.es}
                  type="button"
                  disabled={wrong}
                  onClick={() => choose(o)}
                  className={`min-h-14 rounded-2xl border-2 border-b-4 px-4 py-2 text-start active:translate-y-0.5 ${
                    wrong ? 'border-red-200 bg-red-50 text-red-300 line-through' : 'border-slate-200 bg-white'
                  }`}
                >
                  <span dir="ltr" lang="es" className="block text-left text-lg">
                    {o.es}
                  </span>
                  {showHelp && <span className="block text-sm text-slate-500">{o.he}</span>}
                </button>
              )
            })}
          </div>
        )}
        {finished && (
          <div className="flex flex-col gap-3 animate-fade-in">
            <p className="text-center text-xl font-bold">
              {totalMistakes(chat) === 0 ? 'שיחה מושלמת! 🎯' : 'סיימת את השיחה! 💬'}
            </p>
            <button
              type="button"
              onClick={() =>
                onFinish({ xp: conversationXp(c, chat), mistakes: totalMistakes(chat), turns: totalTurns })
              }
              className="min-h-14 rounded-2xl border-b-4 border-green-700 bg-green-600 text-lg font-bold text-white active:translate-y-0.5 active:border-b-2"
            >
              המשך (+{conversationXp(c, chat)} ⚡)
            </button>
          </div>
        )}
      </div>
    </main>
  )
}

function Bubble({ from, line, voiceURI }: { from: 'npc' | 'you'; line: Line; voiceURI: string | null }) {
  const [open, setOpen] = useState(false)
  const npc = from === 'npc'
  return (
    <div className={`flex max-w-[85%] flex-col gap-1 animate-fade-in ${npc ? 'self-start' : 'self-end'}`}>
      <button
        type="button"
        onClick={() => {
          setOpen((v) => !v)
          void speak(line.es, voiceURI)
        }}
        className={`rounded-2xl px-4 py-3 text-start shadow-sm ${
          npc ? 'rounded-ss-sm bg-white' : 'rounded-se-sm bg-orange-500 text-white'
        }`}
      >
        <Es className="block text-left text-lg">{line.es}</Es>
        {open && <span className={`mt-1 block text-sm ${npc ? 'text-slate-500' : 'text-orange-100'}`}>{line.he}</span>}
      </button>
      {npc && !open && <span className="text-xs text-slate-400">הקש לתרגום ולהשמעה</span>}
    </div>
  )
}
