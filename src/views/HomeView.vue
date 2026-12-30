<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import CashRegister3D from '@/components/CashRegister3D.vue'
import FishCounter3D from '@/components/FishCounter3D.vue'
import ProjectCover from '@/components/ProjectCover.vue'
import { useSectionPager } from '@/composables/useSectionPager'
import { vReveal } from '@/directives/reveal'
import {
  isInteractive,
  projects,
  type InteractiveProject,
  type InteractiveProjectKey,
  type Project,
} from '@/data/projects'

const tickerBase = [
  'SELECTED WORKS',
  '程序化建模',
  'THREE.JS',
  '可交互 3D',
  'VUE 3',
  'TYPESCRIPT',
  '前端工程化',
  '2026',
]
const tickerItems = [...tickerBase, ...tickerBase]

const showcaseProjects = computed(() => projects.filter(isInteractive))
const featuredTabs = computed(() =>
  showcaseProjects.value.map(({ key, index, title }) => ({ key, index, title })),
)

const showcaseRef = ref<HTMLElement | null>(null)
const indexRef = ref<HTMLElement | null>(null)
const colophonRef = ref<HTMLElement | null>(null)
const footerRef = ref<HTMLElement | null>(null)

// 从「交互展台」开始按停靠点逐节翻页；作品索引内部恢复原生滚动
useSectionPager([showcaseRef, indexRef, colophonRef, footerRef], { freeScroll: [indexRef] })

const activeModel = ref<InteractiveProjectKey>('fish')
const currentModel = computed<InteractiveProject>(() => {
  const model = showcaseProjects.value.find((project) => project.key === activeModel.value)
  if (!model) {
    throw new Error(`Unknown showcase model: ${activeModel.value}`)
  }
  return model
})

const stats = computed(() => [
  { label: '收录项目', value: projects.length, unit: '件' },
  { label: '可交互 3D 模型', value: showcaseProjects.value.length, unit: '台' },
  { label: '外部模型文件', value: 0, unit: '个' },
])

function formatCount(value: number): string {
  return String(value).padStart(2, '0')
}

function openInShowcase(project: Project): void {
  if (!project.interactive) return
  activeModel.value = project.key
  showcaseRef.value?.scrollIntoView?.({ behavior: 'smooth', block: 'start' })
}

const progress = ref(0)

function updateProgress(): void {
  const scrollable = document.documentElement.scrollHeight - window.innerHeight
  progress.value = scrollable > 0 ? Math.min(Math.max(window.scrollY / scrollable, 0), 1) : 0
}

onMounted(() => {
  updateProgress()
  window.addEventListener('scroll', updateProgress, { passive: true })
  window.addEventListener('resize', updateProgress, { passive: true })
})

onBeforeUnmount(() => {
  window.removeEventListener('scroll', updateProgress)
  window.removeEventListener('resize', updateProgress)
})
</script>

