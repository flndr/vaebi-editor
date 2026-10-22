import { describe, expect, it } from 'vitest'
import { valueForKey } from './raci-shortcuts'

describe('valueForKey', () => {
  it('maps letters to values, case-insensitively', () => {
    expect(valueForKey('v')).toBe('V')
    expect(valueForKey('A')).toBe('A')
    expect(valueForKey('b')).toBe('B')
    expect(valueForKey('I')).toBe('I')
    // The earlier letters no longer set anything.
    expect(valueForKey('r')).toBeUndefined()
    expect(valueForKey('c')).toBeUndefined()
  })

  it('clears with minus, Backspace and Delete', () => {
    expect(valueForKey('-')).toBe('')
    expect(valueForKey('Backspace')).toBe('')
    expect(valueForKey('Delete')).toBe('')
  })

  it('combines a quick "v" + "a" (either order) into V/A', () => {
    expect(valueForKey('a', 'v')).toBe('V/A')
    expect(valueForKey('v', 'a')).toBe('V/A')
    expect(valueForKey('a', 'a')).toBe('A')
    expect(valueForKey('b', 'v')).toBe('B')
  })

  it('ignores other keys', () => {
    expect(valueForKey('x')).toBeUndefined()
    expect(valueForKey('Enter')).toBeUndefined()
    expect(valueForKey('/')).toBeUndefined()
  })
})
