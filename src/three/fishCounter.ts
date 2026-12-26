import {
  BoxGeometry,
  CatmullRomCurve3,
  CanvasTexture,
  ConeGeometry,
  CylinderGeometry,
  ExtrudeGeometry,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Path,
  PlaneGeometry,
  Shape,
  SphereGeometry,
  SRGBColorSpace,
  TorusGeometry,
  TubeGeometry,
  Vector3,
  type Material,
  type Object3D,
} from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

const CJK_FONT = '"Microsoft YaHei", "PingFang SC", "Noto Sans SC", Arial, sans-serif'
const LATIN_FONT = 'Arial, "Helvetica Neue", sans-serif'

const FISH_COUNT = 12
const FISH_SPAWN_INTERVAL = 0.34
const FALL_DURATION = 0.52
const SWIRL_DURATION = 1.0
const EXIT_DURATION = 0.68
const WATER_LEVEL = 2.47
const DRAIN_X = 0.985
const DRAIN_Z = 0.42

type DisplayStatus = 'idle' | 'pouring' | 'done'
type FishPhase = 'waiting' | 'falling' | 'swirling' | 'exiting' | 'done'

export interface FishCounterPourHandlers {
  onCount?: (count: number) => void
  onComplete?: (count: number) => void
}

export interface FishCounterModel {
  group: Group
  startPouring: (handlers?: FishCounterPourHandlers) => boolean
  update: (delta: number) => void
  isPouring: () => boolean
  getCount: () => number
}