<template>
  <div id="top" class="folio">
    <div class="reading-bar" aria-hidden="true">
      <span :style="{ transform: `scaleX(${progress})` }"></span>
    </div>

    <header class="masthead">
      <div class="masthead-inner">
        <a class="brand" href="#top" aria-label="MYWORK 作品集 · 回到顶部">
          <span class="brand-seal" aria-hidden="true">M</span>
          <span class="brand-name">MYWORK</span>
          <span class="brand-sub">作品集</span>
        </a>

        <nav class="nav" aria-label="章节导航">
          <a class="nav-link" href="#showcase"><span class="nav-no">01</span>交互展台</a>
          <a class="nav-link" href="#index"><span class="nav-no">02</span>作品索引</a>
          <a class="nav-link" href="#colophon"><span class="nav-no">03</span>制作说明</a>
        </nav>

        <span class="issue-tag">ISSUE 01 — 2026</span>
      </div>
    </header>

    <section class="hero" aria-labelledby="hero-title">
      <p class="hero-backdrop" aria-hidden="true">WORKS</p>

      <div class="hero-main">
        <p class="hero-kicker">
          <span class="kicker-rule" aria-hidden="true"></span>
          PORTFOLIO — 个人项目集
        </p>
        <h1 id="hero-title" class="hero-title">
          <span class="title-line"><span class="title-inner">做过的东西，</span></span>
          <span class="title-line">
            <span class="title-inner title-inner-delay">都摆在这儿<i class="title-dot">。</i></span>
          </span>
        </h1>
        <p class="hero-lead">
          从 Three.js
          程序化建模到前端工程化。这里收录了我做过的项目：有的能转一转、点一点、上手把玩，
          有的藏在页面背后，撑着这本作品集本身。
        </p>
        <div class="hero-actions">
          <a class="button button-solid" href="#showcase">
            进入交互展台<span class="button-icon" aria-hidden="true">↘</span>
          </a>
          <a class="button button-ghost" href="#index">浏览作品索引</a>
        </div>
      </div>

      <aside class="toc" aria-label="本期目录">
        <div class="toc-head">
          <span>CONTENTS</span>
          <span>本期目录</span>
        </div>
        <ol class="toc-list">
          <li v-for="project in projects" :key="project.key">
            <a class="toc-row" :href="`#project-${project.key}`">
              <span class="toc-no">{{ project.index }}</span>
              <span class="toc-name">
                {{ project.title }}
                <em>{{ project.titleEn }}</em>
              </span>
              <span class="toc-tag">{{ project.category }}</span>
              <span class="toc-arrow" aria-hidden="true">↘</span>
            </a>
          </li>
        </ol>
        <p class="toc-foot">MYWORK — SELECTED WORKS</p>
      </aside>

      <dl class="hero-stats">
        <div v-for="stat in stats" :key="stat.label" class="stat">
          <dt>{{ stat.label }}</dt>
          <dd>
            {{ formatCount(stat.value) }}<small>{{ stat.unit }}</small>
          </dd>
        </div>
      </dl>
    </section>

    <div class="ticker" aria-hidden="true">
      <div class="ticker-track">
        <div v-for="group in 2" :key="group" class="ticker-group">
          <template v-for="item in tickerItems" :key="`${group}-${item}`">
            <span class="ticker-item">{{ item }}</span>
            <span class="ticker-star">✦</span>
          </template>
        </div>
      </div>
    </div>

    <div class="showcase-band">
      <section
        id="showcase"
        ref="showcaseRef"
        class="section showcase"
        aria-labelledby="showcase-title"
      >
        <header class="section-head">
          <div>
            <p class="section-kicker">Interactive Showcase</p>
            <h2 id="showcase-title" class="section-title">
              <span class="section-no">01</span>交互展台
            </h2>
          </div>
          <p class="section-note">
            两台可以上手把玩的 3D 机器。拖动旋转，按住 Ctrl 滚轮缩放，或者按下按钮，看它们动起来。
          </p>
        </header>

        <div class="spread">
          <div class="stage" :class="`is-${activeModel}`">
            <div class="stage-meta" aria-hidden="true">
              <span>FIG. {{ currentModel.index }}</span>
              <span>{{ currentModel.meta }}</span>
            </div>
            <FishCounter3D v-if="activeModel === 'fish'" />
            <CashRegister3D v-else />
          </div>

          <aside class="copy">
            <div class="switcher" role="group" aria-label="切换 3D 模型">
              <button
                v-for="tab in featuredTabs"
                :key="tab.key"
                type="button"
                class="switch-button"
                :class="{ 'is-active': activeModel === tab.key }"
                :aria-pressed="activeModel === tab.key"
                @click="activeModel = tab.key"
              >
                <span class="switch-index">{{ tab.index }}</span>
                {{ tab.title }}
              </button>
            </div>

            <p class="eyebrow">Model {{ currentModel.index }} — {{ currentModel.category }}</p>
            <h3 class="model-title">
              {{ currentModel.title }}
              <span class="model-title-en">{{ currentModel.titleEn }}</span>
            </h3>
            <p class="lead">{{ currentModel.lead }}</p>

            <dl class="highlights">
              <div v-for="item in currentModel.highlights" :key="item.label" class="highlight">
                <dt>{{ item.label }}</dt>
                <dd>{{ item.value }}</dd>
              </div>
            </dl>

            <p class="tip">{{ currentModel.tip }}</p>

            <ul class="chips" aria-label="技术关键词">
              <li v-for="item in currentModel.stack" :key="item" class="chip">{{ item }}</li>
            </ul>
          </aside>
        </div>
      </section>
    </div>

    <section id="index" ref="indexRef" class="section archive" aria-labelledby="archive-title">
      <header class="section-head">
        <div>
          <p class="section-kicker">Project Index</p>
          <h2 id="archive-title" class="section-title">
            <span class="section-no">02</span>作品索引
          </h2>
        </div>
        <p class="section-note">
          按条目翻阅。前两件可以直接进入展台动手玩，第三件就是你现在看到的这一页。
        </p>
      </header>

      <div class="archive-grid">
        <article
          v-for="(project, i) in projects"
          :id="`project-${project.key}`"
          :key="project.key"
          v-reveal="i * 90"
          class="project-card"
          :class="[`is-${project.key}`, { 'is-wide': !project.interactive }]"
        >
          <div class="card-visual">
            <ProjectCover class="card-media" :variant="project.cover" />
            <span class="card-no">No. {{ project.index }}</span>
          </div>

          <div class="card-content">
            <p class="card-meta">
              <span class="card-cat">{{ project.category }}</span>
              <span>{{ project.meta }}</span>
            </p>
            <h3 class="card-title">
              {{ project.title }}
              <em>{{ project.titleEn }}</em>
            </h3>
            <p class="card-summary">{{ project.summary }}</p>
            <ul class="card-stack" aria-label="技术栈">
              <li v-for="item in project.stack" :key="item">{{ item }}</li>
            </ul>
            <div class="card-foot">
              <button
                v-if="project.interactive"
                type="button"
                class="card-action"
                @click="openInShowcase(project)"
              >
                进入 3D 展台
                <span class="card-action-icon" aria-hidden="true">↗</span>
              </button>
              <span v-else class="card-mark">
                <span class="card-mark-dot" aria-hidden="true"></span>
                你正在浏览的页面
              </span>
            </div>
          </div>
        </article>
      </div>
    </section>

    <section
      id="colophon"
      ref="colophonRef"
      class="section colophon"
      aria-labelledby="colophon-title"
    >
      <header class="section-head">
        <div>
          <p class="section-kicker">Colophon</p>
          <h2 id="colophon-title" class="section-title">
            <span class="section-no">03</span>制作说明
          </h2>
        </div>
        <p class="section-note">
          关于这本作品集本身：它是怎么写出来的，又是怎么被检查、测试和构建的。
        </p>
      </header>

      <div class="colophon-grid">
        <div v-reveal class="colophon-lead">
          <p class="colophon-quote">
            不加载任何外部模型文件，<br />
            <span class="quote-accent">每一颗螺丝</span>都由代码生成。
          </p>
          <p class="colophon-text">
            两个 3D 场景全部由 Three.js 几何体与 Canvas 贴图程序化搭建；页面使用 Vue 3 与 TypeScript
            编写、Vite 构建。从排版、动效到工程化配置，这本作品集本身就是列表里的第三个项目。
          </p>
        </div>

        <dl v-reveal="120" class="ledger">
          <div class="ledger-row">
            <dt>页面框架</dt>
            <dd>Vue 3 · TypeScript</dd>
          </div>
          <div class="ledger-row">
            <dt>构建工具</dt>
            <dd>Vite</dd>
          </div>
          <div class="ledger-row">
            <dt>3D 引擎</dt>
            <dd>Three.js · WebGL</dd>
          </div>
          <div class="ledger-row">
            <dt>质量把关</dt>
            <dd>ESLint · Prettier · Stylelint</dd>
          </div>
          <div class="ledger-row">
            <dt>测试与集成</dt>
            <dd>Vitest · Husky · GitHub Actions</dd>
          </div>
          <div class="ledger-row">
            <dt>视觉与排版</dt>
            <dd>手写 CSS · 衬线排版</dd>
          </div>
        </dl>
      </div>
    </section>

    <footer ref="footerRef" class="footer">
      <div class="footer-inner">
        <p class="footer-kicker">Thanks for scrolling</p>
        <p class="footer-word" aria-hidden="true">MYWORK<span class="footer-dot">.</span></p>
        <div class="footer-row">
          <span>© 2026 MYWORK · 个人作品集</span>
          <span class="footer-built">Vue 3 · Three.js · Vite</span>
          <a class="footer-top" href="#top">
            回到顶部<span class="footer-top-icon" aria-hidden="true">↑</span>
          </a>
        </div>
      </div>
    </footer>
  </div>
