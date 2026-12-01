/**
 * Short stories: a few lines read and heard one at a time, then comprehension questions in Hebrew.
 * In the JSON the first option of each question is the correct one; the UI shuffles them.
 */
import storiesJson from '../content/stories.json'
import { type Rng, shuffle } from './random'

export interface StoryLine {
  es: string
  he: string
}

export interface StoryQuestion {
  q: string
  /** First option is correct. */
  options: string[]
}

export interface Story {
  id: string
  title: string
  emoji: string
  lines: StoryLine[]
  questions: StoryQuestion[]
}

export interface StoryRecord {
  completed: number
  bestCorrect: number
}

export const stories: Story[] = storiesJson as Story[]

export const XP_PER_STORY_LINE = 1
export const XP_PER_STORY_ANSWER = 3

export function storyXp(story: Story, correct: number): number {
  return story.lines.length * XP_PER_STORY_LINE + correct * XP_PER_STORY_ANSWER
}

export function shuffledAnswers(q: StoryQuestion, rng: Rng = Math.random): string[] {
  return shuffle(q.options, rng)
}

export function isCorrectAnswer(q: StoryQuestion, answer: string): boolean {
  return answer === q.options[0]
}

/** The first story not read yet, else the one read least often. */
export function recommendedStory(done: Record<string, StoryRecord>): Story {
  const fresh = stories.find((s) => !done[s.id])
  if (fresh) return fresh
  return [...stories].sort((a, b) => done[a.id].completed - done[b.id].completed)[0]
}

export function recordStory(prev: StoryRecord | undefined, correct: number): StoryRecord {
  return {
    completed: (prev?.completed ?? 0) + 1,
    bestCorrect: Math.max(prev?.bestCorrect ?? 0, correct),
  }
}
