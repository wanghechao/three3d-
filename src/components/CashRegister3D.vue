<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import {
  ACESFilmicToneMapping,
  AmbientLight,
  DirectionalLight,
  Mesh,
  PCFSoftShadowMap,
  PerspectiveCamera,
  PlaneGeometry,
  PMREMGenerator,
  Raycaster,
  Scene,
  ShadowMaterial,
  SRGBColorSpace,
  Texture,
  Vector2,
  Vector3,
  WebGLRenderer,
} from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { createCashRegister, type CashRegisterModel } from '@/three/cashRegister'
import {
  INITIAL_REGISTER_STATE,
  getInteractionHint,
  pressRegisterKey,
  type RegisterState,
} from '@/utils/keypad'
import { handleSceneWheel } from '@/utils/wheel'

const containerRef = ref<HTMLDivElement | null>(null)
const canvasRef = ref<HTMLCanvasElement | null>(null)
const isReady = ref(false)
const errorMessage = ref('')
const autoRotate = ref(true)
const scanning = ref(false)
const hint = ref(getInteractionHint(INITIAL_REGISTER_STATE))

const VIEW_TARGET = new Vector3(0, 1.58, 0)
const VIEW_DIRECTION = new Vector3(0.64, 0.36, 0.74).normalize()

let renderer: WebGLRenderer | null = null
let scene: Scene | null = null
let camera: PerspectiveCamera | null = null
let controls: OrbitControls | null = null
let resizeObserver: ResizeObserver | null = null
let environmentTexture: Texture | null = null
let registerModel: CashRegisterModel | null = null
let raycaster: Raycaster | null = null
let registerState: RegisterState = { ...INITIAL_REGISTER_STATE }
let pointerDownPosition: { x: number; y: number } | null = null
let userInteracted = false

const pointer = new Vector2()

function getFitDistance(aspect: number): number {
  return Math.min(21, Math.max(12, 12.2 / aspect))
}

function applyCameraFit(): void {
  if (!camera || !controls || !containerRef.value) return

  const width = Math.max(containerRef.value.clientWidth, 1)
  const height = Math.max(containerRef.value.clientHeight, 1)
  const distance = getFitDistance(width / height)

  camera.position.copy(VIEW_TARGET).addScaledVector(VIEW_DIRECTION, distance)
  controls.target.copy(VIEW_TARGET)
  controls.update()
}

function handleControlStart(): void {
  userInteracted = true
  if (autoRotate.value) {
    autoRotate.value = false
  }
}

function updateSize(): void {
  if (!renderer || !camera || !containerRef.value) return

  const width = Math.max(containerRef.value.clientWidth, 1)
  const height = Math.max(containerRef.value.clientHeight, 1)

  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
  renderer.setSize(width, height, false)
  camera.aspect = width / height
  camera.updateProjectionMatrix()

  if (controls && !userInteracted) {
    applyCameraFit()
  }
}

function resetView(): void {
  userInteracted = false
  applyCameraFit()
}

function handleScan(): void {
  if (scanning.value || !registerModel) return

  autoRotate.value = false
  scanning.value = true
  hint.value = '正在扫货 · 扫码枪扫描易拉罐…'
  const started = registerModel.startScan({
    onComplete: () => {
      scanning.value = false
      hint.value = getInteractionHint(registerState)
    },
  })

  if (!started) {
    scanning.value = false
    hint.value = getInteractionHint(registerState)
  }
}

function getKeyAtPointer(event: PointerEvent): string | null {
  const canvas = canvasRef.value
  if (!canvas || !camera || !raycaster || !registerModel) return null

  const rect = canvas.getBoundingClientRect()
  pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1
  pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1
  raycaster.setFromCamera(pointer, camera)

  const hit = raycaster.intersectObjects(registerModel.interactiveKeys, false)[0]
  if (!hit) return null

  const label: unknown = hit.object.userData.keyLabel
  return typeof label === 'string' ? label : null
}

function triggerKey(label: string): void {
  if (!registerModel) return

  registerModel.pressKey(label)
  const nextState = pressRegisterKey(registerState, label)
  if (nextState === registerState) return

  registerState = nextState
  registerModel.updateDisplay(registerState)
  hint.value = getInteractionHint(registerState)
}

