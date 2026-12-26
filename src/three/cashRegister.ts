import {
  BufferGeometry,
  CatmullRomCurve3,
  CanvasTexture,
  Color,
  CylinderGeometry,
  DoubleSide,
  Float32BufferAttribute,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Object3D,
  PlaneGeometry,
  SRGBColorSpace,
  SphereGeometry,
  TorusGeometry,
  Vector3,
  type Material,
} from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import {
  INITIAL_REGISTER_STATE,
  ORDER_TOTAL,
  formatEntryDisplay,
  formatMoney,
  getChange,
  getEntryValue,
  getShortfall,
  type RegisterState,
} from '@/utils/keypad'

export interface ScanHandlers {
  onComplete?: () => void
}

export interface CashRegisterModel {
  group: Group
  interactiveKeys: Mesh[]
  setKeyHover: (label: string | null) => void
  pressKey: (label: string) => void
  updateDisplay: (state: RegisterState) => void
  startScan: (handlers?: ScanHandlers) => boolean
  update: (delta: number) => void
  isScanning: () => boolean
}

type KeyVariant = 'cream' | 'coral' | 'amber' | 'green'

interface KeySpec {
  label: string
  variant: KeyVariant
  textColor: string
}

const INTERACTIVE_KEY_LABELS = new Set([
  '0',
  '1',
  '2',
  '3',
  '4',
  '5',
  '6',
  '7',
  '8',
  '9',
  '00',
  '.',
  'AC',
  'ENTER',
])

const KEY_LAYOUT: KeySpec[][] = [
  [
    { label: '7', variant: 'cream', textColor: '#1e2729' },
    { label: '8', variant: 'cream', textColor: '#1e2729' },
    { label: '9', variant: 'cream', textColor: '#1e2729' },
    { label: 'AC', variant: 'coral', textColor: '#fff8ee' },
  ],
  [
    { label: '4', variant: 'cream', textColor: '#1e2729' },
    { label: '5', variant: 'cream', textColor: '#1e2729' },
    { label: '6', variant: 'cream', textColor: '#1e2729' },
    { label: 'QTY', variant: 'amber', textColor: '#2b1f0c' },
  ],
  [
    { label: '1', variant: 'cream', textColor: '#1e2729' },
    { label: '2', variant: 'cream', textColor: '#1e2729' },
    { label: '3', variant: 'cream', textColor: '#1e2729' },
    { label: 'DISC', variant: 'amber', textColor: '#2b1f0c' },
  ],
  [
    { label: '0', variant: 'cream', textColor: '#1e2729' },
    { label: '00', variant: 'cream', textColor: '#1e2729' },
    { label: '.', variant: 'cream', textColor: '#1e2729' },
    { label: 'ENTER', variant: 'green', textColor: '#fff8ee' },
  ],
]

const createMaterials = () => ({
  cream: new MeshStandardMaterial({ color: 0xefe4d0, roughness: 0.42, metalness: 0.04 }),
  creamShade: new MeshStandardMaterial({ color: 0xdfd1bb, roughness: 0.48, metalness: 0.04 }),
  forest: new MeshStandardMaterial({ color: 0x1c463f, roughness: 0.4, metalness: 0.14 }),
  forestDeep: new MeshStandardMaterial({ color: 0x12312d, roughness: 0.52, metalness: 0.12 }),
  charcoal: new MeshStandardMaterial({ color: 0x1a2326, roughness: 0.36, metalness: 0.3 }),
  ink: new MeshStandardMaterial({ color: 0x080d0e, roughness: 0.55, metalness: 0.1 }),
  brass: new MeshStandardMaterial({ color: 0xc9a15b, roughness: 0.25, metalness: 0.92 }),
  keyCream: new MeshStandardMaterial({ color: 0xf5eddf, roughness: 0.34, metalness: 0 }),
  keyCoral: new MeshStandardMaterial({ color: 0xe2644b, roughness: 0.34, metalness: 0 }),
  keyAmber: new MeshStandardMaterial({ color: 0xd5a04c, roughness: 0.34, metalness: 0.35 }),
  keyGreen: new MeshStandardMaterial({ color: 0x2f8a63, roughness: 0.34, metalness: 0 }),
  paper: new MeshStandardMaterial({
    color: 0xfbf8ef,
    roughness: 0.9,
    metalness: 0,
    side: DoubleSide,
  }),
  podium: new MeshStandardMaterial({ color: 0x071c19, roughness: 0.62, metalness: 0.18 }),
})

function getContext2d(canvas: HTMLCanvasElement): CanvasRenderingContext2D {
  const context = canvas.getContext('2d')
  if (!context) {
    throw new Error('无法创建 2D 画布上下文')
  }
  return context
}

function finalizeTexture(canvas: HTMLCanvasElement, anisotropy: number): CanvasTexture {
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  texture.anisotropy = anisotropy
  texture.needsUpdate = true
  return texture
}

function createKeyLabelTexture(label: string, color: string, anisotropy: number): CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = 256
  canvas.height = 144
  const ctx = getContext2d(canvas)
  const isAction = /[A-Z]/.test(label)
  const fontSize = isAction ? (label.length >= 5 ? 38 : 46) : label.length === 1 ? 94 : 66

  ctx.font = `700 ${fontSize}px Arial, "Helvetica Neue", sans-serif`
  ctx.fillStyle = color
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(label, canvas.width / 2, canvas.height / 2 + 4)

  return finalizeTexture(canvas, anisotropy)
}

function createPlaqueTexture(anisotropy: number): CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 96
  const ctx = getContext2d(canvas)

  ctx.font = '700 34px Georgia, "Times New Roman", serif'
  ctx.fillStyle = '#3a2a12'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText('MYWORK · POS 01', canvas.width / 2, canvas.height / 2 + 2)

  return finalizeTexture(canvas, anisotropy)
}

function drawDashedRule(ctx: CanvasRenderingContext2D, y: number): void {
  ctx.save()
  ctx.strokeStyle = '#b9c0b8'
  ctx.lineWidth = 2
  ctx.setLineDash([6, 6])
  ctx.beginPath()
  ctx.moveTo(24, y)
  ctx.lineTo(316, y)
  ctx.stroke()
  ctx.restore()
}