const createMaterials = () => ({
  white: new MeshStandardMaterial({ color: 0xf3f1ea, roughness: 0.32, metalness: 0.02 }),
  whiteSoft: new MeshStandardMaterial({ color: 0xe6e4dc, roughness: 0.42, metalness: 0.02 }),
  basin: new MeshStandardMaterial({ color: 0x9da5a4, roughness: 0.44, metalness: 0.06 }),
  seam: new MeshStandardMaterial({ color: 0xa9aeaa, roughness: 0.6, metalness: 0.02 }),
  charcoal: new MeshStandardMaterial({ color: 0x1a2326, roughness: 0.36, metalness: 0.3 }),
  ink: new MeshStandardMaterial({ color: 0x080d0e, roughness: 0.55, metalness: 0.1 }),
  chrome: new MeshStandardMaterial({ color: 0xd4d9de, roughness: 0.14, metalness: 0.96 }),
  red: new MeshStandardMaterial({ color: 0xd84433, roughness: 0.32, metalness: 0.12 }),
  brass: new MeshStandardMaterial({ color: 0xc9a15b, roughness: 0.25, metalness: 0.92 }),
  podium: new MeshStandardMaterial({ color: 0x071c19, roughness: 0.62, metalness: 0.18 }),
  water: new MeshStandardMaterial({
    color: 0x4a958f,
    transparent: true,
    opacity: 0.32,
    roughness: 0.16,
    metalness: 0.08,
    depthWrite: false,
  }),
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

function drawDisplayScreen(
  ctx: CanvasRenderingContext2D,
  count: number,
  status: DisplayStatus,
): void {
  ctx.clearRect(0, 0, 1024, 580)

  const background = ctx.createLinearGradient(0, 0, 1024, 580)
  background.addColorStop(0, '#0a2428')
  background.addColorStop(1, '#041318')
  ctx.fillStyle = background
  ctx.fillRect(0, 0, 1024, 580)
  ctx.textBaseline = 'middle'

  // Header
  ctx.fillStyle = '#8ff0c8'
  ctx.beginPath()
  ctx.arc(46, 44, 9, 0, Math.PI * 2)
  ctx.fill()
  ctx.textAlign = 'left'
  ctx.fillStyle = '#f5f0e4'
  ctx.font = `700 30px ${CJK_FONT}`
  ctx.fillText('鱼苗计数', 70, 45)
  ctx.textAlign = 'right'
  ctx.fillStyle = '#7f9d97'
  ctx.font = `600 19px ${LATIN_FONT}`
  ctx.fillText(status === 'pouring' ? 'YD-FC01 · COUNTING' : 'YD-FC01 · ONLINE', 986, 45)
  ctx.strokeStyle = 'rgba(143, 240, 200, 0.16)'
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.moveTo(36, 78)
  ctx.lineTo(988, 78)
  ctx.stroke()

  // Main count
  ctx.textAlign = 'left'
  ctx.fillStyle = '#8fb0a9'
  ctx.font = `600 22px ${CJK_FONT}`
  ctx.fillText('本次计数  /  COUNT', 48, 114)
  const countLabel = count.toLocaleString('en-US')
  ctx.fillStyle = '#f8f2e5'
  ctx.font = `700 200px ${LATIN_FONT}`
  ctx.fillText(countLabel, 40, 228)
  const numberWidth = ctx.measureText(countLabel).width
  ctx.fillStyle = '#8ff0c8'
  ctx.font = `600 50px ${CJK_FONT}`
  ctx.fillText('尾', 40 + numberWidth + 18, 264)
  ctx.fillStyle = '#7f9d97'
  ctx.font = `500 22px ${CJK_FONT}`
  const subtitle =
    status === 'idle'
      ? '等待倒入鱼苗'
      : status === 'pouring'
        ? '鱼苗落水 · 旋涡计数'
        : '本次计数完成'
  ctx.fillText(subtitle, 48, 342)

  // Flow chart panel
  ctx.fillStyle = 'rgba(255, 255, 255, 0.045)'
  ctx.beginPath()
  ctx.roundRect(44, 382, 590, 150, 24)
  ctx.fill()
  ctx.textAlign = 'left'
  ctx.fillStyle = '#6f918a'
  ctx.font = `600 16px ${LATIN_FONT}`
  ctx.fillText('FLOW', 66, 408)

  const points: Array<[number, number]> = [
    [66, 486],
    [94, 470],
    [122, 480],
    [150, 446],
    [178, 474],
    [206, 458],
    [234, 498],
    [262, 470],
    [290, 444],
    [318, 478],
    [346, 462],
    [374, 492],
    [402, 452],
    [430, 476],
    [458, 468],
    [486, 496],
    [514, 460],
    [542, 472],
    [570, 484],
    [602, 470],
  ]
  ctx.strokeStyle = status === 'idle' ? 'rgba(143, 240, 200, 0.32)' : '#8ff0c8'
  ctx.lineWidth = 3
  ctx.lineJoin = 'round'
  ctx.lineCap = 'round'
  ctx.beginPath()
  points.forEach(([x, y], index) => {
    if (index === 0) {
      ctx.moveTo(x, y)
    } else {
      ctx.lineTo(x, y)
    }
  })
  ctx.stroke()

  // Accuracy card
  ctx.fillStyle = '#0f3433'
  ctx.beginPath()
  ctx.roundRect(660, 104, 328, 432, 28)
  ctx.fill()
  ctx.strokeStyle = 'rgba(143, 240, 200, 0.22)'
  ctx.lineWidth = 2
  ctx.stroke()

  ctx.textAlign = 'left'
  ctx.fillStyle = '#8fb0a9'
  ctx.font = `600 20px ${CJK_FONT}`
  ctx.fillText('准确率  /  ACCURACY', 684, 142)
  ctx.fillStyle = '#f8f2e5'
  ctx.font = `700 64px ${LATIN_FONT}`
  ctx.fillText('99.2%', 682, 204)
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)'
  ctx.lineWidth = 1.5
  ctx.beginPath()
  ctx.moveTo(684, 246)
  ctx.lineTo(964, 246)
  ctx.stroke()

  const stats: Array<[string, string, string]> = [
    [
      '通道状态',
      status === 'pouring' ? '顺畅' : status === 'done' ? '完成' : '待机',
      status === 'idle' ? '#f5f0e4' : '#8ff0c8',
    ],
    ['水流速度', '1.2 m/s', '#f5f0e4'],
    ['鱼苗规格', '3–5 cm', '#f5f0e4'],
  ]
  stats.forEach(([label, value, color], index) => {
    const y = 290 + index * 46
    ctx.textAlign = 'left'
    ctx.fillStyle = '#7f9d97'
    ctx.font = `500 18px ${CJK_FONT}`
    ctx.fillText(label, 684, y)
    ctx.textAlign = 'right'
    ctx.fillStyle = color
    ctx.font = `600 20px ${CJK_FONT}`
    ctx.fillText(value, 964, y)
  })

  const active = status !== 'idle'
  if (active) {
    ctx.fillStyle = '#8ff0c8'
  } else {
    ctx.fillStyle = 'rgba(143, 240, 200, 0.14)'
  }
  ctx.beginPath()
  ctx.roundRect(684, 446, 280, 58, 29)
  ctx.fill()
  if (!active) {
    ctx.strokeStyle = 'rgba(143, 240, 200, 0.24)'
    ctx.lineWidth = 1.5
    ctx.stroke()
  }
  ctx.textAlign = 'center'
  ctx.fillStyle = active ? '#06201f' : '#8ff0c8'
  ctx.font = `700 23px ${CJK_FONT}`
  ctx.fillText(
    status === 'pouring' ? '● 计数中' : status === 'done' ? '✓ 计数完成' : '○ 待机',
    824,
    476,
  )

  // Footer
  ctx.textAlign = 'left'
  ctx.fillStyle = '#52716b'
  ctx.font = `500 16px ${CJK_FONT}`
  ctx.fillText('智能鱼苗计数器 · 实时计数', 48, 560)
  ctx.textAlign = 'right'
  ctx.font = `600 15px ${LATIN_FONT}`
  ctx.fillText('v2.4.1', 976, 560)
}

function createSwirlTexture(anisotropy: number): CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = 256
  canvas.height = 256
  const ctx = getContext2d(canvas)
  ctx.clearRect(0, 0, 256, 256)
  ctx.translate(128, 128)
  ctx.lineCap = 'round'

  for (let arm = 0; arm < 3; arm += 1) {
    ctx.beginPath()
    for (let step = 0; step <= 40; step += 1) {
      const t = step / 40
      const radius = 10 + t * 104
      const angle = arm * ((Math.PI * 2) / 3) + t * 3.4
      const x = Math.cos(angle) * radius
      const y = Math.sin(angle) * radius
      if (step === 0) {
        ctx.moveTo(x, y)
      } else {
        ctx.lineTo(x, y)
      }
    }
    ctx.strokeStyle = 'rgba(195, 250, 235, 0.82)'
    ctx.lineWidth = 6
    ctx.stroke()
  }

  ctx.beginPath()
  ctx.arc(0, 0, 14, 0, Math.PI * 2)
  ctx.strokeStyle = 'rgba(195, 250, 235, 0.65)'
  ctx.lineWidth = 4
  ctx.stroke()

  return finalizeTexture(canvas, anisotropy)
}

