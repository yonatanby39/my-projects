/**
 * Chat-style conversations: a character says a line, the learner picks a reply.
 * A wrong reply shows why and lets the learner try again.
 */
import conversationsJson from '../content/conversations.json'
import { type Rng, shuffle } from './random'

export interface Line {
  es: string
  he: string
}

export interface ReplyOption extends Line {
  ok: boolean
  /** Hebrew explanation shown when this wrong option is picked. */
  why?: string
}

export type Step = { npc: Line } | { you: { prompt?: string; options: ReplyOption[] } }

export interface Conversation {
  id: string
  title: string
  character: { name: string; emoji: string; role: string }
  steps: Step[]
}

export const conversations: Conversation[] = conversationsJson as Conversation[]

export interface ChatState {
  /** Index of the next step to show. */
  step: number
  /** Messages shown so far. */
  log: { from: 'npc' | 'you'; line: Line }[]
  /** Wrong picks per learner turn index. */
  mistakes: number[]
  /** Options of the wrong picks on the current turn (disabled in the UI). */
  wrongPicks: string[]
}

export function startChat(): ChatState {
  return { step: 0, log: [], mistakes: [], wrongPicks: [] }
}

/** Shows character lines until it is the learner's turn or the conversation ends. */
export function advanceNpc(c: Conversation, s: ChatState): ChatState {
  let { step, log } = s
  while (step < c.steps.length && 'npc' in c.steps[step]) {
    log = [...log, { from: 'npc', line: (c.steps[step] as { npc: Line }).npc }]
    step++
  }
  return { ...s, step, log }
}

export function currentTurn(c: Conversation, s: ChatState) {
  const st = c.steps[s.step]
  return st && 'you' in st ? st.you : null
}

export function isFinished(c: Conversation, s: ChatState): boolean {
  return s.step >= c.steps.length
}

/** Learner picks a reply. Right: it goes into the chat. Wrong: counted, the learner tries again. */
export function pick(c: Conversation, s: ChatState, option: ReplyOption): ChatState {
  const turn = currentTurn(c, s)
  if (!turn) return s
  const turnIndex = c.steps.slice(0, s.step).filter((x) => 'you' in x).length
  if (!option.ok) {
    const mistakes = [...s.mistakes]
    mistakes[turnIndex] = (mistakes[turnIndex] ?? 0) + 1
    return { ...s, mistakes, wrongPicks: [...s.wrongPicks, option.es] }
  }
  return {
    ...s,
    step: s.step + 1,
    log: [...s.log, { from: 'you', line: { es: option.es, he: option.he } }],
    wrongPicks: [],
  }
}

export function totalMistakes(s: ChatState): number {
  return s.mistakes.reduce((a, b) => a + (b ?? 0), 0)
}

export function learnerTurns(c: Conversation): number {
  return c.steps.filter((x) => 'you' in x).length
}

export const XP_PER_TURN = 3
export const XP_CONVERSATION_BONUS = 10

/** Points: each turn answered right the first time, plus a bonus for finishing. */
export function conversationXp(c: Conversation, s: ChatState): number {
  const turns = learnerTurns(c)
  let firstTry = 0
  for (let i = 0; i < turns; i++) if (!s.mistakes[i]) firstTry++
  return firstTry * XP_PER_TURN + XP_CONVERSATION_BONUS
}

/** Options in random order (the right one is first in the content file). */
export function shuffledOptions(options: ReplyOption[], rng: Rng = Math.random): ReplyOption[] {
  return shuffle(options, rng)
}

/** Suggested next conversation: one never finished, else the one with the most mistakes. */
export function recommendedConversation(
  done: Record<string, { completed: number; bestMistakes: number }>,
): Conversation {
  const fresh = conversations.find((c) => !done[c.id])
  if (fresh) return fresh
  return [...conversations].sort((a, b) => done[b.id].bestMistakes - done[a.id].bestMistakes)[0]
}