function createReceiptTexture(anisotropy: number): CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = 340
  canvas.height = 800
  const ctx = getContext2d(canvas)

  ctx.fillStyle = '#fbf8ef'
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.textBaseline = 'alphabetic'

  ctx.textAlign = 'center'
  ctx.fillStyle = '#27302d'
  ctx.font = '700 30px Arial, "Helvetica Neue", sans-serif'
  ctx.fillText('MYWORK', 170, 56)
  ctx.fillStyle = '#707b76'
  ctx.font = '600 12px Arial, "Helvetica Neue", sans-serif'
  ctx.fillText('CASH REGISTER · POS 01', 170, 78)
  drawDashedRule(ctx, 98)

  ctx.fillStyle = '#27302d'
  ctx.font = '700 15px Arial, "Helvetica Neue", sans-serif'
  ctx.textAlign = 'left'
  ctx.fillText('ORDER #0248', 28, 132)
  ctx.textAlign = 'right'
  ctx.fillText('DINE IN', 312, 132)
  drawDashedRule(ctx, 148)

  const rows: Array<[string, string]> = [
    ['2× Oat Latte', '9.00'],
    ['1× Croissant', '4.50'],
    ['1× Avocado Toast', '11.10'],
  ]
  rows.forEach(([name, price], index) => {
    const y = 186 + index * 32
    ctx.textAlign = 'left'
    ctx.font = '500 16px Arial, "Helvetica Neue", sans-serif'
    ctx.fillText(name, 28, y)
    ctx.textAlign = 'right'
    ctx.fillText(price, 312, y)
  })
  drawDashedRule(ctx, 290)

  ctx.fillStyle = '#27302d'
  ctx.font = '700 21px Arial, "Helvetica Neue", sans-serif'
  ctx.textAlign = 'left'
  ctx.fillText('TOTAL', 28, 338)
  ctx.font = '700 28px Arial, "Helvetica Neue", sans-serif'
  ctx.textAlign = 'right'
  ctx.fillText('$24.60', 312, 338)

  ctx.fillStyle = '#707b76'
  ctx.font = '600 14px Arial, "Helvetica Neue", sans-serif'
  ctx.textAlign = 'left'
  ctx.fillText('CARD', 28, 374)
  ctx.textAlign = 'right'
  ctx.fillText('PAID', 312, 374)
  drawDashedRule(ctx, 398)

  ctx.textAlign = 'center'
  ctx.fillStyle = '#27302d'
  ctx.font = '700 18px Arial, "Helvetica Neue", sans-serif'
  ctx.fillText('THANK YOU!', 170, 448)
  ctx.fillStyle = '#707b76'
  ctx.font = '500 13px Arial, "Helvetica Neue", sans-serif'
  ctx.fillText('Have a lovely day', 170, 472)

  const bars = [2, 1, 3, 1, 2, 2, 1, 4, 1, 2, 1, 3, 2, 1, 2, 3, 1, 2, 1, 1, 4, 2, 1, 3]
  let x = 52
  ctx.fillStyle = '#27302d'
  bars.forEach((bar, index) => {
    const width = bar * 3.1
    if (index % 2 === 0) {
      ctx.fillRect(x, 516, width, 58)
    }
    x += width + 2
  })
  ctx.fillStyle = '#707b76'
  ctx.font = '600 12px Arial, "Helvetica Neue", sans-serif'
  ctx.fillText('0248 1222 0001', 170, 604)

  return finalizeTexture(canvas, anisotropy)
}