function handlePointerMove(event: PointerEvent): void {
  const canvas = canvasRef.value
  if (!canvas || pointerDownPosition) return
  if (event.pointerType === 'touch') return

  const label = getKeyAtPointer(event)
  registerModel?.setKeyHover(label)
  canvas.style.cursor = label ? 'pointer' : ''
}

function handlePointerDown(event: PointerEvent): void {
  if (event.button !== 0) return
  pointerDownPosition = { x: event.clientX, y: event.clientY }
}

function handlePointerUp(event: PointerEvent): void {
  if (event.button !== 0 || !pointerDownPosition) return

  const distance = Math.hypot(
    event.clientX - pointerDownPosition.x,
    event.clientY - pointerDownPosition.y,
  )
  pointerDownPosition = null
  if (distance > 6) return

  const label = getKeyAtPointer(event)
  if (label) triggerKey(label)
}

function handlePointerLeave(): void {
  pointerDownPosition = null
  registerModel?.setKeyHover(null)
  const canvas = canvasRef.value
  if (canvas) canvas.style.cursor = ''
}

function handleKeydown(event: KeyboardEvent): void {
  if (event.ctrlKey || event.metaKey || event.altKey) return

  const target = event.target
  if (target instanceof HTMLElement) {
    if (target.isContentEditable) return
    if (['INPUT', 'TEXTAREA', 'SELECT', 'BUTTON'].includes(target.tagName)) return
  }

  let key: string | null = null
  if (/^\d$/.test(event.key)) {
    key = event.key
  } else if (event.key === '.') {
    key = '.'
  } else if (event.key === 'Enter') {
    key = 'ENTER'
  } else if (event.key === 'Escape') {
    key = 'AC'
  }

  if (!key) return
  event.preventDefault()
  triggerKey(key)
}

function disposeScene(): void {
  resizeObserver?.disconnect()
  resizeObserver = null
  scanning.value = false

  controls?.removeEventListener('start', handleControlStart)
  controls?.dispose()
  controls = null

  const canvas = canvasRef.value
  if (canvas) {
    canvas.removeEventListener('pointermove', handlePointerMove)
    canvas.removeEventListener('pointerdown', handlePointerDown)
    canvas.removeEventListener('pointerup', handlePointerUp)
    canvas.removeEventListener('pointerleave', handlePointerLeave)
    canvas.removeEventListener('pointercancel', handlePointerLeave)
    canvas.style.cursor = ''
  }

  registerModel = null
  raycaster = null

  if (scene) {
    scene.traverse((object) => {
      if (!(object instanceof Mesh)) return

      object.geometry.dispose()
      const materials = Array.isArray(object.material) ? object.material : [object.material]
      for (const material of materials) {
        for (const value of Object.values(material)) {
          if (value instanceof Texture) {
            value.dispose()
          }
        }
        material.dispose()
      }
    })
    scene.clear()
    scene = null
  }

  environmentTexture?.dispose()
  environmentTexture = null

  if (renderer) {
    renderer.setAnimationLoop(null)
    renderer.dispose()
    renderer.forceContextLoss()
    renderer = null
  }

  camera = null
  isReady.value = false
}

