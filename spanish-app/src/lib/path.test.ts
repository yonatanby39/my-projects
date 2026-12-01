import { describe, expect, it } from 'vitest'
import { topics, words } from './content'
import { buildPath, currentUnit, nextWordsInUnit } from './path'
import { newCard } from './srs'

const learn = (ids: string[]) => Object.fromEntries(ids.map((id) => [id, newCard(id, '2026-12-01')]))

describe('learning path', () => {
  it('starts at level 2 when skipping basics, with basics on the side', () => {
    const path = buildPath(topics, words, {}, true)
    expect(path.main.every((u) => u.topic.level === 2)).toBe(true)
    expect(path.basics.every((u) => u.topic.level === 1 && u.unlocked)).toBe(true)
    expect(path.main[0].unlocked).toBe(true)
    expect(path.main[1].unlocked).toBe(false)
    expect(currentUnit(path)?.topic.id).toBe(path.main[0].topic.id)
  })

  it('unlocks the next unit after 60% of the previous one', () => {
    const first = buildPath(topics, words, {}, true).main[0]
    const ws = words.filter((w) => w.topic === first.topic.id)
    const someIds = ws.slice(0, Math.ceil(ws.length * 0.6)).map((w) => w.id)
    const path = buildPath(topics, words, learn(someIds), true)
    expect(path.main[1].unlocked).toBe(true)
    expect(path.main[2].unlocked).toBe(false)
  })

  it('without skipping, the path starts with the basics', () => {
    const path = buildPath(topics, words, {}, false)
    expect(path.main[0].topic.level).toBe(1)
    expect(path.basics).toEqual([])
  })

  it('gives the next unlearned words of a unit', () => {
    const t = topics.find((x) => x.level === 2)!
    const ws = words.filter((w) => w.topic === t.id)
    const next = nextWordsInUnit(t.id, words, learn([ws[0].id]), 3)
    expect(next.map((w) => w.id)).toEqual(ws.slice(1, 4).map((w) => w.id))
  })
})