function drawScreen(ctx: CanvasRenderingContext2D, state: RegisterState): void {
  const { width, height } = ctx.canvas
  ctx.clearRect(0, 0, width, height)

  const background = ctx.createLinearGradient(0, 0, width, height)
  background.addColorStop(0, '#0d2d29')
  background.addColorStop(1, '#051413')
  ctx.fillStyle = background
  ctx.fillRect(0, 0, width, height)
  ctx.textBaseline = 'middle'

  // Header
  ctx.fillStyle = '#8ff0c8'
  ctx.beginPath()
  ctx.arc(52, 50, 9, 0, Math.PI * 2)
  ctx.fill()
  ctx.textAlign = 'left'
  ctx.fillStyle = '#f5f0e4'
  ctx.font = '700 28px Arial, "Helvetica Neue", sans-serif'
  ctx.fillText('MYWORK POS', 76, 51)
  ctx.textAlign = 'right'
  ctx.fillStyle = '#7f9d97'
  ctx.font = '600 20px Arial, "Helvetica Neue", sans-serif'
  ctx.fillText('ORDER #0248', 982, 51)
  ctx.strokeStyle = 'rgba(143, 240, 200, 0.16)'
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.moveTo(36, 86)
  ctx.lineTo(988, 86)
  ctx.stroke()

  // Order items
  ctx.fillStyle = 'rgba(255, 255, 255, 0.045)'
  ctx.beginPath()
  ctx.roundRect(36, 108, 570, 430, 28)
  ctx.fill()

  const items: Array<{ name: string; qty: string; price: string; color: string }> = [
    { name: 'Oat Latte', qty: '× 2', price: '9.00', color: '#e7b26a' },
    { name: 'Butter Croissant', qty: '× 1', price: '4.50', color: '#f08a6c' },
    { name: 'Avocado Toast', qty: '× 1', price: '11.10', color: '#8ff0c8' },
  ]
  items.forEach((item, index) => {
    const top = 154 + index * 102
    ctx.fillStyle = item.color
    ctx.beginPath()
    ctx.roundRect(66, top, 48, 48, 14)
    ctx.fill()

    ctx.textAlign = 'left'
    ctx.fillStyle = '#f5f0e4'
    ctx.font = '600 27px Arial, "Helvetica Neue", sans-serif'
    ctx.fillText(item.name, 136, top + 12)
    ctx.fillStyle = '#85a39d'
    ctx.font = '500 20px Arial, "Helvetica Neue", sans-serif'
    ctx.fillText(item.qty, 136, top + 40)

    ctx.textAlign = 'right'
    ctx.fillStyle = '#f5f0e4'
    ctx.font = '600 26px Arial, "Helvetica Neue", sans-serif'
    ctx.fillText(`$${item.price}`, 574, top + 24)

    if (index < items.length - 1) {
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.07)'
      ctx.lineWidth = 1.5
      ctx.beginPath()
      ctx.moveTo(66, top + 74)
      ctx.lineTo(574, top + 74)
      ctx.stroke()
    }
  })

  const enteredValue = getEntryValue(state.entry)
  let orderNote = 'Dine in · 3 items'
  if (state.status === 'input') {
    orderNote = 'Enter amount · Press ENTER to confirm'
  } else if (state.status === 'short') {
    orderNote = `Tendered ${formatMoney(enteredValue)} · Total ${formatMoney(ORDER_TOTAL)}`
  } else if (state.status === 'paid') {
    orderNote = 'Payment accepted · Thank you'
  }

  ctx.textAlign = 'left'
  ctx.fillStyle = '#7f9d97'
  ctx.font = '500 20px Arial, "Helvetica Neue", sans-serif'
  ctx.fillText(orderNote, 66, 500)

  // Total card
  ctx.fillStyle = '#103a35'
  ctx.beginPath()
  ctx.roundRect(630, 108, 358, 430, 30)
  ctx.fill()
  ctx.strokeStyle = 'rgba(143, 240, 200, 0.22)'
  ctx.lineWidth = 2
  ctx.stroke()

  let label = 'TOTAL DUE'
  let amountText = formatMoney(ORDER_TOTAL)
  let amountColor = '#f8f2e5'
  let note = '3 items · Dine in'
  let buttonText = 'CHARGE  →'
  let buttonColor = '#e4634b'
  let buttonTextColor = '#fff8ee'

  if (state.status === 'input') {
    label = 'AMOUNT ENTERED'
    amountText = formatEntryDisplay(state.entry)
    note =
      enteredValue >= ORDER_TOTAL ? 'Press ENTER to pay' : `Total due ${formatMoney(ORDER_TOTAL)}`
    buttonText = 'ENTER  ↵'
    buttonColor = '#d5a04c'
    buttonTextColor = '#2b1f0c'
  } else if (state.status === 'short') {
    label = 'TENDERED'
    amountText = formatMoney(enteredValue)
    amountColor = '#ffb39f'
    note = `Short by ${formatMoney(getShortfall(state))}`
    buttonText = `SHORT  ${formatMoney(getShortfall(state))}`
    buttonColor = '#b84a35'
  } else if (state.status === 'paid') {
    label = 'PAYMENT'
    amountText = 'PAID'
    amountColor = '#8ff0c8'
    note = `Change ${formatMoney(getChange(state))} · Total ${formatMoney(ORDER_TOTAL)}`
    buttonText = 'PAID  ✓'
    buttonColor = '#2f8a63'
  }

  ctx.textAlign = 'left'
  ctx.fillStyle = '#92b5ad'
  ctx.font = '600 20px Arial, "Helvetica Neue", sans-serif'
  ctx.fillText(label, 662, 154)

  const amountFontSize = amountText.length >= 9 ? 54 : amountText.length >= 8 ? 62 : 78
  ctx.fillStyle = amountColor
  ctx.font = `700 ${amountFontSize}px Arial, "Helvetica Neue", sans-serif`
  ctx.fillText(amountText, 660, 232)

  ctx.fillStyle = '#8fb0a9'
  ctx.font = '500 20px Arial, "Helvetica Neue", sans-serif'
  ctx.fillText(note, 662, 296)

  ctx.fillStyle = buttonColor
  ctx.beginPath()
  ctx.roundRect(660, 352, 300, 72, 36)
  ctx.fill()
  ctx.fillStyle = buttonTextColor
  ctx.font = `700 ${buttonText.length >= 11 ? 21 : 25}px Arial, "Helvetica Neue", sans-serif`
  ctx.textAlign = 'center'
  ctx.fillText(buttonText, 810, 389)

  ctx.fillStyle = '#8fb0a9'
  ctx.font = '600 18px Arial, "Helvetica Neue", sans-serif'
  ctx.fillText('CARD · CASH · QR', 810, 470)

  // Footer
  ctx.fillStyle = '#8ff0c8'
  ctx.beginPath()
  ctx.arc(50, 574, 6, 0, Math.PI * 2)
  ctx.fill()
  ctx.textAlign = 'left'
  ctx.fillStyle = '#6d8c86'
  ctx.font = '600 18px Arial, "Helvetica Neue", sans-serif'
  ctx.fillText('ONLINE · SHIFT 01 · CASHIER ARIA', 68, 575)
  ctx.textAlign = 'right'
  ctx.fillText('14:32', 982, 575)
}

function drawCustomerDisplay(ctx: CanvasRenderingContext2D, state: RegisterState): void {
  const { width, height } = ctx.canvas
  ctx.clearRect(0, 0, width, height)
  ctx.fillStyle = '#041514'
  ctx.fillRect(0, 0, width, height)
  ctx.textBaseline = 'middle'

  let label = 'TOTAL'
  let note = '3 ITEMS · DINE IN'
  let amountText = formatMoney(ORDER_TOTAL)

  if (state.status === 'input') {
    label = 'ENTERING'
    note = 'PRESS ENTER TO PAY'
    amountText = formatEntryDisplay(state.entry)
  } else if (state.status === 'short') {
    label = 'BALANCE DUE'
    note = `TENDERED ${formatMoney(getEntryValue(state.entry))}`
    amountText = formatMoney(getShortfall(state))
  } else if (state.status === 'paid') {
    label = 'PAID'
    note = `CHANGE ${formatMoney(getChange(state))}`
  }

  ctx.textAlign = 'left'
  ctx.fillStyle = '#7f9d97'
  ctx.font = '700 22px Arial, "Helvetica Neue", sans-serif'
  ctx.fillText(label, 32, 72)
  ctx.fillStyle = '#52716b'
  ctx.font = '600 17px Arial, "Helvetica Neue", sans-serif'
  ctx.fillText(note, 32, 108)

  ctx.save()
  ctx.textAlign = 'right'
  ctx.shadowColor = 'rgba(143, 240, 200, 0.65)'
  ctx.shadowBlur = 18
  ctx.fillStyle = '#9af5d2'
  const amountFontSize = amountText.length >= 9 ? 64 : 78
  ctx.font = `700 ${amountFontSize}px Arial, "Helvetica Neue", sans-serif`
  ctx.fillText(amountText, 736, 100)
  ctx.restore()
}

