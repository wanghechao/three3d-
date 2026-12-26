<script setup lang="ts">
import { computed, ref } from 'vue'
import CashRegister3D from '@/components/CashRegister3D.vue'
import FishCounter3D from '@/components/FishCounter3D.vue'

type ModelKey = 'fish' | 'cash'

interface ShowcaseModel {
  index: string
  meta: string
  title: string
  titleEn: string
  lead: string
  highlights: Array<{ label: string; value: string }>
  tip: string
}

const models: Record<ModelKey, ShowcaseModel> = {
  fish: {
    index: '01',
    meta: 'MODEL / YD–FC01',
    title: '数鱼苗机',
    titleEn: 'Fry Counter',
    lead: '一台由 Three.js 程序化搭建的智能鱼苗计数器：白色机身、居中的大尺寸计数屏、开放式暂养池、鹅颈龙头与侧面黑口；点击「倒鱼苗」即可看鱼苗落水、旋涡计数并从黑口流出。',
    highlights: [
      { label: '建模方式', value: '程序化几何体' },
      { label: '渲染引擎', value: 'Three.js' },
      { label: '交互方式', value: '倒鱼苗动画 · 拖拽旋转' },
    ],
    tip: '点击「倒鱼苗」，鱼苗从水盆上方落入，旋入盆底孔洞完成计数，最后从侧面黑口流出消失。',
  },
  cash: {
    index: '02',
    meta: 'MODEL / CR–01',
    title: '收银机',
    titleEn: 'Cash Register',
    lead: '一台由 Three.js 程序化搭建的复古收银机：点击斜面键盘即可输入金额，主屏与客显实时联动，还有小票打印机、屏幕前的扫码枪与「扫货」动画。',
    highlights: [
      { label: '建模方式', value: '程序化几何体' },
      { label: '渲染引擎', value: 'Three.js' },
      { label: '交互方式', value: '按键收银 · 扫货动画' },
    ],
    tip: '点击数字键输入金额；点击「扫货」，扫码枪会从收银屏幕前飞起扫描凭空出现的易拉罐。',
  },
}

const modelTabs = (['fish', 'cash'] as ModelKey[]).map((key) => ({
  key,
  index: models[key].index,
  title: models[key].title,
}))
const activeModel = ref<ModelKey>('fish')
const currentModel = computed(() => models[activeModel.value])
</script>

<template>
  <main class="showcase">
    <header class="topbar">
      <div class="brand">
        <span class="brand-mark" aria-hidden="true"></span>
        <span class="brand-name">MYWORK</span>
        <span class="brand-divider" aria-hidden="true"></span>
        <span class="brand-sub">3D LAB</span>
      </div>
      <span class="badge">Three.js · WebGL</span>
    </header>

    <section class="hero">
      <div class="stage" :class="`is-${activeModel}`">
        <div class="stage-meta" aria-hidden="true">
          <span>FIG. {{ currentModel.index }}</span>
          <span>{{ currentModel.meta }}</span>
        </div>
        <FishCounter3D v-if="activeModel === 'fish'" />
        <CashRegister3D v-else />
      </div>

      <div class="copy">
        <div class="switcher" role="group" aria-label="切换 3D 模型">
          <button
            v-for="tab in modelTabs"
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

        <p class="eyebrow">
          <span class="eyebrow-line" aria-hidden="true"></span>
          Interactive 3D Model
        </p>
        <h1 class="title">
          {{ currentModel.title }}
          <span class="title-en">{{ currentModel.titleEn }}</span>
        </h1>
        <p class="lead">{{ currentModel.lead }}</p>

        <dl class="highlights">
          <div v-for="item in currentModel.highlights" :key="item.label" class="highlight">
            <dt>{{ item.label }}</dt>
            <dd>{{ item.value }}</dd>
          </div>
        </dl>

        <p class="tip">{{ currentModel.tip }}</p>
      </div>
    </section>
  </main>
</template>