function initScene(): void {
  const canvas = canvasRef.value
  const container = containerRef.value
  if (!canvas || !container) return

  let activeRenderer: WebGLRenderer
  try {
    activeRenderer = new WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    })
  } catch {
    errorMessage.value = '当前浏览器无法创建 WebGL 环境，请开启硬件加速或更换浏览器。'
    return
  }

  try {
    renderer = activeRenderer
    activeRenderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    activeRenderer.outputColorSpace = SRGBColorSpace
    activeRenderer.toneMapping = ACESFilmicToneMapping
    activeRenderer.toneMappingExposure = 1.03
    activeRenderer.shadowMap.enabled = true
    activeRenderer.shadowMap.type = PCFSoftShadowMap

    const activeScene = new Scene()
    scene = activeScene

    const pmrem = new PMREMGenerator(activeRenderer)
    const room = new RoomEnvironment()
    const environmentTarget = pmrem.fromScene(room, 0.04)
    environmentTexture = environmentTarget.texture
    activeScene.environment = environmentTexture
    activeScene.environmentIntensity = 0.45
    room.dispose()
    pmrem.dispose()

    const activeCamera = new PerspectiveCamera(32, 1, 0.1, 100)
    camera = activeCamera

    const orbit = new OrbitControls(activeCamera, canvas)
    controls = orbit
    orbit.enableDamping = true
    orbit.dampingFactor = 0.06
    orbit.enablePan = false
    orbit.minDistance = 7.2
    orbit.maxDistance = 24
    orbit.minPolarAngle = Math.PI * 0.14
    orbit.maxPolarAngle = Math.PI * 0.49
    orbit.autoRotate = autoRotate.value
    orbit.autoRotateSpeed = 0.75
    orbit.addEventListener('start', handleControlStart)
    // 单指上下滑交给页面滚动，横向拖动仍可旋转模型
    canvas.style.touchAction = 'pan-y'

    // Studio lighting
    activeScene.add(new AmbientLight(0xbcd6cf, 0.28))

    const keyLight = new DirectionalLight(0xffe6c4, 2.7)
    keyLight.position.set(6, 9, 8)
    keyLight.castShadow = true
    keyLight.shadow.mapSize.set(2048, 2048)
    keyLight.shadow.camera.near = 1
    keyLight.shadow.camera.far = 30
    keyLight.shadow.camera.left = -7
    keyLight.shadow.camera.right = 7
    keyLight.shadow.camera.top = 8
    keyLight.shadow.camera.bottom = -5
    keyLight.shadow.bias = -0.0004
    keyLight.shadow.normalBias = 0.02
    activeScene.add(keyLight)

    const fillLight = new DirectionalLight(0x9ac6ff, 0.9)
    fillLight.position.set(-7, 4, 6)
    activeScene.add(fillLight)

    const rimLight = new DirectionalLight(0x7df0c4, 1.7)
    rimLight.position.set(-4, 5, -7)
    activeScene.add(rimLight)

    const warmRimLight = new DirectionalLight(0xff9c7a, 0.7)
    warmRimLight.position.set(6, 3, -6)
    activeScene.add(warmRimLight)

    // Model and soft shadow catcher
    const model = createCashRegister(activeRenderer.capabilities.getMaxAnisotropy())
    registerModel = model
    activeScene.add(model.group)

    raycaster = new Raycaster()
    canvas.addEventListener('pointermove', handlePointerMove)
    canvas.addEventListener('pointerdown', handlePointerDown)
    canvas.addEventListener('pointerup', handlePointerUp)
    canvas.addEventListener('pointerleave', handlePointerLeave)
    canvas.addEventListener('pointercancel', handlePointerLeave)

    const ground = new Mesh(new PlaneGeometry(40, 40), new ShadowMaterial({ opacity: 0.34 }))
    ground.rotation.x = -Math.PI / 2
    ground.position.y = -0.265
    ground.receiveShadow = true
    activeScene.add(ground)

    resizeObserver = new ResizeObserver(updateSize)
    resizeObserver.observe(container)
    updateSize()

    activeRenderer.render(activeScene, activeCamera)
    isReady.value = true
    let lastFrameTime = performance.now()
    activeRenderer.setAnimationLoop(() => {
      const now = performance.now()
      const delta = (now - lastFrameTime) / 1000
      lastFrameTime = now
      registerModel?.update(delta)
      orbit.update()
      activeRenderer.render(activeScene, activeCamera)
    })
  } catch {
    disposeScene()
    errorMessage.value = '3D 场景初始化失败，请刷新页面重试。'
  }
}

watch(autoRotate, (value) => {
  if (controls) {
    controls.autoRotate = value
  }
})

onMounted(() => {
  containerRef.value?.addEventListener('wheel', handleSceneWheel, {
    capture: true,
    passive: true,
  })
  initScene()
  window.addEventListener('keydown', handleKeydown)
})

onBeforeUnmount(() => {
  containerRef.value?.removeEventListener('wheel', handleSceneWheel, { capture: true })
  window.removeEventListener('keydown', handleKeydown)
  disposeScene()
})
</script>

