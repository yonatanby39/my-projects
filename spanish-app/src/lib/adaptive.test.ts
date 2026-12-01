import { describe, expect, it } from 'vitest'
import {
  practiceWordIds,
  recordSkill,
  skillAccuracy,
  skillOf,
  skillWeight,
  weakWordIds,
  weightedOrder,
  wordStrength,
} from './adaptive'
import { words } from './content'
import { seededRng } from './random'
import { type CardState, newCard, review } from './srs'

const T = '2026-12-01'
const strong = (): CardState => ({ ...newCard('strong', T), ease: 2.7, repetitions: 5, interval: 30 })
const weak = (): CardState => ({ ...newCard('weak', T), ease: 1.5, repetitions: 0, lapses: 2 })

describe('word strength', () => {
  it('is high for well-known words and low for forgotten ones', () => {
    expect(wordStrength(strong())).toBeGreaterThan(0.9)
    expect(wordStrength(weak())).toBe(0)
    expect(wordStrength(newCard('x', T))).toBeGreaterThan(0.3)
  })

  it('drops after forgetting and rises after remembering', () => {
    const c = { ...newCard('x', T), repetitions: 2, interval: 6 }
    expect(wordStrength(review(c, 'again', T))).toBeLessThan(wordStrength(c))
    expect(wordStrength(review(c, 'good', T))).toBeGreaterThan(wordStrength(c))
  })

  it('lists weak words first', () => {
    const cards = { strong: strong(), weak: weak(), mid: { ...newCard('mid', T), ease: 2.0, repetitions: 3 } }
    expect(weakWordIds(cards, 5)).toEqual(['weak'])
  })

  it('practice is mostly weak words plus some strong ones', () => {
    const cards: Record<string, CardState> = {}
    for (let i = 0; i < 10; i++) cards[`w${i}`] = { ...weak(), cardId: `w${i}` }
    for (let i = 0; i < 10; i++) cards[`s${i}`] = { ...strong(), cardId: `s${i}` }
    const ids = practiceWordIds(cards, 10, seededRng(1))
    expect(ids).toHaveLength(10)
    expect(ids.filter((id) => id.startsWith('w')).length).toBeGreaterThanOrEqual(7)
    expect(ids.slice(0, 7).every((id) => id.startsWith('w'))).toBe(true)
    expect(new Set(ids).size).toBe(10)
  })
})

describe('skills', () => {
  it('maps exercises to skills', () => {
    const w = words[0]
    expect(skillOf({ type: 'intro', word: w })).toBeNull()
    expect(skillOf({ type: 'listen', word: w, options: [] })).toBe('listening')
    expect(skillOf({ type: 'build', word: w, sentence: w.example, answer: [], tiles: [], listen: true })).toBe('listening')
    expect(skillOf({ type: 'build', word: w, sentence: w.example, answer: [], tiles: [] })).toBe('sentences')
  })

  it('tracks recent accuracy and weights weak skills higher', () => {
    let stats = {}
    for (let i = 0; i < 10; i++) stats = recordSkill(stats, 'listening', i % 3 === 0)
    for (let i = 0; i < 10; i++) stats = recordSkill(stats, 'vocab', true)
    expect(skillAccuracy(stats, 'listening')!).toBeLessThan(0.5)
    expect(skillAccuracy(stats, 'vocab')).toBe(1)
    expect(skillAccuracy(stats, 'sentences')).toBeNull()
    expect(skillWeight(stats, 'listening')).toBeGreaterThan(skillWeight(stats, 'vocab'))
  })

  it('puts types of weak skills first more often', () => {
    let stats = {}
    for (let i = 0; i < 20; i++) stats = recordSkill(stats, 'listening', false)
    for (let i = 0; i < 20; i++) stats = recordSkill(stats, 'vocab', true)
    const rng = seededRng(9)
    let listeningFirst = 0
    for (let i = 0; i < 200; i++) if (weightedOrder(['choice-es-he', 'listen'], stats, rng)[0] === 'listen') listeningFirst++
    expect(listeningFirst).toBeGreaterThan(120)
  })
})