</template>

<style scoped>
.folio {
  position: relative;
  min-height: 100vh;
  overflow-x: clip;
  color: var(--ink);
  background: var(--paper);
}

/* 纸张颗粒 */
.folio::after {
  position: fixed;
  inset: 0;
  z-index: 100;
  content: '';
  pointer-events: none;
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='180' height='180'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='180' height='180' filter='url(%23n)'/%3E%3C/svg%3E");
  background-size: 180px 180px;
  mix-blend-mode: multiply;
  opacity: 0.16;
}

.reading-bar {
  position: fixed;
  top: 0;
  left: 0;
  z-index: 120;
  width: 100%;
  height: 2px;
  pointer-events: none;
}

.reading-bar span {
  display: block;
  width: 100%;
  height: 100%;
  background: var(--vermilion);
  transform-origin: 0 50%;
  will-change: transform;
}

/* ---------- 报头 ---------- */
.masthead {
  position: sticky;
  top: 0;
  z-index: 90;
  background: rgb(242 236 223 / 86%);
  border-bottom: 1px solid var(--rule);
  backdrop-filter: blur(16px) saturate(1.05);
}

.masthead-inner {
  display: flex;
  gap: 24px;
  align-items: center;
  justify-content: space-between;
  max-width: var(--page-max);
  height: 76px;
  padding: 0 var(--page-pad);
  margin: 0 auto;
}

.brand {
  display: inline-flex;
  gap: 10px;
  align-items: center;
  white-space: nowrap;
}

.brand-seal {
  position: relative;
  display: grid;
  place-items: center;
  width: 32px;
  height: 32px;
  font-family: var(--font-latin);
  font-size: 17px;
  font-weight: 700;
  line-height: 1;
  color: var(--cream);
  background: var(--ink);
  border-radius: 9px;
}

.brand-seal::after {
  position: absolute;
  top: -3px;
  right: -3px;
  width: 8px;
  height: 8px;
  content: '';
  background: var(--vermilion);
  border: 2px solid var(--paper);
  border-radius: 50%;
}

.brand-name {
  font-size: 13px;
  font-weight: 700;
  letter-spacing: 0.22em;
}

.brand-sub {
  padding-left: 10px;
  margin-left: 2px;
  font-size: 11px;
  color: var(--muted);
  letter-spacing: 0.22em;
  border-left: 1px solid var(--rule-strong);
}

.nav {
  display: flex;
  gap: clamp(18px, 2.6vw, 40px);
}

.nav-link {
  position: relative;
  padding: 6px 0;
  font-size: 13px;
  color: var(--ink-soft);
  letter-spacing: 0.03em;
  transition: color 0.2s ease;
}

.nav-link::after {
  position: absolute;
  right: 0;
  bottom: 0;
  left: 0;
  height: 1px;
  content: '';
  background: var(--vermilion);
  transform: scaleX(0);
  transform-origin: 100% 50%;
  transition: transform 0.35s cubic-bezier(0.22, 1, 0.36, 1);
}

.nav-link:hover {
  color: var(--vermilion);
}

.nav-link:hover::after {
  transform: scaleX(1);
  transform-origin: 0 50%;
}

.nav-no {
  margin-right: 6px;
  font-family: var(--font-mono);
  font-size: 10px;
  color: var(--faint);
  letter-spacing: 0;
}

.issue-tag {
  padding: 6px 12px;
  font-family: var(--font-mono);
  font-size: 10px;
  color: var(--muted);
  letter-spacing: 0.16em;
  white-space: nowrap;
  border: 1px solid var(--rule-strong);
  border-radius: 999px;
}

/* ---------- 首屏 ---------- */
.hero {
  position: relative;
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(300px, 372px);
  grid-template-rows: 1fr auto;
  column-gap: clamp(36px, 5vw, 88px);
  width: 100%;
  max-width: var(--page-max);
  min-height: calc(100svh - 76px);
  padding: clamp(48px, 7vh, 88px) var(--page-pad) 0;
  margin: 0 auto;
  overflow: hidden;
}