<template>
  <div ref="containerRef" class="scene">
    <canvas
      ref="canvasRef"
      class="canvas"
      :class="{ 'is-ready': isReady }"
      role="img"
      aria-label="可旋转查看的 3D 收银机模型"
    ></canvas>

    <p v-if="errorMessage" class="fallback" role="alert">{{ errorMessage }}</p>
    <p v-else-if="!isReady" class="loading">正在加载 3D 模型…</p>

    <div v-if="!errorMessage" class="controls">
      <button
        type="button"
        class="control scan"
        :disabled="scanning"
        :aria-busy="scanning"
        @click="handleScan"
      >
        {{ scanning ? '扫货中…' : '扫货' }}
      </button>
      <button
        type="button"
        class="control"
        :class="{ 'is-active': autoRotate }"
        :aria-pressed="autoRotate"
        @click="autoRotate = !autoRotate"
      >
        <span class="control-dot" aria-hidden="true"></span>
        {{ autoRotate ? '自动旋转中' : '自动旋转' }}
      </button>
      <button type="button" class="control" @click="resetView">重置视角</button>
    </div>

    <p class="hint" aria-live="polite">{{ hint }}</p>
  </div>
</template>

<style scoped>
.scene {
  position: relative;
  width: 100%;
  height: 100%;
  min-height: 360px;
  overflow: hidden;
  border-radius: inherit;
}

.canvas {
  display: block;
  width: 100%;
  height: 100%;
  cursor: grab;
  opacity: 0;
  touch-action: pan-y;
  transition: opacity 0.6s ease;
}

.canvas.is-ready {
  opacity: 1;
}

.canvas:active {
  cursor: grabbing;
}

.loading,
.fallback {
  position: absolute;
  inset: 0;
  display: grid;
  place-items: center;
  padding: 24px;
  margin: 0;
  font-size: 13px;
  line-height: 1.7;
  color: rgb(240 236 223 / 58%);
  text-align: center;
  letter-spacing: 0.06em;
}

.controls {
  position: absolute;
  right: 20px;
  bottom: 20px;
  display: flex;
  gap: 8px;
}

.control {
  display: inline-flex;
  gap: 8px;
  align-items: center;
  padding: 9px 14px;
  font: inherit;
  font-size: 12px;
  white-space: nowrap;
  color: rgb(240 236 223 / 82%);
  cursor: pointer;
  background: rgb(8 24 23 / 58%);
  border: 1px solid rgb(255 255 255 / 12%);
  border-radius: 999px;
  backdrop-filter: blur(10px);
  transition:
    color 0.2s ease,
    background-color 0.2s ease,
    border-color 0.2s ease;
}

.control:hover {
  color: #f4efe3;
  background: rgb(20 48 44 / 82%);
  border-color: rgb(255 255 255 / 22%);
}

.control.scan,
.control.scan:hover {
  font-weight: 600;
  color: #22120c;
  background: #ff8868;
  border-color: transparent;
}

.control.scan:disabled {
  cursor: default;
  opacity: 0.7;
}

.control.scan:hover:not(:disabled) {
  background: #ffa184;
}

.control:focus-visible {
  outline: 2px solid #8ff0c8;
  outline-offset: 3px;
}

.control-dot {
  width: 6px;
  height: 6px;
  background: rgb(240 236 223 / 35%);
  border-radius: 50%;
  transition:
    background-color 0.2s ease,
    box-shadow 0.2s ease;
}

.control.is-active .control-dot {
  background: #8ff0c8;
  box-shadow: 0 0 0 4px rgb(143 240 200 / 16%);
}

.hint {
  position: absolute;
  bottom: 20px;
  left: 20px;
  max-width: calc(100% - 340px);
  padding: 7px 11px;
  margin: 0;
  overflow: hidden;
  font-size: 11px;
  line-height: 1.5;
  color: rgb(240 236 223 / 65%);
  text-overflow: ellipsis;
  white-space: nowrap;
  letter-spacing: 0.04em;
  pointer-events: none;
  background: rgb(8 24 23 / 48%);
  border: 1px solid rgb(255 255 255 / 8%);
  border-radius: 999px;
  backdrop-filter: blur(8px);
}

@media (width <= 560px) {
  .hint {
    right: auto;
    bottom: 64px;
    left: 50%;
    width: max-content;
    max-width: calc(100% - 32px);
    text-align: center;
    white-space: normal;
    transform: translateX(-50%);
  }

  .controls {
    right: auto;
    bottom: 16px;
    left: 50%;
    flex-wrap: nowrap;
    justify-content: center;
    width: max-content;
    max-width: calc(100% - 24px);
    transform: translateX(-50%);
  }
}
</style>