function roundedRectPath(path: Shape | Path, width: number, height: number, radius: number): void {
  const x = -width / 2
  const y = -height / 2
  const right = x + width
  const bottom = y + height

  path.moveTo(x + radius, y)
  path.lineTo(right - radius, y)
  path.quadraticCurveTo(right, y, right, y + radius)
  path.lineTo(right, bottom - radius)
  path.quadraticCurveTo(right, bottom, right - radius, bottom)
  path.lineTo(x + radius, bottom)
  path.quadraticCurveTo(x, bottom, x, bottom - radius)
  path.lineTo(x, y + radius)
  path.quadraticCurveTo(x, y, x + radius, y)
  path.closePath()
}

function createTankRimGeometry(): ExtrudeGeometry {
  const shape = new Shape()
  roundedRectPath(shape, 2.4, 2.48, 0.24)

  const hole = new Path()
  roundedRectPath(hole, 2.04, 2.12, 0.17)
  shape.holes.push(hole)

  const geometry = new ExtrudeGeometry(shape, {
    depth: 0.34,
    bevelEnabled: true,
    bevelThickness: 0.02,
    bevelSize: 0.02,
    bevelSegments: 4,
    curveSegments: 20,
    steps: 1,
  })
  geometry.rotateX(-Math.PI / 2)
  return geometry
}

