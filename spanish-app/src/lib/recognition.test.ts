import { describe, expect, it } from 'vitest'
import { gradeSpoken, spokenScore } from './recognition'

describe('spokenScore', () => {
  it('ignores accents, case and punctuation', () => {
    expect(spokenScore('¿Cómo andás?', 'como andas')).toBe(1)
  })
  it('counts words in order', () => {
    expect(spokenScore('me queda lejos', 'me queda')).toBeCloseTo(2 / 3)
    expect(spokenScore('vos tenés razón', 'razón tenés vos')).toBeCloseTo(1 / 3)
  })
  it('forgives one letter in longer words', () => {
    expect(spokenScore('colectivo', 'colectivos')).toBe(1)
    expect(spokenScore('sol', 'sal')).toBe(0)
  })
  it('drops parenthesized hints', () => {
    expect(spokenScore('(el) mate', 'mate')).toBe(1)
  })
  it('allows extra words around the phrase', () => {
    expect(spokenScore('dale', 'eh dale che')).toBe(1)
  })
})

describe('gradeSpoken', () => {
  it('passes when any alternative matches well enough', () => {
    const r = gradeSpoken('¿Cuánto sale?', ['que sale', 'cuánto sale'])
    expect(r.correct).toBe(true)
    expect(r.heard).toBe('cuánto sale')
  })
  it('fails when too little was heard', () => {
    const r = gradeSpoken('nos vemos mañana a la tarde', ['nos vemos'])
    expect(r.correct).toBe(false)
    expect(r.score).toBeCloseTo(2 / 6)
  })
  it('accepts any of several expected answers', () => {
    expect(gradeSpoken(['el auto', 'el coche'], ['el coche']).correct).toBe(true)
  })
  it('handles no alternatives', () => {
    expect(gradeSpoken('hola', []).correct).toBe(false)
  })
})
