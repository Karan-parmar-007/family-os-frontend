import { describe, expect, it } from 'vitest'
import { crossRate } from './currency-math'

const rates = { USD: 1, INR: 0.01 }

describe('crossRate', () => {
  it('turns 7,000 dollars into 700,000 rupees at the example rate', () => {
    const rate = crossRate('USD', 'INR', rates)
    expect(rate).toBe(100)
    expect(7000 * (rate ?? 0)).toBe(700_000)
  })

  it('converts the other way', () => {
    expect(crossRate('INR', 'USD', rates)).toBe(0.01)
  })

  it('returns 1 for the same currency', () => {
    expect(crossRate('USD', 'USD', rates)).toBe(1)
  })

  it('returns null when a rate is missing', () => {
    expect(crossRate('USD', 'EUR', rates)).toBeNull()
    expect(crossRate('EUR', 'USD', {})).toBeNull()
  })
})
