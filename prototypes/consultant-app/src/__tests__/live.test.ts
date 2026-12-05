/** Chips write one line at the top of the session notes (owner 2026-12-05). */
import { describe, expect, it } from 'vitest'
import { withFeelings } from '../lib/live'

describe('feelings line in the notes', () => {
  it('adds, updates and removes the line, and keeps what he wrote', () => {
    expect(withFeelings('', ['Grief'])).toBe('Troubling today: Grief.\n')
    const typed = withFeelings('', ['Grief']) + 'She cried.'
    const two = withFeelings(typed, ['Grief', 'Indecision'])
    expect(two).toBe('Troubling today: Grief, Indecision.\n\nShe cried.')
    expect(withFeelings(two, ['Indecision'])).toBe('Troubling today: Indecision.\n\nShe cried.')
    expect(withFeelings(two, [])).toBe('She cried.')
    expect(withFeelings('Written first.', ['Fear'])).toBe('Troubling today: Fear.\n\nWritten first.')
  })
})
