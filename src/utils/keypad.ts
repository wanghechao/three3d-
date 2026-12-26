export const ORDER_TOTAL = 24.6

export type RegisterStatus = 'idle' | 'input' | 'short' | 'paid'

export interface RegisterState {
  /** 正在输入的金额字符串，例如 "12.5" */
  entry: string
  status: RegisterStatus
}

export const INITIAL_REGISTER_STATE: RegisterState = Object.freeze({
  entry: '',
  status: 'idle',
})

export function formatMoney(value: number): string {
  return `$${value.toFixed(2)}`
}

export function formatEntryDisplay(entry: string): string {
  return `$${entry === '' ? '0' : entry}`
}

export function getEntryValue(entry: string): number {
  const value = Number(entry)
  return Number.isFinite(value) ? value : 0
}

export function getShortfall(state: RegisterState): number {
  return Math.max(0, ORDER_TOTAL - getEntryValue(state.entry))
}

export function getChange(state: RegisterState): number {
  return Math.max(0, getEntryValue(state.entry) - ORDER_TOTAL)
}

/**
 * 向金额输入串追加一个按键值。
 * 规则：最多 6 位整数、2 位小数，不接受前导零和重复小数点。
 */
export function appendEntry(entry: string, token: string): string {
  if (token === '.') {
    if (entry.includes('.')) return entry
    return entry === '' ? '0.' : `${entry}.`
  }

  if (!/^\d+$/.test(token)) return entry
  const digits = token
  if (entry === '') return digits === '00' ? '0' : digits
  if (entry === '0') return digits === '00' ? entry : digits

  if (entry.includes('.')) {
    const [, decimals = ''] = entry.split('.')
    const remaining = 2 - decimals.length
    if (remaining <= 0) return entry
    return entry + digits.slice(0, remaining)
  }

  if (entry.length >= 6) return entry
  return entry + digits.slice(0, 6 - entry.length)
}

/**
 * 处理一次按键，返回新的收银机状态。
 * - 数字键 / "." / "00"：编辑输入金额
 * - AC：清空输入并回到初始状态
 * - ENTER：金额足够则支付成功，否则提示差额
 */
export function pressRegisterKey(state: RegisterState, key: string): RegisterState {
  if (key === 'AC') return { ...INITIAL_REGISTER_STATE }

  if (key === 'ENTER') {
    if (state.entry === '' || state.status === 'paid') return state
    const value = getEntryValue(state.entry)
    if (value <= 0) return state
    return value >= ORDER_TOTAL
      ? { entry: state.entry, status: 'paid' }
      : { entry: state.entry, status: 'short' }
  }

  if (!/^(\d|00|\.)$/.test(key)) return state

  const baseEntry = state.status === 'paid' ? '' : state.entry
  const nextEntry = appendEntry(baseEntry, key)
  if (nextEntry === baseEntry) return state
  return { entry: nextEntry, status: 'input' }
}

export function getInteractionHint(state: RegisterState): string {
  switch (state.status) {
    case 'input':
      return `正在输入 ${formatEntryDisplay(state.entry)} · ENTER 确认 · AC 清除`
    case 'short':
      return `金额不足，还差 ${formatMoney(getShortfall(state))} · 继续输入或按 AC 清除`
    case 'paid':
      return `支付成功，找零 ${formatMoney(getChange(state))} · 按 AC 重新开始`
    default:
      return '点击数字键输入金额 · 拖动旋转视角'
  }
}
