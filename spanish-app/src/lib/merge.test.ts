import { describe, expect, it } from 'vitest'
import { mergeStates } from './merge'
import { newCard, review } from './srs'
import { defaultState } from './storage'

describe('mergeStates', () => {
  it('keeps words learned on either device', () => {
    const a = defaultState()
    const b = defaultState()
    a.cards['x'] = newCard('x', '2026-12-01')
    b.cards['y'] = newCard('y', '2026-12-01')
    const m = mergeStates(a, b)
    expect(Object.keys(m.cards).sort()).toEqual(['x', 'y'])
  })

  it('keeps the most recently reviewed copy of a card', () => {
    const a = defaultState()
    const b = defaultState()
    const base = newCard('x', '2026-11-01')
    a.cards['x'] = review(base, 'good', '2026-11-01')
    b.cards['x'] = review(a.cards['x'], 'good', '2026-11-03')
    expect(mergeStates(a, b).cards['x']).toEqual(b.cards['x'])
    expect(mergeStates(b, a).cards['x']).toEqual(b.cards['x'])
  })

  it('takes the larger daily numbers and the longer streak record', () => {
    const a = defaultState()
    const b = defaultState()
    a.daily['2026-12-01'] = { newWords: 6, reviews: 2, xp: 40 }
    b.daily['2026-12-01'] = { newWords: 3, reviews: 9, xp: 20 }
    a.streak = { current: 2, longest: 2, lastActiveDate: '2026-11-30' }
    b.streak = { current: 3, longest: 5, lastActiveDate: '2026-12-01' }
    const m = mergeStates(a, b)
    expect(m.daily['2026-12-01']).toEqual({ newWords: 6, reviews: 9, xp: 40 })
    expect(m.streak).toEqual({ current: 3, longest: 5, lastActiveDate: '2026-12-01' })
  })

  it('keeps this device settings', () => {
    const a = defaultState()
    const b = defaultState()
    b.settings.soundOn = false
    expect(mergeStates(a, b).settings.soundOn).toBe(true)
  })

  it('merges conversations', () => {
    const a = defaultState()
    const b = defaultState()
    a.conversations['cafe'] = { completed: 1, bestMistakes: 2 }
    b.conversations['cafe'] = { completed: 3, bestMistakes: 4 }
    expect(mergeStates(a, b).conversations['cafe']).toEqual({ completed: 3, bestMistakes: 2 })
  })
})
