import { describe, expect, it } from 'vitest'
import {
  INITIAL_REGISTER_STATE,
  ORDER_TOTAL,
  appendEntry,
  getChange,
  getShortfall,
  pressRegisterKey,
  type RegisterState,
} from '@/utils/keypad'

describe('keypad input logic', () => {
  it('accepts digits, "00" and a single decimal point with limited precision', () => {
    let entry = ''
    for (const key of ['1', '2', '.', '5', '0', '0', '.', '9']) {
      entry = appendEntry(entry, key)
    }
    expect(entry).toBe('12.50')
  })

  it('handles leading zeros and integer length limits', () => {
    expect(appendEntry('', '00')).toBe('0')
    expect(appendEntry('0', '7')).toBe('7')
    expect(appendEntry('0', '00')).toBe('0')
    expect(appendEntry('123456', '8')).toBe('123456')
    expect(appendEntry('', '.')).toBe('0.')
  })

  it('enters an amount and clears it with AC', () => {
    let state: RegisterState = { ...INITIAL_REGISTER_STATE }
    state = pressRegisterKey(state, '2')
    state = pressRegisterKey(state, '5')
    expect(state).toEqual({ entry: '25', status: 'input' })

    state = pressRegisterKey(state, 'AC')
    expect(state).toEqual(INITIAL_REGISTER_STATE)
  })

  it('marks a sufficient payment as paid and calculates change', () => {
    let state: RegisterState = { ...INITIAL_REGISTER_STATE }
    for (const key of ['3', '0']) {
      state = pressRegisterKey(state, key)
    }
    state = pressRegisterKey(state, 'ENTER')

    expect(state.status).toBe('paid')
    expect(getChange(state)).toBeCloseTo(5.4)
  })

  it('reports a shortfall and keeps editing when typing continues', () => {
    let state: RegisterState = { ...INITIAL_REGISTER_STATE }
    for (const key of ['1', '0']) {
      state = pressRegisterKey(state, key)
    }
    state = pressRegisterKey(state, 'ENTER')

    expect(state.status).toBe('short')
    expect(getShortfall(state)).toBeCloseTo(14.6)

    state = pressRegisterKey(state, '.')
    state = pressRegisterKey(state, '5')
    expect(state).toEqual({ entry: '10.5', status: 'input' })
  })

  it('starts a new entry when typing after payment', () => {
    const paidState: RegisterState = { entry: String(ORDER_TOTAL), status: 'paid' }
    const nextState = pressRegisterKey(paidState, '5')
    expect(nextState).toEqual({ entry: '5', status: 'input' })
  })
})