.hero-backdrop {
  position: absolute;
  right: -0.06em;
  bottom: 92px;
  z-index: 0;
  font-family: var(--font-latin);
  font-size: clamp(120px, 21vw, 320px);
  font-weight: 700;
  font-style: italic;
  line-height: 0.72;
  color: transparent;
  letter-spacing: -0.04em;
  user-select: none;
  -webkit-text-stroke: 1px rgb(20 19 15 / 9%);
  pointer-events: none;
}

.hero-main {
  position: relative;
  z-index: 1;
  grid-column: 1;
  grid-row: 1;
  align-self: center;
  padding-bottom: clamp(24px, 4vh, 48px);
}

.hero-kicker {
  display: flex;
  gap: 14px;
  align-items: center;
  font-family: var(--font-mono);
  font-size: 11px;
  font-weight: 500;
  color: var(--vermilion);
  letter-spacing: 0.2em;
  animation: fade-up 0.8s cubic-bezier(0.22, 1, 0.36, 1) both;
}

.kicker-rule {
  width: 32px;
  height: 1px;
  background: currentcolor;
}

.hero-title {
  margin-top: clamp(20px, 3vw, 34px);
  font-family: var(--font-serif);
  font-size: clamp(54px, 8.2vw, 118px);
  font-weight: 700;
  line-height: 1.08;
  letter-spacing: -0.045em;
}

.title-line {
  display: block;
  padding-bottom: 0.06em;
  margin-bottom: -0.06em;
  overflow: hidden;
}

.title-line:nth-child(2) {
  padding-left: 0.56em;
}

.title-inner {
  display: inline-block;
  animation: title-rise 1s cubic-bezier(0.22, 1, 0.36, 1) 0.08s both;
}

.title-inner-delay {
  animation-delay: 0.2s;
}

.title-dot {
  font-style: normal;
  color: var(--vermilion);
}

.hero-lead {
  max-width: 33em;
  margin-top: clamp(22px, 2.6vw, 34px);
  font-size: clamp(14px, 1.1vw, 16px);
  line-height: 1.95;
  color: var(--ink-soft);
  animation: fade-up 0.9s cubic-bezier(0.22, 1, 0.36, 1) 0.34s both;
}

.hero-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  margin-top: clamp(26px, 3vw, 40px);
  animation: fade-up 0.9s cubic-bezier(0.22, 1, 0.36, 1) 0.46s both;
}

.button {
  display: inline-flex;
  gap: 10px;
  align-items: center;
  padding: 13px 22px;
  font-size: 13px;
  font-weight: 600;
  letter-spacing: 0.04em;
  border-radius: 999px;
  transition:
    color 0.25s ease,
    background-color 0.25s ease,
    border-color 0.25s ease,
    transform 0.25s ease;
}

.button-solid {
  color: var(--cream);
  background: var(--ink);
  border: 1px solid var(--ink);
}

.button-solid:hover {
  background: var(--vermilion);
  border-color: var(--vermilion);
  transform: translateY(-2px);
}

.button-icon {
  transition: transform 0.3s ease;
}

.button-solid:hover .button-icon {
  transform: translate(3px, 3px);
}

.button-ghost {
  color: var(--ink);
  background: transparent;
  border: 1px solid var(--rule-strong);
}

.button-ghost:hover {
  background: var(--paper-soft);
  border-color: var(--ink);
  transform: translateY(-2px);
}

/* 本期目录 */
.toc {
  position: relative;
  z-index: 1;
  grid-column: 2;
  grid-row: 1;
  align-self: end;
  padding-bottom: clamp(28px, 4.5vh, 52px);
  animation: fade-up 1s cubic-bezier(0.22, 1, 0.36, 1) 0.3s both;
}

.toc-head {
  display: flex;
  justify-content: space-between;
  padding-bottom: 14px;
  font-family: var(--font-mono);
  font-size: 10px;
  color: var(--muted);
  letter-spacing: 0.18em;
  border-bottom: 1px solid var(--ink);
}

.toc-row {
  display: grid;
  grid-template-columns: 34px minmax(0, 1fr) auto 18px;
  gap: 10px;
  align-items: baseline;
  padding: 17px 2px;
  border-bottom: 1px solid var(--rule);
  transition:
    padding 0.3s cubic-bezier(0.22, 1, 0.36, 1),
    background-color 0.3s ease;
}

.toc-row:hover {
  padding-right: 0;
  padding-left: 10px;
  background: linear-gradient(90deg, rgb(216 72 31 / 7%), transparent);
}

.toc-no {
  font-family: var(--font-latin);
  font-size: 14px;
  font-style: italic;
  color: var(--vermilion);
}

.toc-name {
  display: flex;
  flex-direction: column;
  gap: 3px;
  font-family: var(--font-serif);
  font-size: 20px;
  font-weight: 600;
  line-height: 1.2;
  letter-spacing: -0.01em;
  transition: color 0.25s ease;
}

.toc-row:hover .toc-name {
  color: var(--vermilion);
}

.toc-name em {
  font-family: var(--font-latin);
  font-size: 12px;
  font-style: italic;
  font-weight: 400;
  color: var(--muted);
  letter-spacing: 0;
}

.toc-tag {
  font-size: 11px;
  color: var(--faint);
  white-space: nowrap;
}

.toc-arrow {
  font-size: 13px;
  color: var(--faint);
  transition:
    transform 0.3s ease,
    color 0.3s ease;
}

.toc-row:hover .toc-arrow {
  color: var(--vermilion);
  transform: translate(2px, 2px);
}

.toc-foot {
  margin-top: 14px;
  font-family: var(--font-mono);
  font-size: 9px;
  color: var(--faint);
  letter-spacing: 0.22em;
}

