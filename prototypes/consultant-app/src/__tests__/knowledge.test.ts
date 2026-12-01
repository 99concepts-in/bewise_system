import { describe, expect, it } from 'vitest'
import { STARTER_BOOKS } from '../data/books'
import { answer, bookSuggestions, buildIndex, cutIntoPassages, flowersIn, refFor, search } from '../lib/knowledge'
import { FLOWERS } from '../data/seed'

const ix = buildIndex(STARTER_BOOKS)

describe('knowledge base', () => {
  it('the starter books cover all 38 flowers', () => {
    const covered = new Set(STARTER_BOOKS.flatMap((b) => b.passages.flatMap((p) => p.flowers)))
    for (const f of FLOWERS.filter((x) => x !== 'Rescue Remedy')) expect(covered.has(f), f).toBe(true)
  })
  it('everyday words find the right flower', () => {
    expect(search(ix, "can't say no, wants to please everyone")[0].passage.flowers).toContain('Centaury')
    expect(search(ix, 'same thoughts going round at night, cannot sleep')[0].passage.flowers).toContain('White Chestnut')
    expect(search(ix, 'shock after bad news')[0].passage.flowers).toContain('Star of Bethlehem')
  })
  it('a suggested flower gets the passage it rests on', () => {
    const h = refFor(ix, 'Mimulus', ['Fear'])!
    expect(h.passage.flowers).toContain('Mimulus')
  })
  it('books add flowers for the feelings of the day', () => {
    expect(bookSuggestions(ix, ['Guilt']).map((x) => x.flower)).toContain('Pine')
  })
  it('answers carry numbered references, and say so when the books are silent', () => {
    const a = answer(ix, 'flowers for grief')
    expect(a.refs.length).toBeGreaterThan(0)
    expect(a.parts[0].n).toBe(1)
    expect(answer(ix, 'quantum chromodynamics').refs).toEqual([])
  })
  it('an uploaded book is cut into passages with pages, headings and flowers', () => {
    const p = cutIntoPassages('b', ['Fear\n\nMimulus is for known fears such as fear of the dark and of speaking in public.', 'Larch helps when someone expects to fail before even trying anything new.'], true)
    expect(p).toHaveLength(2)
    expect(p[0]).toMatchObject({ section: 'Fear', page: 1, flowers: ['Mimulus'] })
    expect(p[1].page).toBe(2)
    expect(flowersIn('White  Chestnut and rock rose')).toEqual(['Rock Rose', 'White Chestnut'])
  })
})
