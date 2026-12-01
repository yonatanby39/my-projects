import { describe, expect, it } from 'vitest'
import {
  advanceNpc,
  conversationXp,
  conversations,
  currentTurn,
  isFinished,
  learnerTurns,
  pick,
  recommendedConversation,
  startChat,
  totalMistakes,
} from './conversation'

describe('conversation content', () => {
  it('has several conversations with unique ids', () => {
    expect(conversations.length).toBeGreaterThanOrEqual(8)
    expect(new Set(conversations.map((c) => c.id)).size).toBe(conversations.length)
  })

  it('every learner turn has 3 options with exactly one right answer', () => {
    for (const c of conversations) {
      expect(learnerTurns(c), c.id).toBeGreaterThanOrEqual(3)
      for (const st of c.steps) {
        if ('npc' in st) {
          expect(st.npc.es && st.npc.he, c.id).toBeTruthy()
          continue
        }
        expect(st.you.options, c.id).toHaveLength(3)
        expect(st.you.options.filter((o) => o.ok), c.id).toHaveLength(1)
        for (const o of st.you.options) expect(o.es && o.he, c.id).toBeTruthy()
      }
    }
  })
})

describe('chat runner', () => {
  const c = conversations.find((x) => x.id === 'cafe')!

  it('plays a whole conversation, retrying after a wrong pick', () => {
    let s = advanceNpc(c, startChat())
    expect(s.log).toHaveLength(1)
    let first = true
    while (!isFinished(c, s)) {
      const turn = currentTurn(c, s)!
      if (first) {
        s = pick(c, s, turn.options.find((o) => !o.ok)!)
        expect(s.wrongPicks).toHaveLength(1)
        first = false
      }
      s = advanceNpc(c, pick(c, s, turn.options.find((o) => o.ok)!))
    }
    expect(totalMistakes(s)).toBe(1)
    expect(s.log.filter((m) => m.from === 'you')).toHaveLength(learnerTurns(c))
    expect(conversationXp(c, s)).toBe((learnerTurns(c) - 1) * 3 + 10)
  })

  it('recommends unfinished conversations first, then the hardest', () => {
    expect(recommendedConversation({}).id).toBe(conversations[0].id)
    const done = Object.fromEntries(conversations.map((x) => [x.id, { completed: 1, bestMistakes: 0 }]))
    done.fiesta.bestMistakes = 3
    expect(recommendedConversation(done).id).toBe('fiesta')
  })
})