/* 首屏数据 */
.hero-stats {
  position: relative;
  z-index: 1;
  display: flex;
  flex-wrap: wrap;
  grid-column: 1 / -1;
  grid-row: 2;
  gap: 0 clamp(36px, 6vw, 88px);
  padding: 26px 0 clamp(34px, 5vh, 52px);
  margin-top: clamp(36px, 6vh, 64px);
  border-top: 1px solid var(--rule-strong);
  animation: fade-up 1s cubic-bezier(0.22, 1, 0.36, 1) 0.55s both;
}

.stat {
  display: flex;
  gap: 14px;
  align-items: baseline;
}

.stat dt {
  font-size: 12px;
  color: var(--muted);
  letter-spacing: 0.08em;
}

.stat dd {
  display: inline-flex;
  gap: 3px;
  align-items: baseline;
  font-family: var(--font-latin);
  font-size: 40px;
  font-style: italic;
  font-weight: 400;
  line-height: 1;
  color: var(--ink);
}

.stat dd small {
  font-family: var(--font-sans);
  font-size: 11px;
  font-style: normal;
  color: var(--faint);
}

/* ---------- 跑马灯 ---------- */
.ticker {
  position: relative;
  z-index: 3;
  width: 104%;
  margin: 0 -2%;
  overflow: hidden;
  color: var(--cream);
  background: var(--vermilion);
  border-block: 1px solid rgb(20 19 15 / 25%);
  transform: rotate(-1.4deg);
}

.ticker-track {
  display: flex;
  width: max-content;
  animation: marquee 36s linear infinite;
}

.ticker-group {
  display: flex;
  flex: none;
  gap: 28px;
  align-items: center;
  padding: 13px 14px;
}

.ticker-item {
  font-size: 13px;
  font-weight: 700;
  white-space: nowrap;
  letter-spacing: 0.18em;
}

.ticker-star {
  font-size: 10px;
  color: var(--ink);
}

/* ---------- 通用分区 ---------- */
.section {
  width: 100%;
  max-width: var(--page-max);
  padding-right: var(--page-pad);
  padding-left: var(--page-pad);
  margin-right: auto;
  margin-left: auto;
}

.section-head {
  display: flex;
  gap: 32px 48px;
  align-items: flex-end;
  justify-content: space-between;
  padding-top: clamp(20px, 2.4vw, 30px);
  margin-bottom: clamp(36px, 4.6vw, 64px);
  border-top: 1px solid var(--ink);
}

.section-kicker {
  font-family: var(--font-mono);
  font-size: 11px;
  font-weight: 500;
  color: var(--vermilion);
  text-transform: uppercase;
  letter-spacing: 0.2em;
}

.section-title {
  display: flex;
  gap: 14px;
  align-items: baseline;
  margin-top: 12px;
  font-family: var(--font-serif);
  font-size: clamp(38px, 4.6vw, 64px);
  font-weight: 700;
  line-height: 1.05;
  letter-spacing: -0.035em;
}

.section-no {
  font-family: var(--font-latin);
  font-size: 0.5em;
  font-style: italic;
  font-weight: 400;
  color: var(--vermilion);
  letter-spacing: 0;
}

.section-note {
  max-width: 300px;
  padding-bottom: 6px;
  font-size: 13px;
  line-height: 1.85;
  color: var(--muted);
}

/* ---------- 01 交互展台 ---------- */
.showcase-band {
  position: relative;
  z-index: 1;
  padding: clamp(60px, 7.5vw, 104px) 0;
  background: var(--paper-deep);
  border-bottom: 1px solid var(--rule);
}

.showcase {
  padding-top: 0;
  padding-bottom: 0;
}

.spread {
  display: grid;
  grid-template-columns: minmax(0, 1.16fr) minmax(0, 0.84fr);
  gap: clamp(28px, 4vw, 72px);
  align-items: stretch;
}