function createChuteFrameGeometry(): ExtrudeGeometry {
  const shape = new Shape()
  roundedRectPath(shape, 1.46, 0.84, 0.12)

  const hole = new Path()
  roundedRectPath(hole, 1.26, 0.64, 0.07)
  shape.holes.push(hole)

  const geometry = new ExtrudeGeometry(shape, {
    depth: 0.1,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.012,
    bevelSegments: 3,
    curveSegments: 16,
    steps: 1,
  })
  // The shape lies in XY; after rotation its X maps to world Z and the extrusion points to -X.
  geometry.rotateY(-Math.PI / 2)
  return geometry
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

function createCylinder(
  radiusTop: number,
  radiusBottom: number,
  height: number,
  material: Material,
  radialSegments = 24,
): Mesh {
  return new Mesh(new CylinderGeometry(radiusTop, radiusBottom, height, radialSegments), material)
}

function add(parent: Object3D, mesh: Mesh, x = 0, y = 0, z = 0): Mesh {
  mesh.position.set(x, y, z)
  parent.add(mesh)
  return mesh
}

function createFish(
  bodyGeometry: SphereGeometry,
  tailGeometry: ConeGeometry,
  eyeGeometry: SphereGeometry,
  bodyMaterial: Material,
  eyeMaterial: Material,
): Group {
  const fish = new Group()

  const body = new Mesh(bodyGeometry, bodyMaterial)
  body.scale.set(0.05, 0.07, 0.135)
  fish.add(body)

  const tail = new Mesh(tailGeometry, bodyMaterial)
  tail.scale.set(0.6, 1.15, 1)
  tail.position.z = -0.17
  fish.add(tail)

  const eyeLeft = new Mesh(eyeGeometry, eyeMaterial)
  eyeLeft.position.set(-0.036, 0.022, 0.095)
  fish.add(eyeLeft)

  const eyeRight = new Mesh(eyeGeometry, eyeMaterial)
  eyeRight.position.set(0.036, 0.022, 0.095)
  fish.add(eyeRight)

  return fish
}

function moveAlongCurve(
  group: Group,
  curve: CatmullRomCurve3,
  progress: number,
  time: number,
  wiggle: number,
): void {
  const point = curve.getPointAt(progress)
  const tangent = curve.getTangentAt(progress)
  group.position.copy(point)
  group.lookAt(point.clone().add(tangent))
  group.rotateY(Math.sin(time * 12 + progress * 7) * wiggle)
  group.rotateZ(Math.sin(time * 10 + progress * 6) * wiggle * 1.3)
}

interface FishEntry {
  group: Group
  phase: FishPhase
  phaseTime: number
  delay: number
  fallCurve: CatmullRomCurve3
  fallDuration: number
  swirlAngle: number
  swirlRadius: number
  swirlDirection: number
  swirlDuration: number
  exitCurve: CatmullRomCurve3
  exitDuration: number
}

export function createFishCounter(anisotropy = 8): FishCounterModel {
  const root = new Group()
  root.name = 'FishCounter'
  const mats = createMaterials()

  // Display podium
  const podium = createCylinder(3.1, 3.28, 0.26, mats.podium, 96)
  add(root, podium, 0, -0.13, 0)

  const podiumRing = new Mesh(new TorusGeometry(3.11, 0.028, 12, 128), mats.brass)
  podiumRing.rotation.x = Math.PI / 2
  add(root, podiumRing, 0, -0.03, 0)

  // Lower body
  add(root, rounded(4.4, 1.45, 2.6, 0.2, mats.white, 7), 0, 0.725, 0)

  // Horizontal body seam
  add(root, new Mesh(new BoxGeometry(4.12, 0.028, 0.014), mats.seam), 0, 1.4, 1.302)
  for (const side of [-1, 1]) {
    add(root, new Mesh(new BoxGeometry(0.014, 0.028, 2.34), mats.seam), side * 2.202, 1.4, 0)
  }

  // Large sloped chute opening on the left side, beneath the screen
  const chuteFrame = new Mesh(createChuteFrameGeometry(), mats.white)
  add(root, chuteFrame, -2.2, 0.82, 0.24)

  const chuteBack = new Mesh(new PlaneGeometry(1.3, 0.68), mats.ink)
  chuteBack.rotation.y = -Math.PI / 2
  add(root, chuteBack, -2.2015, 0.82, 0.24)

  const chuteRamp = rounded(0.38, 0.075, 1.24, 0.032, mats.basin, 4)
  chuteRamp.rotation.z = 0.55
  add(root, chuteRamp, -2.27, 0.6, 0.24)

  // Cooling slots (right)
  for (let index = 0; index < 4; index += 1) {
    add(root, rounded(0.018, 0.028, 0.56, 0.008, mats.seam, 2), 2.204, 0.58 + index * 0.085, -0.38)
  }

  // Left control tower
  add(root, rounded(2.02, 1.66, 2.38, 0.24, mats.white, 7), -1.19, 2.23, -0.05)

  // Dynamic display texture
  const displayCanvas = document.createElement('canvas')
  displayCanvas.width = 1024
  displayCanvas.height = 580
  const displayContext = getContext2d(displayCanvas)
  const displayTexture = finalizeTexture(displayCanvas, anisotropy)
  let displayCount = 0
  let displayStatus: DisplayStatus = 'idle'
  const renderDisplay = (): void => {
    drawDisplayScreen(displayContext, displayCount, displayStatus)
    displayTexture.needsUpdate = true
  }
  renderDisplay()

  // Centered, enlarged touchscreen on the tower top
  const screenGroup = new Group()
  screenGroup.position.set(-1.19, 3.12, -0.05)
  screenGroup.rotation.x = -Math.PI / 2 + 0.15
  root.add(screenGroup)

  add(screenGroup, rounded(1.32, 0.86, 0.06, 0.028, mats.charcoal, 4), 0, 0, 0)
  add(
    screenGroup,
    new Mesh(
      new PlaneGeometry(1.1, 0.622),
      new MeshBasicMaterial({ map: displayTexture, toneMapped: false }),
    ),
    0,
    0.006,
    0.0315,
  )
  add(
    screenGroup,
    new Mesh(
      new SphereGeometry(0.014, 12, 10),
      new MeshBasicMaterial({ color: 0x8ff0c8, toneMapped: false }),
    ),
    0.59,
    -0.385,
    0.033,
  )

  // Chrome screws on tower top corners
  const screwGeometry = new CylinderGeometry(0.032, 0.032, 0.012, 20)
  for (const x of [-1.92, -0.46]) {
    for (const z of [-0.92, 0.78]) {
      add(root, new Mesh(screwGeometry, mats.chrome), x, 3.066, z)
    }
  }

  // Counting tank on the right
  add(root, rounded(2.38, 0.86, 2.46, 0.18, mats.white, 6), 0.985, 1.86, 0)
  add(root, rounded(2.08, 0.6, 2.16, 0.16, mats.basin, 5), 0.985, 2.04, 0)

  const rim = new Mesh(createTankRimGeometry(), mats.white)
  add(root, rim, 0.985, 2.28, 0)

  // Drain in the basin floor
  add(root, createCylinder(0.075, 0.075, 0.012, mats.chrome, 24), 0.985, 2.347, 0.42)
  add(root, createCylinder(0.045, 0.045, 0.014, mats.ink, 20), 0.985, 2.353, 0.42)

  // Shallow water surface in the basin
  const water = new Mesh(new PlaneGeometry(1.98, 2.06), mats.water)
  water.rotation.x = -Math.PI / 2
  add(root, water, 0.985, WATER_LEVEL, 0)

  // Vortex overlay around the drain (visible while fish swirl in)
  const swirlMaterial = new MeshBasicMaterial({
    map: createSwirlTexture(anisotropy),
    transparent: true,
    opacity: 0,
    depthWrite: false,
    toneMapped: false,
  })
  const swirlMesh = new Mesh(new PlaneGeometry(1.3, 1.3), swirlMaterial)
  swirlMesh.rotation.x = -Math.PI / 2
  swirlMesh.renderOrder = 2
  swirlMesh.visible = false
  add(root, swirlMesh, DRAIN_X, WATER_LEVEL + 0.012, DRAIN_Z)

  // Gooseneck faucet
  const faucetCurve = new CatmullRomCurve3([
    new Vector3(0.1, 2.64, -1.12),
    new Vector3(0.1, 3.08, -1.12),
    new Vector3(0.1, 3.36, -1.06),
    new Vector3(0.1, 3.46, -0.8),
    new Vector3(0.1, 3.36, -0.52),
    new Vector3(0.1, 3.1, -0.42),
    new Vector3(0.1, 2.94, -0.42),
  ])
  root.add(new Mesh(new TubeGeometry(faucetCurve, 96, 0.06, 16, false), mats.chrome))

  add(root, createCylinder(0.13, 0.15, 0.07, mats.chrome, 32), 0.1, 2.665, -1.12)
  add(root, createCylinder(0.078, 0.078, 0.09, mats.chrome, 28), 0.1, 2.94, -0.42)
  add(root, createCylinder(0.042, 0.042, 0.02, mats.ink, 20), 0.1, 2.89, -0.42)

  // Red valve handle on top of the faucet arch
  add(root, createCylinder(0.035, 0.035, 0.1, mats.chrome, 20), 0.1, 3.52, -0.8)
  add(root, createCylinder(0.06, 0.06, 0.06, mats.red, 24), 0.1, 3.585, -0.8)

  const redBarA = rounded(0.32, 0.06, 0.065, 0.028, mats.red, 4)
  add(root, redBarA, 0.1, 3.585, -0.8)
  const redBarB = rounded(0.32, 0.06, 0.065, 0.028, mats.red, 4)
  redBarB.rotation.y = Math.PI / 2
  add(root, redBarB, 0.1, 3.585, -0.8)

  // Fish pool: each fish falls into the basin, swirls into the drain,
  // is counted, then slides out of the dark side chute and vanishes.
  const fishBodyGeometry = new SphereGeometry(1, 16, 12)
  const fishTailGeometry = new ConeGeometry(0.06, 0.12, 10)
  fishTailGeometry.rotateX(-Math.PI / 2)
  const fishEyeGeometry = new SphereGeometry(0.011, 8, 6)
  const fishEyeMaterial = new MeshStandardMaterial({ color: 0x0a1214, roughness: 0.28 })
  const fishMaterials: [MeshStandardMaterial, MeshStandardMaterial] = [
    new MeshStandardMaterial({
      color: 0xff9a62,
      roughness: 0.42,
      metalness: 0.05,
      emissive: 0x3a1408,
      emissiveIntensity: 0.3,
    }),
    new MeshStandardMaterial({
      color: 0xffc46b,
      roughness: 0.42,
      metalness: 0.05,
      emissive: 0x3a2408,
      emissiveIntensity: 0.3,
    }),
  ]

  const fishEntries: FishEntry[] = []
  for (let index = 0; index < FISH_COUNT; index += 1) {
    const group = createFish(
      fishBodyGeometry,
      fishTailGeometry,
      fishEyeGeometry,
      fishMaterials[index % 2 === 0 ? 0 : 1],
      fishEyeMaterial,
    )
    group.visible = false
    root.add(group)

    const swirlAngle = ((index + 0.5) / FISH_COUNT) * Math.PI * 2 + Math.PI * 0.25
    const swirlRadius = 0.36 + (((index * 29) % 100) / 100) * 0.16
    const landX = DRAIN_X + Math.cos(swirlAngle) * swirlRadius
    const landZ = DRAIN_Z + Math.sin(swirlAngle) * swirlRadius
    const spawnX = landX + Math.cos(swirlAngle) * 0.12
    const spawnZ = landZ + Math.sin(swirlAngle) * 0.12
    const spawnY = 3.58 + (((index * 17) % 100) / 100) * 0.1

    const fallCurve = new CatmullRomCurve3([
      new Vector3(spawnX, spawnY, spawnZ),
      new Vector3(
        spawnX - Math.cos(swirlAngle) * 0.05,
        spawnY - 0.38,
        spawnZ - Math.sin(swirlAngle) * 0.05,
      ),
      new Vector3(landX, 2.72, landZ),
      new Vector3(landX, WATER_LEVEL - 0.04, landZ),
    ])

    const exitZ = 0.02 + (((index * 47) % 100) / 100) * 0.62
    const exitCurve = new CatmullRomCurve3([
      new Vector3(-2.18, 0.95, exitZ),
      new Vector3(-2.31, 0.84, exitZ + 0.02),
      new Vector3(-2.47, 0.63, exitZ + 0.04),
      new Vector3(-2.64, 0.45, exitZ + 0.05),
      new Vector3(-2.84, 0.16, exitZ + 0.04),
    ])

    fishEntries.push({
      group,
      phase: 'waiting',
      phaseTime: 0,
      delay: index * FISH_SPAWN_INTERVAL,
      fallCurve,
      fallDuration: FALL_DURATION,
      swirlAngle,
      swirlRadius,
      swirlDirection: -1,
      swirlDuration: SWIRL_DURATION + (index % 3) * 0.07,
      exitCurve,
      exitDuration: EXIT_DURATION + (index % 2) * 0.06,
    })
  }

  const swirlPositionA = new Vector3()
  const swirlPositionB = new Vector3()

  function getSwirlPoint(fish: FishEntry, u: number, target: Vector3): Vector3 {
    const sweep = 2.0 * u + 3.4 * u * u
    const angle = fish.swirlAngle + fish.swirlDirection * sweep
    const radius = fish.swirlRadius * Math.pow(1 - u, 1.35)
    return target.set(
      DRAIN_X + Math.cos(angle) * radius,
      WATER_LEVEL - 0.045 - 0.045 * u + Math.sin(angle * 2) * 0.006 * (1 - u),
      DRAIN_Z + Math.sin(angle) * radius,
    )
  }

  function updateSwirling(fish: FishEntry, progress: number, time: number): void {
    getSwirlPoint(fish, progress, swirlPositionA)
    getSwirlPoint(fish, Math.min(progress + 0.01, 1), swirlPositionB)
    fish.group.position.copy(swirlPositionA)
    if (swirlPositionA.distanceToSquared(swirlPositionB) > 1e-8) {
      fish.group.lookAt(swirlPositionB)
    }
    fish.group.rotateZ(fish.swirlDirection * 0.32)
    fish.group.rotateY(Math.sin(time * 11 + fish.swirlAngle) * 0.08)
  }

  let pouring = false
  let elapsed = 0
  let counted = 0
  let vortexOpacity = 0
  let currentHandlers: FishCounterPourHandlers | undefined

  function startPouring(handlers?: FishCounterPourHandlers): boolean {
    if (pouring) return false

    pouring = true
    elapsed = 0
    counted = 0
    displayCount = 0
    displayStatus = 'pouring'
    renderDisplay()
    currentHandlers = handlers
    vortexOpacity = 0
    swirlMaterial.opacity = 0
    swirlMesh.visible = false

    for (const fish of fishEntries) {
      fish.phase = 'waiting'
      fish.phaseTime = 0
      fish.group.visible = false
      fish.group.scale.setScalar(1)
    }

    handlers?.onCount?.(0)
    return true
  }

  function update(delta: number): void {
    let anySwirling = false

    if (pouring) {
      elapsed += delta

      for (const fish of fishEntries) {
        if (fish.phase === 'done') continue

        if (fish.phase === 'waiting') {
          if (elapsed < fish.delay) continue
          fish.phase = 'falling'
          fish.phaseTime = 0
          fish.group.visible = true
          fish.group.scale.setScalar(0.35)
        }

        fish.phaseTime += delta

        if (fish.phase === 'falling') {
          const progress = Math.min(fish.phaseTime / fish.fallDuration, 1)
          fish.group.scale.setScalar(Math.min(1, 0.35 + (progress / 0.2) * 0.65))
          moveAlongCurve(fish.group, fish.fallCurve, progress, fish.phaseTime, 0.07)
          if (progress >= 1) {
            fish.phase = 'swirling'
            fish.phaseTime = 0
            fish.group.scale.setScalar(1)
          }
        } else if (fish.phase === 'swirling') {
          const progress = Math.min(fish.phaseTime / fish.swirlDuration, 1)
          if (progress < 1) {
            anySwirling = true
            fish.group.scale.setScalar(1 - 0.72 * Math.pow(progress, 1.45))
            updateSwirling(fish, progress, fish.phaseTime)
          } else {
            counted += 1
            displayCount = counted
            renderDisplay()
            currentHandlers?.onCount?.(counted)
            fish.phase = 'exiting'
            fish.phaseTime = 0
            fish.group.scale.setScalar(0.55)
            moveAlongCurve(fish.group, fish.exitCurve, 0, 0, 0.1)
          }
        } else if (fish.phase === 'exiting') {
          const progress = Math.min(fish.phaseTime / fish.exitDuration, 1)
          let scale = Math.min(1, 0.55 + (progress / 0.2) * 0.45)
          if (progress > 0.68) {
            scale *= 1 - ((progress - 0.68) / 0.32) * 0.86
          }
          fish.group.scale.setScalar(scale)
          moveAlongCurve(fish.group, fish.exitCurve, progress, fish.phaseTime, 0.12)
          if (progress >= 1) {
            fish.phase = 'done'
            fish.group.visible = false
            fish.group.scale.setScalar(1)
          }
        }
      }

      if (fishEntries.every((fish) => fish.phase === 'done')) {
        pouring = false
        displayStatus = 'done'
        renderDisplay()
        currentHandlers?.onComplete?.(counted)
        currentHandlers = undefined
      }
    }

    const vortexTarget = anySwirling ? 1 : 0
    vortexOpacity += (vortexTarget - vortexOpacity) * Math.min(1, delta * 5)
    swirlMaterial.opacity = vortexOpacity * 0.58
    swirlMesh.visible = vortexOpacity > 0.004
    if (swirlMesh.visible) {
      swirlMesh.rotation.z += delta * 3.2 * (0.4 + vortexOpacity * 0.6)
    }
  }

  // Shadow flags (transparent water and swirl should not cast a shadow)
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
    startPouring,
    update,
    isPouring: () => pouring,
    getCount: () => counted,
  }
}
