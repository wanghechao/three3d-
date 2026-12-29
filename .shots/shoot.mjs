import { spawn } from 'node:child_process'
import { mkdirSync, writeFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const edge = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe'
const outDir = 'C:\\mywork\\.shots'
const port = 9333
const url = 'http://localhost:5173/'
const profile = join(tmpdir(), `edge-cdp-${Date.now()}`)
mkdirSync(outDir, { recursive: true })

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const proc = spawn(
  edge,
  [
    '--headless=new',
    '--disable-gpu',
    '--no-sandbox',
    '--hide-scrollbars',
    `--remote-debugging-port=${port}`,
    `--user-data-dir=${profile}`,
    '--window-size=1440,1000',
    'about:blank',
  ],
  { stdio: 'ignore' },
)

async function getTarget() {
  for (let i = 0; i < 60; i += 1) {
    try {
      const res = await fetch(`http://127.0.0.1:${port}/json/list`)
      const list = await res.json()
      const page = list.find((t) => t.type === 'page')
      if (page) return page.webSocketDebuggerUrl
    } catch {
      /* retry */
    }
    await sleep(250)
  }
  throw new Error('No debug target')
}

const wsUrl = await getTarget()
const ws = new WebSocket(wsUrl)
await new Promise((resolve, reject) => {
  ws.addEventListener('open', resolve, { once: true })
  ws.addEventListener('error', reject, { once: true })
})

let seq = 0
const pending = new Map()
ws.addEventListener('message', (event) => {
  const msg = JSON.parse(event.data)
  if (msg.id && pending.has(msg.id)) {
    const { resolve, reject } = pending.get(msg.id)
    pending.delete(msg.id)
    if (msg.error) reject(new Error(JSON.stringify(msg.error)))
    else resolve(msg.result)
  }
})

function send(method, params = {}) {
  const id = ++seq
  ws.send(JSON.stringify({ id, method, params }))
  return new Promise((resolve, reject) => pending.set(id, { resolve, reject }))
}

async function evaluate(expression) {
  const res = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true })
  return res.result?.value
}

async function shot(name) {
  const { data } = await send('Page.captureScreenshot', { format: 'png' })
  writeFileSync(join(outDir, `${name}.png`), Buffer.from(data, 'base64'))
}

async function waitReady() {
  for (let i = 0; i < 80; i += 1) {
    const state = await evaluate('document.readyState')
    if (state === 'complete') break
    await sleep(150)
  }
  await sleep(3000)
}

async function setViewport(width, height, mobile) {
  await send('Emulation.setDeviceMetricsOverride', {
    width,
    height,
    deviceScaleFactor: 1,
    mobile,
  })
}

await send('Page.enable')
await send('Runtime.enable')
await send('Emulation.setEmulatedMedia', {
  features: [{ name: 'prefers-reduced-motion', value: 'reduce' }],
})

async function captureSet(prefix, width, height, mobile) {
  await setViewport(width, height, mobile)
  await send('Page.navigate', { url })
  await waitReady()

  const metrics = await evaluate(`(() => {
    const rect = (sel) => {
      const el = document.querySelector(sel)
      if (!el) return null
      const r = el.getBoundingClientRect()
      return { top: Math.round(r.top + window.scrollY), height: Math.round(r.height) }
    }
    return {
      docHeight: document.documentElement.scrollHeight,
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
      showcase: rect('#showcase'),
      index: rect('#index'),
      colophon: rect('#colophon'),
      footer: rect('.footer'),
      ticker: rect('.ticker'),
      stage: rect('.stage'),
      heroTitle: rect('.hero-title'),
    }
  })()`)
  console.log(prefix, JSON.stringify(metrics))

  await shot(`${prefix}-00-top`)

  const targets = [
    ['showcase', Math.max(0, (metrics.showcase?.top ?? 0) - 84)],
    ['index', Math.max(0, (metrics.index?.top ?? 0) - 84)],
    ['colophon', Math.max(0, (metrics.colophon?.top ?? 0) - 84)],
    ['footer', Math.max(0, metrics.docHeight - height)],
  ]
  for (const [name, y] of targets) {
    await evaluate(`window.scrollTo(0, ${y})`)
    await sleep(900)
    await shot(`${prefix}-${name}`)
  }

  // 回到顶部，输出整页长图
  await evaluate('window.scrollTo(0, 0)')
  await sleep(600)
  const full = await send('Page.captureScreenshot', {
    format: 'png',
    captureBeyondViewport: true,
    clip: { x: 0, y: 0, width, height: metrics.docHeight, scale: 1 },
  })
  writeFileSync(join(outDir, `${prefix}-full.png`), Buffer.from(full.data, 'base64'))
}

await captureSet('d', 1440, 1000, false)
await captureSet('m', 390, 844, true)
await captureSet('t', 900, 1000, false)

ws.close()
proc.kill()
await sleep(500)
try {
  rmSync(profile, { recursive: true, force: true })
} catch {
  /* ignore */
}
console.log('done')
process.exit(0)