function createReaderTexture(anisotropy: number): CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = 384
  canvas.height = 220
  const ctx = getContext2d(canvas)

  ctx.fillStyle = '#071b19'
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'

  ctx.fillStyle = '#7f9d97'
  ctx.font = '700 18px Arial, "Helvetica Neue", sans-serif'
  ctx.fillText('PAY', 192, 34)
  ctx.fillStyle = '#f6f0e4'
  ctx.font = '700 52px Arial, "Helvetica Neue", sans-serif'
  ctx.fillText('$24.60', 192, 90)

  ctx.fillStyle = '#2f8a63'
  ctx.beginPath()
  ctx.arc(192, 166, 24, 0, Math.PI * 2)
  ctx.fill()
  ctx.strokeStyle = '#f5f0e4'
  ctx.lineWidth = 5
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  ctx.beginPath()
  ctx.moveTo(180, 166)
  ctx.lineTo(189, 175)
  ctx.lineTo(205, 157)
  ctx.stroke()

  return finalizeTexture(canvas, anisotropy)
}

function createPaperGeometry(width: number, segments = 36): BufferGeometry {
  const curve = new CatmullRomCurve3([
    new Vector3(0, 1.875, 1.035),
    new Vector3(0, 1.875, 1.28),
    new Vector3(0, 1.8, 1.6),
    new Vector3(0, 1.66, 1.78),
    new Vector3(0, 1.45, 1.84),
    new Vector3(0, 1.2, 1.84),
    new Vector3(0, 1.14, 1.87),
  ])

  const positions: number[] = []
  const uvs: number[] = []
  const indices: number[] = []
  const halfWidth = width / 2

  for (let i = 0; i <= segments; i += 1) {
    const t = i / segments
    const point = curve.getPointAt(t)
    positions.push(-halfWidth, point.y, point.z, halfWidth, point.y, point.z)
    uvs.push(0, 1 - t, 1, 1 - t)

    if (i < segments) {
      const a = i * 2
      indices.push(a, a + 2, a + 1, a + 1, a + 2, a + 3)
    }
  }

  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geometry.setAttribute('uv', new Float32BufferAttribute(uvs, 2))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  return geometry
}

function clamp01(value: number): number {
  return Math.min(Math.max(value, 0), 1)
}

function easeInOutCubic(value: number): number {
  return value < 0.5 ? 4 * value ** 3 : 1 - (-2 * value + 2) ** 3 / 2
}

function easeOutBack(value: number): number {
  const c1 = 1.70158
  const c3 = c1 + 1
  return 1 + c3 * (value - 1) ** 3 + c1 * (value - 1) ** 2
}

function easeInCubic(value: number): number {
  return value ** 3
}

function createCanTexture(anisotropy: number): CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = 1024
  canvas.height = 512
  const ctx = getContext2d(canvas)

  const background = ctx.createLinearGradient(0, 0, 0, 512)
  background.addColorStop(0, '#ffb54a')
  background.addColorStop(0.5, '#ff864d')
  background.addColorStop(1, '#e3533f')
  ctx.fillStyle = background
  ctx.fillRect(0, 0, 1024, 512)

  ctx.fillStyle = 'rgba(255, 246, 225, 0.94)'
  ctx.fillRect(0, 26, 1024, 24)
  ctx.fillRect(0, 462, 1024, 24)

  const bubbles: Array<[number, number, number]> = [
    [120, 160, 16],
    [230, 360, 24],
    [640, 104, 14],
    [930, 150, 20],
    [940, 390, 12],
    [600, 440, 18],
    [80, 420, 11],
    [760, 480, 16],
  ]
  for (const [x, y, radius] of bubbles) {
    ctx.beginPath()
    ctx.arc(x, y, radius, 0, Math.PI * 2)
    ctx.fillStyle = 'rgba(255, 242, 218, 0.18)'
    ctx.fill()
    ctx.strokeStyle = 'rgba(255, 242, 218, 0.5)'
    ctx.lineWidth = 2
    ctx.stroke()
  }

  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'

  // Brand badge
  ctx.beginPath()
  ctx.arc(420, 236, 142, 0, Math.PI * 2)
  ctx.fillStyle = '#fff2dc'
  ctx.fill()
  ctx.strokeStyle = '#d94a3c'
  ctx.lineWidth = 7
  ctx.beginPath()
  ctx.arc(420, 236, 124, 0, Math.PI * 2)
  ctx.stroke()

  ctx.fillStyle = '#d94a3c'
  ctx.font = '900 94px Arial, "Helvetica Neue", sans-serif'
  ctx.fillText('FIZZ', 420, 218)
  ctx.fillStyle = '#3c231b'
  ctx.font = '700 38px "Microsoft YaHei", "PingFang SC", "Noto Sans SC", sans-serif'
  ctx.fillText('柑橘汽水', 420, 288)

  ctx.fillStyle = '#59291c'
  ctx.font = '700 28px Arial, "Helvetica Neue", sans-serif'
  ctx.fillText('S P A R K L I N G   S O D A', 512, 92)
  ctx.font = '600 26px Arial, "Helvetica Neue", sans-serif'
  ctx.fillText('330 ml', 512, 438)

  // Barcode panel
  ctx.fillStyle = '#fff5e4'
  ctx.beginPath()
  ctx.roundRect(680, 144, 198, 250, 16)
  ctx.fill()
  ctx.fillStyle = '#2a1a14'
  ctx.font = '700 17px Arial, "Helvetica Neue", sans-serif'
  ctx.fillText('SCAN ME', 779, 170)

  const barPattern = [
    4, 2, 6, 3, 2, 5, 2, 4, 7, 2, 3, 5, 2, 6, 3, 3, 5, 2, 4, 2, 6, 3, 2, 5, 3, 4, 2, 7, 2, 3, 5,
  ]
  let barX = 722
  ctx.fillStyle = '#1f1512'
  barPattern.forEach((width, index) => {
    if (index % 2 === 0) {
      ctx.fillRect(barX, 188, width, 132)
    }
    barX += width
  })
  ctx.fillStyle = '#2a1a14'
  ctx.font = '600 19px Arial, "Helvetica Neue", sans-serif'
  ctx.fillText('6 901234 567892', 779, 352)
  ctx.font = '600 14px Arial, "Helvetica Neue", sans-serif'
  ctx.fillText('柑橘味碳酸饮料', 779, 378)

  return finalizeTexture(canvas, anisotropy)
}

function rounded(
  width: number,
  height: number,
  depth: number,
  radius: number,
  material: Material,
  segments = 4,
): Mesh {
  return new Mesh(new RoundedBoxGeometry(width, height, depth, segments, radius), material)
}

function add(parent: Object3D, mesh: Mesh, x = 0, y = 0, z = 0): Mesh {
  mesh.position.set(x, y, z)
  parent.add(mesh)
  return mesh
}