<style scoped>
.showcase {
  --bg: #071615;
  --text: #f2eadb;
  --muted: rgb(238 236 223 / 62%);
  --faint: rgb(238 236 223 / 40%);
  --line: rgb(255 255 255 / 9%);
  --mint: #8ff0c8;
  --coral: #ff7a5c;

  position: relative;
  display: flex;
  flex-direction: column;
  min-height: 100vh;
  overflow: hidden;
  color: var(--text);
  color-scheme: dark;
  background:
    radial-gradient(circle at 72% 42%, rgb(48 112 97 / 38%), transparent 46%),
    radial-gradient(circle at 12% 8%, rgb(226 100 75 / 10%), transparent 34%), var(--bg);
}

.topbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 26px 48px;
}

.brand {
  display: flex;
  gap: 12px;
  align-items: center;
}

.brand-mark {
  width: 22px;
  height: 22px;
  background: linear-gradient(135deg, var(--mint), #3a8f75);
  border-radius: 7px;
  box-shadow: 0 0 24px rgb(143 240 200 / 35%);
}

.brand-name {
  font-size: 13px;
  font-weight: 700;
  letter-spacing: 0.2em;
}

.brand-divider {
  width: 1px;
  height: 12px;
  background: rgb(255 255 255 / 18%);
}

.brand-sub {
  font-size: 11px;
  color: var(--faint);
  letter-spacing: 0.18em;
}

.badge {
  padding: 7px 12px;
  font-size: 11px;
  color: var(--muted);
  letter-spacing: 0.08em;
  background: rgb(255 255 255 / 3%);
  border: 1px solid var(--line);
  border-radius: 999px;
}

.hero {
  display: grid;
  flex: 1;
  grid-template-columns: minmax(320px, 0.8fr) minmax(0, 1.2fr);
  gap: clamp(24px, 4vw, 64px);
  align-items: center;
  width: 100%;
  max-width: 1560px;
  padding: 12px 48px 48px;
  margin: 0 auto;
}

.stage {
  position: relative;
  grid-row: 1;
  grid-column: 2;
  width: 100%;
  height: clamp(480px, 70vh, 760px);
  overflow: hidden;
  background:
    radial-gradient(circle at 50% 48%, rgb(92 170 146 / 15%), transparent 58%),
    rgb(255 255 255 / 2%);
  border: 1px solid rgb(255 255 255 / 7%);
  border-radius: 30px;
  box-shadow: inset 0 0 80px rgb(0 0 0 / 22%);
}

.stage.is-fish {
  background:
    radial-gradient(circle at 50% 48%, rgb(89 151 194 / 17%), transparent 58%),
    rgb(255 255 255 / 2%);
}

.stage::before {
  position: absolute;
  top: 50%;
  left: 50%;
  width: min(78%, 560px);
  aspect-ratio: 1;
  content: '';
  border: 1px solid rgb(143 240 200 / 9%);
  border-radius: 50%;
  transform: translate(-50%, -50%);
  pointer-events: none;
}

.stage-meta {
  position: absolute;
  top: 22px;
  right: 24px;
  left: 24px;
  z-index: 2;
  display: flex;
  justify-content: space-between;
  font-family: var(--font-mono);
  font-size: 10px;
  color: rgb(240 236 223 / 35%);
  letter-spacing: 0.16em;
  pointer-events: none;
}

.copy {
  grid-row: 1;
  grid-column: 1;
  justify-self: start;
  max-width: 480px;
}

.switcher {
  display: inline-flex;
  gap: 4px;
  padding: 4px;
  margin-bottom: 24px;
  background: rgb(255 255 255 / 4%);
  border: 1px solid var(--line);
  border-radius: 999px;
}

.switch-button {
  display: inline-flex;
  gap: 7px;
  align-items: center;
  padding: 8px 14px;
  font: inherit;
  font-size: 12px;
  color: var(--muted);
  letter-spacing: 0.04em;
  cursor: pointer;
  background: transparent;
  border: 0;
  border-radius: 999px;
  transition:
    color 0.2s ease,
    background-color 0.2s ease;
}

.switch-button:hover {
  color: var(--text);
}

.switch-button:focus-visible {
  outline: 2px solid var(--mint);
  outline-offset: 3px;
}

.switch-button.is-active {
  color: #06201f;
  background: var(--mint);
}

.switch-index {
  font-family: var(--font-mono);
  font-size: 10px;
  letter-spacing: 0.04em;
  opacity: 0.62;
}

.eyebrow {
  display: flex;
  gap: 12px;
  align-items: center;
  margin: 0;
  font-size: 12px;
  font-weight: 600;
  color: var(--mint);
  text-transform: uppercase;
  letter-spacing: 0.18em;
}

.eyebrow-line {
  width: 28px;
  height: 1px;
  background: var(--mint);
}

.title {
  margin: 20px 0 0;
  font-size: clamp(56px, 6.6vw, 96px);
  font-weight: 600;
  line-height: 0.98;
  color: var(--text);
  letter-spacing: -0.05em;
}

.title-en {
  display: block;
  margin-top: 14px;
  font-family: Georgia, 'Times New Roman', serif;
  font-size: clamp(22px, 2.2vw, 32px);
  font-style: italic;
  font-weight: 400;
  line-height: 1.2;
  color: var(--mint);
  letter-spacing: -0.02em;
}

.lead {
  max-width: 31em;
  margin: 24px 0 0;
  font-size: 15px;
  line-height: 1.85;
  color: var(--muted);
}

.highlights {
  display: grid;
  grid-template-columns: repeat(3, auto);
  margin: 30px 0 0;
  border-top: 1px solid var(--line);
}

.highlight {
  padding: 15px 20px 0 0;
}

.highlight + .highlight {
  padding-left: 20px;
  border-left: 1px solid var(--line);
}

.highlight dt {
  margin: 0;
  font-size: 11px;
  color: var(--faint);
  text-transform: uppercase;
  letter-spacing: 0.12em;
}

.highlight dd {
  margin: 7px 0 0;
  font-size: 13px;
  font-weight: 500;
  color: var(--text);
  white-space: nowrap;
}

.tip {
  display: flex;
  gap: 10px;
  align-items: center;
  margin: 26px 0 0;
  font-size: 12px;
  line-height: 1.7;
  color: var(--faint);
}

.tip::before {
  flex: none;
  width: 5px;
  height: 5px;
  content: '';
  background: var(--coral);
  border-radius: 50%;
  box-shadow: 0 0 12px rgb(255 122 92 / 70%);
}

@media (width <= 1024px) {
  .topbar {
    padding: 22px 28px;
  }

  .hero {
    grid-template-columns: 1fr;
    gap: 28px;
    padding: 8px 28px 40px;
  }

  .stage {
    grid-row: 1;
    grid-column: 1;
    height: min(62vh, 560px);
    min-height: 400px;
  }

  .copy {
    grid-row: 2;
    grid-column: 1;
    max-width: 560px;
    padding-bottom: 12px;
  }

  .title {
    font-size: clamp(52px, 10vw, 84px);
  }
}

@media (width <= 560px) {
  .topbar {
    padding: 18px 20px;
  }

  .badge {
    display: none;
  }

  .hero {
    gap: 22px;
    padding: 4px 16px 32px;
  }

  .stage {
    height: min(56vh, 460px);
    min-height: 360px;
    border-radius: 24px;
  }

  .stage-meta {
    top: 16px;
    right: 18px;
    left: 18px;
    font-size: 9px;
  }

  .switcher {
    margin-bottom: 20px;
  }

  .switch-button {
    padding: 7px 12px;
  }

  .title {
    margin-top: 16px;
    font-size: clamp(44px, 14vw, 64px);
  }

  .lead {
    margin-top: 18px;
    font-size: 14px;
  }

  .highlights {
    margin-top: 24px;
  }

  .highlight {
    padding-top: 14px;
    padding-right: 14px;
  }

  .highlight + .highlight {
    padding-left: 14px;
  }

  .tip {
    margin-top: 22px;
  }
}
</style>