.stage {
  position: relative;
  height: clamp(480px, 68vh, 720px);
  overflow: hidden;
  isolation: isolate;
  background:
    radial-gradient(ellipse at 50% 46%, rgb(88 170 146 / 20%), transparent 60%),
    linear-gradient(155deg, #10332d 0%, #0a2320 48%, #061715 100%);
  border: 1px solid rgb(255 255 255 / 8%);
  border-radius: 28px;
  box-shadow:
    0 40px 80px -30px rgb(20 30 24 / 55%),
    inset 0 0 90px rgb(0 0 0 / 28%);
}

.stage.is-fish {
  background:
    radial-gradient(ellipse at 50% 46%, rgb(80 150 196 / 22%), transparent 60%),
    linear-gradient(155deg, #0f2f3a 0%, #0a2029 48%, #06151b 100%);
}

.stage::before {
  position: absolute;
  top: 50%;
  left: 50%;
  z-index: -1;
  width: min(72%, 520px);
  aspect-ratio: 1;
  content: '';
  border: 1px solid rgb(143 240 200 / 11%);
  border-radius: 50%;
  transform: translate(-50%, -50%);
  pointer-events: none;
}

.stage::after {
  position: absolute;
  top: 50%;
  left: 50%;
  z-index: -1;
  width: min(104%, 760px);
  aspect-ratio: 1;
  content: '';
  border: 1px dashed rgb(143 240 200 / 9%);
  border-radius: 50%;
  transform: translate(-50%, -50%);
  pointer-events: none;
}

.stage-meta {
  position: absolute;
  top: 22px;
  right: 26px;
  left: 26px;
  z-index: 2;
  display: flex;
  justify-content: space-between;
  font-family: var(--font-mono);
  font-size: 10px;
  color: rgb(240 236 223 / 42%);
  letter-spacing: 0.16em;
  pointer-events: none;
}

.copy {
  display: flex;
  flex-direction: column;
  align-self: center;
  padding: clamp(4px, 1vw, 16px) 0;
}

.switcher {
  display: inline-flex;
  align-self: flex-start;
  gap: 4px;
  padding: 4px;
  margin-bottom: clamp(22px, 2.4vw, 34px);
  background: rgb(20 19 15 / 5%);
  border: 1px solid var(--rule-strong);
  border-radius: 999px;
}

.switch-button {
  display: inline-flex;
  gap: 7px;
  align-items: center;
  padding: 8px 16px;
  font: inherit;
  font-size: 12px;
  color: var(--muted);
  letter-spacing: 0.04em;
  cursor: pointer;
  background: transparent;
  border: 0;
  border-radius: 999px;
  transition:
    color 0.25s ease,
    background-color 0.25s ease;
}

.switch-button:hover {
  color: var(--ink);
}

.switch-button.is-active {
  color: var(--cream);
  background: var(--ink);
}

.switch-index {
  font-family: var(--font-latin);
  font-size: 11px;
  font-style: italic;
  opacity: 0.72;
}

.eyebrow {
  font-family: var(--font-mono);
  font-size: 11px;
  color: var(--vermilion);
  text-transform: uppercase;
  letter-spacing: 0.16em;
}

.model-title {
  display: flex;
  flex-direction: column;
  gap: 10px;
  margin-top: 14px;
  font-family: var(--font-serif);
  font-size: clamp(44px, 4.6vw, 76px);
  font-weight: 700;
  line-height: 1.05;
  letter-spacing: -0.04em;
}

.model-title-en {
  font-family: var(--font-latin);
  font-size: clamp(20px, 1.9vw, 28px);
  font-style: italic;
  font-weight: 400;
  color: var(--vermilion);
  letter-spacing: -0.01em;
}

.lead {
  margin-top: clamp(18px, 2vw, 26px);
  font-size: 15px;
  line-height: 1.9;
  color: var(--ink-soft);
}

.highlights {
  margin-top: clamp(22px, 2.4vw, 32px);
  border-top: 1px solid var(--rule-strong);
}

.highlight {
  display: flex;
  gap: 18px;
  align-items: baseline;
  justify-content: space-between;
  padding: 12px 0;
  border-bottom: 1px solid var(--rule);
}

.highlight dt {
  flex: none;
  font-size: 12px;
  color: var(--muted);
  letter-spacing: 0.08em;
}

.highlight dd {
  font-size: 13px;
  font-weight: 600;
  color: var(--ink);
  text-align: right;
  letter-spacing: 0.01em;
}

.tip {
  display: flex;
  gap: 10px;
  align-items: flex-start;
  margin-top: 20px;
  font-size: 12px;
  line-height: 1.75;
  color: var(--muted);
}

.tip::before {
  flex: none;
  width: 6px;
  height: 6px;
  margin-top: 7px;
  content: '';
  background: var(--vermilion);
  border-radius: 50%;
  box-shadow: 0 0 0 4px rgb(216 72 31 / 12%);
}

.chips {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 22px;
}

.chip {
  padding: 5px 11px;
  font-family: var(--font-mono);
  font-size: 10px;
  color: var(--ink-soft);
  letter-spacing: 0.06em;
  background: rgb(250 245 233 / 70%);
  border: 1px solid var(--rule-strong);
  border-radius: 999px;
}

/* ---------- 02 作品索引 ---------- */
.archive {
  padding-top: clamp(64px, 8vw, 112px);
  padding-bottom: clamp(24px, 3vw, 40px);
}

.archive-grid {
  display: grid;
  grid-template-columns: repeat(12, minmax(0, 1fr));
  gap: clamp(56px, 7vw, 104px) clamp(20px, 2.4vw, 36px);
}

.project-card {
  position: relative;
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.project-card.is-fish {
  grid-column: 1 / span 7;
}

.project-card.is-cash {
  grid-column: 8 / span 5;
  margin-top: clamp(56px, 7vw, 112px);
}

.project-card.is-folio {
  display: grid;
  grid-column: 3 / span 10;
  grid-template-columns: minmax(0, 1.02fr) minmax(0, 0.98fr);
  column-gap: clamp(28px, 4vw, 64px);
  align-items: stretch;
}

.card-visual {
  position: relative;
  aspect-ratio: 4 / 3;
  overflow: hidden;
  cursor: default;
  background: var(--ink);
  border-radius: var(--radius-card);
  box-shadow: 0 24px 50px -26px rgb(40 28 12 / 45%);
}

.is-wide .card-visual {
  height: 100%;
  min-height: 420px;
  aspect-ratio: auto;
}

.card-media {
  transition: transform 0.9s cubic-bezier(0.22, 1, 0.36, 1);
}

.project-card:hover .card-media {
  transform: scale(1.045);
}

.card-no {
  position: absolute;
  top: 16px;
  left: 16px;
  z-index: 2;
  padding: 5px 10px;
  font-family: var(--font-mono);
  font-size: 10px;
  color: var(--cream);
  letter-spacing: 0.12em;
  background: rgb(12 20 18 / 55%);
  border: 1px solid rgb(255 255 255 / 16%);
  border-radius: 999px;
  backdrop-filter: blur(8px);
}

.card-content {
  display: flex;
  flex: 1;
  flex-direction: column;
  padding-top: 22px;
}

.is-wide .card-content {
  justify-content: center;
  padding-top: 0;
}

.card-meta {
  display: flex;
  gap: 16px;
  justify-content: space-between;
  font-family: var(--font-mono);
  font-size: 10px;
  color: var(--muted);
  text-transform: uppercase;
  letter-spacing: 0.14em;
}

.card-cat {
  color: var(--vermilion);
}

.card-title {
  display: flex;
  flex-direction: column;
  gap: 6px;
  margin-top: 14px;
  font-family: var(--font-serif);
  font-size: clamp(30px, 3.1vw, 46px);
  font-weight: 700;
  line-height: 1.08;
  color: var(--ink);
  letter-spacing: -0.035em;
  transition: color 0.3s ease;
}

.project-card:hover .card-title {
  color: var(--vermilion);
}

.card-title em {
  font-family: var(--font-latin);
  font-size: 0.5em;
  font-style: italic;
  font-weight: 400;
  color: var(--muted);
  letter-spacing: 0;
  transition: color 0.3s ease;
}

.card-summary {
  max-width: 36em;
  margin-top: 14px;
  font-size: 14px;
  line-height: 1.9;
  color: var(--ink-soft);
}

.card-stack {
  display: flex;
  flex-wrap: wrap;
  gap: 7px;
  margin-top: 18px;
}

.card-stack li {
  padding: 4px 10px;
  font-family: var(--font-mono);
  font-size: 10px;
  color: var(--muted);
  letter-spacing: 0.05em;
  border: 1px solid var(--rule-strong);
  border-radius: 999px;
}

.card-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding-top: 18px;
  margin-top: 24px;
  border-top: 1px solid var(--rule);
}

.card-action {
  display: inline-flex;
  gap: 12px;
  align-items: center;
  padding: 0;
  font: inherit;
  font-size: 13px;
  font-weight: 600;
  color: var(--ink);
  letter-spacing: 0.04em;
  cursor: pointer;
  background: transparent;
  border: 0;
  transition: color 0.25s ease;
}

.card-action:hover {
  color: var(--vermilion);
}

.card-action-icon {
  display: grid;
  place-items: center;
  width: 32px;
  height: 32px;
  font-size: 14px;
  color: var(--cream);
  background: var(--ink);
  border-radius: 50%;
  transition:
    background-color 0.3s ease,
    transform 0.3s cubic-bezier(0.22, 1, 0.36, 1);
}

.card-action:hover .card-action-icon {
  background: var(--vermilion);
  transform: rotate(45deg);
}

.card-mark {
  display: inline-flex;
  gap: 8px;
  align-items: center;
  font-size: 12px;
  color: var(--muted);
  letter-spacing: 0.06em;
}

.card-mark-dot {
  width: 6px;
  height: 6px;
  background: var(--vermilion);
  border-radius: 50%;
  animation: pulse-dot 2.2s ease-in-out infinite;
}

/* ---------- 03 制作说明 ---------- */
.colophon {
  padding-top: clamp(56px, 7vw, 96px);
  padding-bottom: clamp(88px, 10vw, 144px);
}

.colophon-grid {
  display: grid;
  grid-template-columns: minmax(0, 1.05fr) minmax(0, 0.95fr);
  gap: clamp(36px, 5vw, 88px);
  align-items: start;
}

.colophon-quote {
  font-family: var(--font-serif);
  font-size: clamp(30px, 3.4vw, 52px);
  font-weight: 700;
  line-height: 1.38;
  letter-spacing: -0.03em;
}

.quote-accent {
  color: var(--vermilion);
}

.colophon-text {
  max-width: 34em;
  margin-top: clamp(22px, 2.6vw, 36px);
  font-size: 14px;
  line-height: 1.95;
  color: var(--ink-soft);
}

.ledger {
  padding-left: clamp(28px, 4vw, 64px);
  border-left: 1px solid var(--rule-strong);
}

.ledger-row {
  display: flex;
  gap: 18px;
  align-items: baseline;
  padding: 16px 0;
  border-bottom: 1px solid var(--rule);
}

.ledger-row:first-child {
  border-top: 1px solid var(--rule);
}

.ledger dt {
  display: flex;
  flex: 1;
  gap: 14px;
  align-items: baseline;
  font-size: 12px;
  color: var(--muted);
  letter-spacing: 0.08em;
  white-space: nowrap;
}

.ledger dt::after {
  flex: 1;
  height: 1px;
  content: '';
  background: repeating-linear-gradient(
    90deg,
    var(--rule-strong) 0,
    var(--rule-strong) 2px,
    transparent 2px,
    transparent 6px
  );
  transform: translateY(-3px);
}

.ledger dd {
  font-family: var(--font-mono);
  font-size: 12px;
  color: var(--ink);
  text-align: right;
  letter-spacing: 0.02em;
}

/* ---------- 页脚 ---------- */
.footer {
  position: relative;
  z-index: 1;
  color: var(--cream);
  background: var(--ink);
}

.footer-inner {
  max-width: var(--page-max);
  padding: clamp(52px, 6vw, 84px) var(--page-pad) clamp(24px, 3vw, 36px);
  margin: 0 auto;
}

.footer-kicker {
  font-family: var(--font-mono);
  font-size: 10px;
  color: rgb(247 241 227 / 45%);
  text-transform: uppercase;
  letter-spacing: 0.24em;
}

.footer-word {
  margin-top: clamp(14px, 2vw, 26px);
  font-family: var(--font-serif);
  font-size: clamp(72px, 16.5vw, 236px);
  font-weight: 700;
  line-height: 0.86;
  color: var(--cream);
  letter-spacing: -0.055em;
}

.footer-dot {
  color: var(--vermilion);
}

.footer-row {
  display: flex;
  flex-wrap: wrap;
  gap: 12px 28px;
  align-items: center;
  justify-content: space-between;
  padding-top: clamp(22px, 2.6vw, 32px);
  margin-top: clamp(32px, 4vw, 56px);
  font-family: var(--font-mono);
  font-size: 11px;
  color: rgb(247 241 227 / 52%);
  letter-spacing: 0.06em;
  border-top: 1px solid rgb(247 241 227 / 16%);
}

.footer-top {
  display: inline-flex;
  gap: 8px;
  align-items: center;
  color: var(--cream);
  transition: color 0.2s ease;
}

.footer-top:hover {
  color: var(--vermilion);
}

.footer-top-icon {
  transition: transform 0.3s ease;
}

.footer-top:hover .footer-top-icon {
  transform: translateY(-3px);
}

/* ---------- 动效 ---------- */
@keyframes title-rise {
  from {
    opacity: 0;
    transform: translateY(108%) rotate(2deg);
  }

  to {
    opacity: 1;
    transform: translateY(0) rotate(0deg);
  }
}

@keyframes fade-up {
  from {
    opacity: 0;
    transform: translateY(18px);
  }

  to {
    opacity: 1;
    transform: translateY(0);
  }
}

@keyframes marquee {
  to {
    transform: translateX(-50%);
  }
}

@keyframes pulse-dot {
  0%,
  100% {
    box-shadow: 0 0 0 0 rgb(216 72 31 / 45%);
  }

  50% {
    box-shadow: 0 0 0 5px rgb(216 72 31 / 0%);
  }
}

/* ---------- 响应式 ---------- */
@media (width <= 1024px) {
  .hero {
    grid-template-columns: 1fr;
    grid-template-rows: auto auto auto;
    min-height: 0;
    padding-top: clamp(48px, 8vh, 80px);
  }

  .hero-main {
    grid-column: 1;
    grid-row: 1;
    align-self: start;
    padding-bottom: 0;
  }

  .hero-title {
    font-size: clamp(56px, 11vw, 100px);
  }

  .toc {
    grid-column: 1;
    grid-row: 2;
    align-self: start;
    max-width: 520px;
    padding-bottom: 0;
    margin-top: clamp(36px, 6vw, 56px);
  }

  .hero-stats {
    grid-column: 1;
    grid-row: 3;
    margin-top: clamp(36px, 6vw, 56px);
  }

  .spread {
    grid-template-columns: 1fr;
    gap: 32px;
  }

  .stage {
    height: clamp(440px, 62vh, 620px);
  }

  .copy {
    max-width: 640px;
  }

  .archive-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .project-card.is-fish,
  .project-card.is-cash {
    grid-column: auto;
    margin-top: 0;
  }

  .project-card.is-cash {
    margin-top: 56px;
  }

  .project-card.is-folio {
    display: flex;
    grid-column: 1 / -1;
    flex-direction: column;
    gap: 22px;
  }

  .is-wide .card-visual {
    height: auto;
    min-height: 0;
    aspect-ratio: 16 / 8;
  }

  .is-wide .card-content {
    padding-top: 0;
  }

  .colophon-grid {
    grid-template-columns: 1fr;
    gap: 36px;
  }

  .ledger {
    padding-left: 0;
    border-left: 0;
  }
}

@media (width <= 820px) {
  .nav {
    display: none;
  }
}

@media (width <= 720px) {
  .masthead-inner {
    height: 64px;
  }

  .issue-tag {
    display: none;
  }

  .hero-title {
    font-size: clamp(42px, 12.2vw, 76px);
    line-height: 1.12;
  }

  .title-line:nth-child(2) {
    padding-left: 0;
  }

  .hero-backdrop {
    display: none;
  }

  .archive-grid {
    grid-template-columns: 1fr;
    row-gap: 48px;
  }

  .project-card.is-cash {
    margin-top: 0;
  }

  .is-wide .card-visual {
    aspect-ratio: 4 / 3;
  }

  .section-head {
    flex-direction: column;
    gap: 16px;
    align-items: flex-start;
  }

  .section-note {
    max-width: 36em;
    padding-bottom: 0;
  }

  .toc-tag {
    display: none;
  }

  .toc-row {
    grid-template-columns: 30px minmax(0, 1fr) 18px;
  }

  .stage {
    height: min(60vh, 480px);
    min-height: 400px;
    border-radius: 22px;
  }

  .stage-meta {
    top: 16px;
    right: 18px;
    left: 18px;
    font-size: 9px;
  }

  .footer-row {
    flex-direction: column;
    align-items: flex-start;
  }
}

@media (width <= 560px) {
  .brand-sub {
    display: none;
  }

  .hero-kicker {
    font-size: 10px;
    letter-spacing: 0.14em;
  }

  .hero-stats {
    gap: 18px 32px;
    padding-bottom: 36px;
  }

  .stat dd {
    font-size: 32px;
  }

  .button {
    padding: 12px 18px;
    font-size: 12px;
  }

  .model-title {
    font-size: clamp(40px, 12vw, 56px);
  }

  .highlight {
    flex-direction: column;
    gap: 4px;
  }

  .highlight dd {
    text-align: left;
  }

  .ledger-row {
    flex-direction: column;
    gap: 6px;
  }

  .ledger dt {
    width: 100%;
    white-space: normal;
  }

  .ledger dd {
    text-align: left;
  }

  .colophon-quote br {
    display: none;
  }

  .ticker-group {
    gap: 20px;
    padding: 11px 10px;
  }

  .ticker-item {
    font-size: 11px;
  }
}
</style>