function createCylinder(
  radiusTop: number,
  radiusBottom: number,
  height: number,
  material: Material,
  radialSegments = 24,
): Mesh {
  return new Mesh(new CylinderGeometry(radiusTop, radiusBottom, height, radialSegments), material)
}

export function createCashRegister(anisotropy = 8): CashRegisterModel {
  const root = new Group()
  root.name = 'CashRegister'
  const mats = createMaterials()

  const screenCanvas = document.createElement('canvas')
  screenCanvas.width = 1024
  screenCanvas.height = 616
  const screenContext = getContext2d(screenCanvas)
  const screenTexture = finalizeTexture(screenCanvas, anisotropy)

  const customerCanvas = document.createElement('canvas')
  customerCanvas.width = 768
  customerCanvas.height = 192
  const customerContext = getContext2d(customerCanvas)
  const customerTexture = finalizeTexture(customerCanvas, anisotropy)

  const renderDisplays = (state: RegisterState): void => {
    drawScreen(screenContext, state)
    drawCustomerDisplay(customerContext, state)
    screenTexture.needsUpdate = true
    customerTexture.needsUpdate = true
  }
  renderDisplays(INITIAL_REGISTER_STATE)

  // Display podium
  const podium = createCylinder(3.1, 3.28, 0.26, mats.podium, 96)
  add(root, podium, 0, -0.13, 0)

  const podiumRing = new Mesh(new TorusGeometry(3.11, 0.028, 12, 128), mats.brass)
  podiumRing.rotation.x = Math.PI / 2
  add(root, podiumRing, 0, -0.03, 0)

  // Feet
  const footGeometry = new CylinderGeometry(0.11, 0.13, 0.12, 20)
  for (const x of [-1.72, 1.72]) {
    for (const z of [-0.92, 1.22]) {
      add(root, new Mesh(footGeometry, mats.ink), x, 0.06, z)
    }
  }

  // Cash drawer body
  add(root, rounded(4.3, 1, 2.75, 0.16, mats.cream, 6), 0, 0.6, 0.15)

  // Drawer front: dark reveal, cream panel, plaque, handle and lock
  add(root, rounded(3.82, 0.76, 0.06, 0.028, mats.ink, 3), 0, 0.67, 1.525)
  add(root, rounded(3.68, 0.62, 0.12, 0.055, mats.creamShade, 5), 0, 0.67, 1.575)
  add(root, rounded(0.68, 0.17, 0.03, 0.014, mats.brass, 3), 0, 0.84, 1.65)

  const plaqueLabel = new Mesh(
    new PlaneGeometry(0.6, 0.12),
    new MeshBasicMaterial({
      map: createPlaqueTexture(anisotropy),
      transparent: true,
      depthWrite: false,
      toneMapped: false,
    }),
  )
  add(root, plaqueLabel, 0, 0.84, 1.667)
  plaqueLabel.renderOrder = 2

  const standoffGeometry = new CylinderGeometry(0.04, 0.04, 0.14, 20)
  for (const x of [-0.45, 0.45]) {
    const standoff = new Mesh(standoffGeometry, mats.brass)
    standoff.rotation.x = Math.PI / 2
    add(root, standoff, x, 0.56, 1.69)
  }

  const handle = createCylinder(0.046, 0.046, 1.1, mats.brass, 20)
  handle.rotation.z = Math.PI / 2
  add(root, handle, 0, 0.56, 1.75)

  const handleCapGeometry = new SphereGeometry(0.052, 16, 12)
  for (const x of [-0.55, 0.55]) {
    add(root, new Mesh(handleCapGeometry, mats.brass), x, 0.56, 1.75)
  }

  const lock = createCylinder(0.075, 0.075, 0.035, mats.brass, 28)
  lock.rotation.x = Math.PI / 2
  add(root, lock, 1.5, 0.84, 1.645)
  add(root, rounded(0.022, 0.07, 0.016, 0.008, mats.ink, 2), 1.5, 0.84, 1.667)

  // Upper housing and top deck
  add(root, rounded(4.3, 1.34, 2.16, 0.2, mats.cream, 6), 0, 1.63, -0.12)
  add(root, rounded(4.34, 0.16, 2.24, 0.07, mats.forest, 5), 0, 2.35, -0.12)

  for (const side of [-1, 1]) {
    add(root, rounded(0.06, 0.8, 1.5, 0.028, mats.forest, 4), side * 2.16, 1.63, -0.12)

    const screwGeometry = new CylinderGeometry(0.032, 0.032, 0.018, 18)
    for (const z of [-0.72, 0.48]) {
      const screw = new Mesh(screwGeometry, mats.brass)
      screw.rotation.z = Math.PI / 2
      add(root, screw, side * 2.195, 1.93, z)
    }
  }

  // Sloped keypad
  const padGroup = new Group()
  const padTilt = -0.9
  const padHeight = 1.5
  padGroup.position.set(
    -0.78,
    2.46 + (padHeight / 2) * Math.cos(0.9),
    0.86 - (padHeight / 2) * Math.sin(0.9),
  )
  padGroup.rotation.x = padTilt
  root.add(padGroup)

  add(padGroup, rounded(2.28, 1.63, 0.08, 0.038, mats.brass, 4), 0, 0, -0.045)
  add(padGroup, rounded(2.15, padHeight, 0.12, 0.055, mats.charcoal, 4), 0, 0, 0)

  const keyWidth = 0.405
  const keyHeight = 0.25
  const keyGap = 0.075
  const columns = KEY_LAYOUT[0]?.length ?? 4
  const gridWidth = columns * keyWidth + (columns - 1) * keyGap
  const gridHeight = KEY_LAYOUT.length * keyHeight + (KEY_LAYOUT.length - 1) * keyGap
  const keyGeometry = new RoundedBoxGeometry(keyWidth, keyHeight, 0.1, 3, 0.045)
  const labelGeometry = new PlaneGeometry(0.31, 0.16)
  const keyMaterials: Record<KeyVariant, MeshStandardMaterial> = {
    cream: mats.keyCream,
    coral: mats.keyCoral,
    amber: mats.keyAmber,
    green: mats.keyGreen,
  }
  const interactiveKeys: Mesh[] = []
  const keyGroups = new Map<string, Group>()
  const interactiveKeyMaterials = new Map<string, MeshStandardMaterial>()
  const keyReleaseTimers = new Map<string, number>()

  KEY_LAYOUT.forEach((row, rowIndex) => {
    row.forEach((key, colIndex) => {
      const x = -gridWidth / 2 + keyWidth / 2 + colIndex * (keyWidth + keyGap)
      const y = gridHeight / 2 - keyHeight / 2 - rowIndex * (keyHeight + keyGap)

      const keyGroup = new Group()
      keyGroup.position.set(x, y, 0)
      padGroup.add(keyGroup)

      const isInteractive = INTERACTIVE_KEY_LABELS.has(key.label)
      const keyMaterial = isInteractive
        ? keyMaterials[key.variant].clone()
        : keyMaterials[key.variant]
      const keyMesh = new Mesh(keyGeometry, keyMaterial)
      add(keyGroup, keyMesh, 0, 0, 0.105)

      const label = new Mesh(
        labelGeometry,
        new MeshBasicMaterial({
          map: createKeyLabelTexture(key.label, key.textColor, anisotropy),
          transparent: true,
          depthWrite: false,
          toneMapped: false,
        }),
      )
      add(keyGroup, label, 0, 0, 0.158)
      label.renderOrder = 2

      if (isInteractive) {
        keyMaterial.emissive = new Color(0x8ff0c8)
        keyMaterial.emissiveIntensity = 0
        keyMesh.name = `key-${key.label}`
        keyMesh.userData.keyLabel = key.label
        interactiveKeys.push(keyMesh)
        keyGroups.set(key.label, keyGroup)
        interactiveKeyMaterials.set(key.label, keyMaterial)
      }
    })
  })

  let hoveredKey: string | null = null

  const setKeyHover = (label: string | null): void => {
    if (hoveredKey && hoveredKey !== label) {
      const previousGroup = keyGroups.get(hoveredKey)
      const previousMaterial = interactiveKeyMaterials.get(hoveredKey)
      if (previousGroup) previousGroup.position.z = 0
      if (previousMaterial) previousMaterial.emissiveIntensity = 0
    }

    hoveredKey = label
    if (!label) return

    const group = keyGroups.get(label)
    const material = interactiveKeyMaterials.get(label)
    if (group) group.position.z = 0.018
    if (material) material.emissiveIntensity = 0.35
  }

  const pressKey = (label: string): void => {
    const group = keyGroups.get(label)
    const material = interactiveKeyMaterials.get(label)
    if (!group || !material) return

    const existingTimer = keyReleaseTimers.get(label)
    if (existingTimer !== undefined) {
      window.clearTimeout(existingTimer)
    }

    group.position.z = -0.026
    material.emissiveIntensity = 0.85

    const timer = window.setTimeout(() => {
      keyReleaseTimers.delete(label)
      if (hoveredKey === label) {
        group.position.z = 0.018
        material.emissiveIntensity = 0.35
      } else {
        group.position.z = 0
        material.emissiveIntensity = 0
      }
    }, 130)
    keyReleaseTimers.set(label, timer)
  }

  // Main touchscreen
  add(root, rounded(0.5, 0.5, 0.24, 0.08, mats.charcoal, 5), 1.08, 2.63, -0.82)

  const screenGroup = new Group()
  screenGroup.position.set(1.06, 3.18, -0.66)
  screenGroup.rotation.x = -0.14
  root.add(screenGroup)

  add(screenGroup, rounded(1.82, 1.2, 0.15, 0.065, mats.charcoal, 6), 0, 0, 0)
  add(
    screenGroup,
    new Mesh(
      new PlaneGeometry(1.6, 0.96),
      new MeshBasicMaterial({ map: screenTexture, toneMapped: false }),
    ),
    0,
    0.02,
    0.077,
  )

  const powerButton = createCylinder(0.026, 0.026, 0.012, mats.brass, 20)
  powerButton.rotation.x = Math.PI / 2
  add(screenGroup, powerButton, 0, -0.548, 0.079)

  // Receipt printer panel
  add(root, rounded(1.08, 0.58, 0.1, 0.045, mats.forestDeep, 4), 1.28, 1.72, 0.985)
  add(root, rounded(0.72, 0.035, 0.03, 0.012, mats.ink, 2), 1.28, 1.885, 1.04)

  const ledMaterial = new MeshBasicMaterial({ color: 0x8ff0c8, toneMapped: false })
  add(root, new Mesh(new SphereGeometry(0.022, 16, 12), ledMaterial), 0.84, 1.885, 1.042)

  const printerScrewGeometry = new CylinderGeometry(0.02, 0.02, 0.014, 16)
  for (const [x, y] of [
    [1.75, 1.885],
    [0.84, 1.56],
    [1.75, 1.56],
  ] as Array<[number, number]>) {
    const screw = new Mesh(printerScrewGeometry, mats.brass)
    screw.rotation.x = Math.PI / 2
    add(root, screw, x, y, 1.04)
  }

  // Receipt paper
  mats.paper.map = createReceiptTexture(anisotropy)
  const paper = new Mesh(createPaperGeometry(0.46), mats.paper)
  paper.position.x = 1.28
  root.add(paper)

  // Customer-facing pole display
  add(root, createCylinder(0.038, 0.045, 0.98, mats.brass, 20), -1.55, 2.93, -0.72)
  add(root, rounded(0.28, 0.22, 0.2, 0.05, mats.charcoal, 4), -1.55, 3.4, -0.72)

  const customerDisplay = new Group()
  customerDisplay.position.set(-1.55, 3.58, -0.66)
  customerDisplay.rotation.x = -0.1
  root.add(customerDisplay)

  add(customerDisplay, rounded(1.22, 0.44, 0.14, 0.055, mats.charcoal, 4), 0, 0, 0)
  add(
    customerDisplay,
    new Mesh(
      new PlaneGeometry(1.04, 0.26),
      new MeshBasicMaterial({ map: customerTexture, toneMapped: false }),
    ),
    0,
    0,
    0.071,
  )

  // Side-mounted card reader
  add(root, rounded(0.24, 0.88, 0.64, 0.065, mats.charcoal, 5), 2.27, 0.74, 0.42)

  const readerScreen = new Mesh(
    new PlaneGeometry(0.44, 0.25),
    new MeshBasicMaterial({ map: createReaderTexture(anisotropy), toneMapped: false }),
  )
  readerScreen.rotation.y = Math.PI / 2
  add(root, readerScreen, 2.393, 0.9, 0.42)

  add(root, rounded(0.022, 0.028, 0.46, 0.01, mats.ink, 2), 2.396, 1.12, 0.42)

  const readerKeyGeometry = new RoundedBoxGeometry(0.022, 0.075, 0.11, 2, 0.009)
  for (const z of [0.26, 0.42, 0.58]) {
    add(root, new Mesh(readerKeyGeometry, mats.keyCream), 2.396, 0.62, z)
  }

  // Loose coins on the podium
  const coinGeometry = new CylinderGeometry(0.15, 0.15, 0.035, 32)
  const coins: Array<[number, number, number, number]> = [
    [-2.22, 0.0175, 1.56, 0],
    [-2.2, 0.0525, 1.55, 0.4],
    [-2.24, 0.0875, 1.58, 0.9],
  ]
  for (const [x, y, z, rotation] of coins) {
    const coin = new Mesh(coinGeometry, mats.brass)
    coin.rotation.y = rotation
    add(root, coin, x, y, z)
  }

  // Barcode scanner on its dock
  const scannerGlowMaterial = new MeshStandardMaterial({
    color: 0xff6a52,
    emissive: 0xff3d2e,
    emissiveIntensity: 1.6,
    roughness: 0.35,
  })
  const canMetalMaterial = new MeshStandardMaterial({
    color: 0xd7dce0,
    roughness: 0.24,
    metalness: 0.92,
  })
  const canBodyMaterial = new MeshStandardMaterial({
    map: createCanTexture(anisotropy),
    roughness: 0.34,
    metalness: 0.32,
  })
  const scannerLedMaterial = new MeshBasicMaterial({ color: 0xff7a5c, toneMapped: false })
  const beamMaterial = new MeshBasicMaterial({
    color: 0xff3f32,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    side: DoubleSide,
    toneMapped: false,
  })
  const scanRingMaterial = new MeshBasicMaterial({
    color: 0xff7560,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    toneMapped: false,
  })

  const scannerRestPosition = new Vector3(1.36, 2.434, 0.44)

  const scanner = new Group()
  scanner.name = 'BarcodeScanner'
  scanner.position.copy(scannerRestPosition)
  scanner.rotation.set(-0.08, -0.55, 0)
  const scannerRestQuaternion = scanner.quaternion.clone()
  root.add(scanner)

  add(scanner, rounded(0.16, 0.44, 0.2, 0.065, mats.charcoal, 5), 0, 0.28, -0.02)
  add(scanner, rounded(0.18, 0.08, 0.22, 0.03, mats.brass, 3), 0, 0.04, -0.02)
  add(scanner, rounded(0.175, 0.06, 0.21, 0.028, mats.creamShade, 3), 0, 0.49, -0.01)
  add(scanner, rounded(0.025, 0.22, 0.12, 0.012, mats.creamShade, 3), -0.083, 0.28, -0.02)
  add(scanner, rounded(0.025, 0.22, 0.12, 0.012, mats.creamShade, 3), 0.083, 0.28, -0.02)

  add(scanner, rounded(0.3, 0.24, 0.62, 0.075, mats.charcoal, 5), 0, 0.64, 0.16)
  add(scanner, rounded(0.31, 0.07, 0.36, 0.03, mats.keyCoral, 4), 0, 0.745, 0.15)
  add(scanner, rounded(0.24, 0.15, 0.055, 0.03, mats.ink, 3), 0, 0.64, 0.475)
  add(scanner, rounded(0.17, 0.06, 0.02, 0.012, scannerGlowMaterial, 3), 0, 0.64, 0.508)
  add(scanner, rounded(0.07, 0.13, 0.06, 0.028, mats.keyCoral, 4), 0, 0.4, 0.09)
  add(scanner, new Mesh(new SphereGeometry(0.018, 12, 10), scannerLedMaterial), 0.153, 0.7, 0.33)

  // Floating soda can that appears during the scan animation
  const canHome = new Vector3(0.65, 2.02, 2.18)
  const canGroup = new Group()
  canGroup.name = 'SodaCan'
  canGroup.position.copy(canHome)
  canGroup.visible = false
  canGroup.scale.setScalar(0)
  root.add(canGroup)

  const canBodyGeometry = new CylinderGeometry(0.17, 0.17, 0.5, 48, 1, false)
  canGroup.add(new Mesh(canBodyGeometry, [canBodyMaterial, canMetalMaterial, canMetalMaterial]))

  const canRimGeometry = new TorusGeometry(0.166, 0.018, 8, 48)
  canRimGeometry.rotateX(Math.PI / 2)
  add(canGroup, new Mesh(canRimGeometry, canMetalMaterial), 0, 0.25, 0)
  add(canGroup, new Mesh(canRimGeometry, canMetalMaterial), 0, -0.25, 0)

  const tabRingGeometry = new TorusGeometry(0.052, 0.012, 8, 24)
  tabRingGeometry.rotateX(Math.PI / 2)
  add(canGroup, new Mesh(tabRingGeometry, canMetalMaterial), 0.03, 0.274, 0.01)
  add(canGroup, rounded(0.11, 0.026, 0.05, 0.012, canMetalMaterial, 3), -0.04, 0.276, 0)

  const scanRing = new Mesh(new TorusGeometry(0.185, 0.012, 8, 48), scanRingMaterial)
  scanRing.rotation.x = Math.PI / 2
  scanRing.visible = false
  canGroup.add(scanRing)

  const beam = new Mesh(new CylinderGeometry(0.012, 0.065, 1, 16, 1, true), beamMaterial)
  beam.visible = false
  beam.renderOrder = 3
  root.add(beam)

  const scanPosition = new Vector3(1.62, 1.72, 2.28)
  const scanTarget = new Vector3(canHome.x, canHome.y + 0.18, canHome.z)
  const scanLookHelper = new Object3D()
  scanLookHelper.position.copy(scanPosition)
  scanLookHelper.lookAt(scanTarget)
  const scanQuaternion = scanLookHelper.quaternion.clone()

  const beamUp = new Vector3(0, 1, 0)
  const beamDirection = new Vector3()
  const beamMidpoint = new Vector3()
  const beamEmitterLocal = new Vector3(0, 0.64, 0.525)
  const beamEmitterWorld = new Vector3()
  const beamTarget = new Vector3()

  const SCAN_TOTAL = 3.06
  const CAN_SPAWN_END = 0.55
  const FLY_START = 0.2
  const FLY_END = 1.0
  const BEAM_START = 1.02
  const BEAM_END = 2.22
  const RETURN_START = 2.22
  const CAN_END = 2.58

  let scanning = false
  let scanElapsed = 0
  let scanCompleteHandler: (() => void) | undefined

  const setBeamOpacity = (opacity: number): void => {
    beamMaterial.opacity = opacity
    beam.visible = opacity > 0.001
  }

  const updateBeam = (): void => {
    scanner.updateMatrixWorld(true)
    beamEmitterWorld.copy(beamEmitterLocal)
    scanner.localToWorld(beamEmitterWorld)
    beamTarget.copy(canGroup.position)
    beamDirection.copy(beamTarget).sub(beamEmitterWorld)
    const distance = beamDirection.length()
    if (distance < 0.001) {
      beam.visible = false
      return
    }
    beamDirection.normalize()
    beamMidpoint.copy(beamEmitterWorld).addScaledVector(beamDirection, distance / 2)
    beam.position.copy(beamMidpoint)
    beam.quaternion.setFromUnitVectors(beamUp, beamDirection)
    beam.scale.set(1, distance, 1)
  }

  const updateScan = (delta: number): void => {
    scanElapsed += delta
    const t = scanElapsed

    if (t < CAN_END) {
      canGroup.visible = true
      const spawnProgress = clamp01(t / CAN_SPAWN_END)
      const spawnScale = t < CAN_SPAWN_END ? easeOutBack(spawnProgress) : 1
      const vanishProgress =
        t > RETURN_START ? clamp01((t - RETURN_START) / (CAN_END - RETURN_START)) : 0
      canGroup.scale.setScalar(Math.max(spawnScale * (1 - easeInCubic(vanishProgress)), 0.0001))
      canGroup.position.set(canHome.x, canHome.y + Math.sin(t * 2.6) * 0.045, canHome.z)
      canGroup.rotation.set(0, Math.PI - (1 - spawnProgress) * 1.2 + Math.sin(t * 2.2) * 0.08, 0)
    } else {
      canGroup.visible = false
      canGroup.scale.setScalar(0)
    }

    const beamActive = t >= BEAM_START && t <= BEAM_END
    if (beamActive) {
      scanRing.visible = true
      scanRing.position.y = Math.sin((t - BEAM_START) * 7.5) * 0.17
      scanRingMaterial.opacity = 0.85
      setBeamOpacity(0.7 + Math.sin((t - BEAM_START) * 22) * 0.12)
      scannerGlowMaterial.emissiveIntensity = 2.4 + Math.sin((t - BEAM_START) * 18) * 0.8
    } else {
      scanRing.visible = false
      scanRingMaterial.opacity = 0
      setBeamOpacity(0)
      scannerGlowMaterial.emissiveIntensity = 1.6
    }

    scannerLedMaterial.color.setHex(
      beamActive ? 0xff4a3a : t > BEAM_END && t < RETURN_START ? 0x8ff0c8 : 0xff7a5c,
    )

    if (t < FLY_START) {
      scanner.position.copy(scannerRestPosition)
      scanner.quaternion.copy(scannerRestQuaternion)
    } else if (t < FLY_END) {
      const flyProgress = easeInOutCubic(clamp01((t - FLY_START) / (FLY_END - FLY_START)))
      scanner.position.lerpVectors(scannerRestPosition, scanPosition, flyProgress)
      scanner.position.y += Math.sin(Math.PI * flyProgress) * 0.42
      scanner.quaternion.copy(scannerRestQuaternion).slerp(scanQuaternion, flyProgress)
      scanner.rotateZ(-Math.sin(Math.PI * flyProgress) * 0.18)
    } else if (t < RETURN_START) {
      scanner.position.copy(scanPosition)
      scanner.position.y += Math.sin((t - FLY_END) * 3.2) * 0.03
      scanner.quaternion.copy(scanQuaternion)
      scanner.rotateZ(Math.sin(t * 2.4) * 0.015)
    } else if (t < SCAN_TOTAL) {
      const returnProgress = easeInOutCubic(
        clamp01((t - RETURN_START) / (SCAN_TOTAL - RETURN_START)),
      )
      scanner.position.lerpVectors(scanPosition, scannerRestPosition, returnProgress)
      scanner.position.y += Math.sin(Math.PI * returnProgress) * 0.26
      scanner.quaternion.copy(scanQuaternion).slerp(scannerRestQuaternion, returnProgress)
      scanner.rotateZ(Math.sin(Math.PI * returnProgress) * 0.16)
    } else {
      scanner.position.copy(scannerRestPosition)
      scanner.quaternion.copy(scannerRestQuaternion)
      scanning = false
      canGroup.visible = false
      canGroup.scale.setScalar(0)
      setBeamOpacity(0)
      scanRing.visible = false
      scanRingMaterial.opacity = 0
      scannerLedMaterial.color.setHex(0xff7a5c)
      const handler = scanCompleteHandler
      scanCompleteHandler = undefined
      handler?.()
    }

    if (beamActive) {
      updateBeam()
    }
  }

  const startScan = (handlers?: ScanHandlers): boolean => {
    if (scanning) return false

    scanning = true
    scanElapsed = 0
    scanCompleteHandler = handlers?.onComplete
    canGroup.visible = true
    canGroup.scale.setScalar(0.0001)
    canGroup.position.copy(canHome)
    canGroup.rotation.set(0, Math.PI - 1.2, 0)
    scanner.position.copy(scannerRestPosition)
    scanner.quaternion.copy(scannerRestQuaternion)
    scannerLedMaterial.color.setHex(0xff7a5c)
    scannerGlowMaterial.emissiveIntensity = 1.6
    scanRing.visible = false
    scanRingMaterial.opacity = 0
    setBeamOpacity(0)
    return true
  }

  const update = (delta: number): void => {
    if (!scanning) return
    updateScan(delta)
  }

  // Shadow flags (transparent label planes should not cast rectangular shadows)
  root.traverse((object) => {
    if (object instanceof Mesh) {
      const materials = Array.isArray(object.material) ? object.material : [object.material]
      const isTransparent = materials.some((material) => material.transparent)
      object.castShadow = !isTransparent
      object.receiveShadow = true
    }
  })

  return {
    group: root,
    interactiveKeys,
    setKeyHover,
    pressKey,
    updateDisplay: renderDisplays,
    startScan,
    update,
    isScanning: () => scanning,
  }
}
