import { describe, expect, it } from 'vitest'
import { rankFor, starsForScore } from '../src/config/gameRules.js'
import { shuffle } from '../src/utils/shuffle.js'

describe('game rules', () => {
  it.each([
    [14, 0],
    [15, 1],
    [20, 1],
    [21, 2],
    [25, 2],
    [26, 3],
    [30, 3],
  ])('awards %i points as %i stars', (score, expected) => {
    expect(starsForScore(score)).toBe(expected)
  })

  it('uses the highest qualifying rank', () => {
    expect(rankFor(0)).toBe('Seedling')
    expect(rankFor(10)).toBe('Herbalist')
    expect(rankFor(25)).toBe('Botanist')
    expect(rankFor(50)).toBe('Naturalist')
    expect(rankFor(80)).toBe('Sage')
    expect(rankFor(120)).toBe('Grand Botanist')
  })
})

describe('shuffle', () => {
  it('returns a permutation without mutating the input', () => {
    const input = [1, 2, 3, 4, 5]
    const result = shuffle(input)

    expect([...result].sort()).toEqual(input)
    expect(input).toEqual([1, 2, 3, 4, 5])
  })
})
