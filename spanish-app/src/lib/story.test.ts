import { describe, expect, it } from 'vitest'
import { isCorrectAnswer, recommendedStory, recordStory, shuffledAnswers, stories, storyXp } from './story'

describe('stories content', () => {
  it('has stories with lines and questions', () => {
    expect(stories.length).toBeGreaterThanOrEqual(8)
    const ids = new Set(stories.map((s) => s.id))
    expect(ids.size).toBe(stories.length)
    for (const s of stories) {
      expect(s.lines.length, s.id).toBeGreaterThanOrEqual(4)
      expect(s.questions.length, s.id).toBeGreaterThanOrEqual(2)
      for (const l of s.lines) expect(l.es && l.he, s.id).toBeTruthy()
      for (const q of s.questions) {
        expect(q.options.length, q.q).toBeGreaterThanOrEqual(3)
        expect(new Set(q.options).size, q.q).toBe(q.options.length)
      }
    }
  })
})

describe('story logic', () => {
  const s = stories[0]
  it('first option is the correct one, shuffling keeps all options', () => {
    const q = s.questions[0]
    expect(isCorrectAnswer(q, q.options[0])).toBe(true)
    expect(isCorrectAnswer(q, q.options[1])).toBe(false)
    expect([...shuffledAnswers(q)].sort()).toEqual([...q.options].sort())
  })
  it('xp grows with correct answers', () => {
    expect(storyXp(s, 3)).toBeGreaterThan(storyXp(s, 0))
  })
  it('recommends unread stories first, then the least read', () => {
    expect(recommendedStory({}).id).toBe(stories[0].id)
    const done = Object.fromEntries(stories.map((x, i) => [x.id, { completed: i === 2 ? 1 : 3, bestCorrect: 0 }]))
    expect(recommendedStory(done).id).toBe(stories[2].id)
  })
  it('records completions and best score', () => {
    expect(recordStory(recordStory(undefined, 2), 1)).toEqual({ completed: 2, bestCorrect: 2 })
  })
})
