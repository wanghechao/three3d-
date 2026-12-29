<script setup lang="ts">
import type { CoverVariant } from '@/data/projects'

defineProps<{ variant: CoverVariant }>()

const keypadKeys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0', '00', '.']
</script>

<template>
  <div class="cover" :class="`cover-${variant}`" aria-hidden="true">
    <!-- 01 数鱼苗机：水波、鱼群与涟漪 -->
    <svg
      v-if="variant === 'fish'"
      class="fish-scene"
      viewBox="0 0 480 360"
      preserveAspectRatio="xMidYMid slice"
    >
      <defs>
        <radialGradient id="fish-glow" cx="50%" cy="44%" r="62%">
          <stop offset="0%" stop-color="#8ff0c8" stop-opacity="0.34" />
          <stop offset="100%" stop-color="#8ff0c8" stop-opacity="0" />
        </radialGradient>
        <g id="fish-shape">
          <path d="M50 0C40-10 18-11 8-2L-6-11V11L8 2C18 11 40 10 50 0Z" />
          <circle class="fish-eye" cx="40" cy="-1.6" r="1.7" />
        </g>
      </defs>

      <rect width="480" height="360" fill="url(#fish-glow)" />

      <g class="ripples">
        <circle class="ripple" cx="240" cy="212" r="52" />
        <circle class="ripple ripple-delay-1" cx="240" cy="212" r="52" />
        <circle class="ripple ripple-delay-2" cx="240" cy="212" r="52" />
      </g>

      <g transform="translate(70 92) scale(1.35)">
        <g class="fish fish-a"><use href="#fish-shape" /></g>
      </g>
      <g transform="translate(400 70) scale(-0.9 0.9)">
        <g class="fish fish-b"><use href="#fish-shape" /></g>
      </g>
      <g transform="translate(206 190) scale(1.05)">
        <g class="fish fish-c"><use href="#fish-shape" /></g>
      </g>
      <g transform="translate(392 246) scale(-0.72 0.72)">
        <g class="fish fish-d"><use href="#fish-shape" /></g>
      </g>
      <g transform="translate(258 52) scale(0.58)">
        <g class="fish fish-e"><use href="#fish-shape" /></g>
      </g>

      <g class="bubbles">
        <circle class="bubble bubble-1" cx="118" cy="228" r="4" />
        <circle class="bubble bubble-2" cx="182" cy="212" r="2.6" />
        <circle class="bubble bubble-3" cx="332" cy="222" r="3.4" />
        <circle class="bubble bubble-4" cx="352" cy="200" r="2" />
      </g>

      <path
        class="wave wave-back"
        d="M-480 294q60-18 120 0t120 0t120 0t120 0t120 0t120 0t120 0t120 0t120 0t120 0t120 0t120 0V380H-480Z"
      />
      <path
        class="wave wave-front"
        d="M-480 314q60-14 120 0t120 0t120 0t120 0t120 0t120 0t120 0t120 0t120 0t120 0t120 0t120 0V380H-480Z"
      />
    </svg>

    <!-- 02 收银机：小票、键盘与付款印章 -->
    <div v-else-if="variant === 'cash'" class="cash-scene">
      <span class="cash-backdrop">$24.60</span>

      <div class="receipt">
        <p class="receipt-brand">MYWORK MART</p>
        <p class="receipt-sub">ORDER #0024 · 03 ITEMS</p>
        <p class="receipt-row"><span>ITEM 01</span><span>$8.00</span></p>
        <p class="receipt-row"><span>ITEM 02</span><span>$6.60</span></p>
        <p class="receipt-row"><span>ITEM 03</span><span>$10.00</span></p>
        <p class="receipt-total"><span>TOTAL</span><span>$24.60</span></p>
        <div class="receipt-barcode"></div>
      </div>

      <div class="keypad">
        <span
          v-for="key in keypadKeys"
          :key="key"
          class="key"
          :class="{ 'key-accent': key === '00' }"
        >
          {{ key }}
        </span>
      </div>

      <div class="stamp">
        <span class="stamp-cn">已付款</span>
        <span class="stamp-en">PAID</span>
      </div>
    </div>

    <!-- 03 作品集站点：字体样张 -->
    <div v-else class="folio-scene">
      <div class="folio-grid"></div>
      <span class="folio-glyph">作</span>
      <div class="folio-seal"><span>作品集</span></div>
      <div class="folio-meta">
        <p class="folio-title">The Folio</p>
        <p class="folio-sub">你正在浏览的这一页</p>
      </div>
      <ul class="folio-tags">
        <li>Vue 3</li>
        <li>Three.js</li>
        <li>Vite</li>
        <li>TypeScript</li>
      </ul>
    </div>
  </div>
</template>

<style scoped>
.cover {
  position: absolute;
  inset: 0;
  overflow: hidden;
  container-type: size;
}

/* ---------- 01 数鱼苗机 ---------- */
.cover-fish {
  background: linear-gradient(158deg, #11484c 0%, #0a2e31 48%, #051a1c 100%);
}

.fish-scene {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
}

.fish {
  animation: fish-swim 7s ease-in-out infinite alternate;
}

.fish use {
  fill: currentcolor;
}

.fish-a {
  color: #e9fff6;
  animation-duration: 7.5s;
}

.fish-b {
  color: #8ff0c8;
  animation-duration: 9s;
  animation-delay: -2s;
}

.fish-c {
  color: #63d2b6;
  animation-duration: 6.2s;
  animation-delay: -4s;
}

.fish-d {
  color: #b9eee0;
  opacity: 0.82;
  animation-duration: 9.5s;
  animation-delay: -1s;
}

.fish-e {
  color: #e9fff6;
  opacity: 0.6;
  animation-duration: 8s;
  animation-delay: -3s;
}

.fish-eye {
  fill: #06201f;
  opacity: 0.9;
}

.ripple {
  fill: none;
  stroke: #8ff0c8;
  stroke-width: 1;
  opacity: 0;
  transform-box: fill-box;
  transform-origin: center;
  animation: ripple-out 5.4s ease-out infinite;
}

.ripple-delay-1 {
  animation-delay: 1.8s;
}

.ripple-delay-2 {
  animation-delay: 3.6s;
}

.wave-back {
  fill: #0a2f31;
  opacity: 0.9;
  animation: wave-left 18s linear infinite;
}

.wave-front {
  fill: #061d1f;
  animation: wave-right 12s linear infinite;
}

.bubble {
  fill: #c8f7e8;
  opacity: 0;
  animation: bubble-rise 5s ease-in infinite;
}

.bubble-1 {
  animation-delay: 0.3s;
}

.bubble-2 {
  animation-delay: 1.7s;
  animation-duration: 4.2s;
}

.bubble-3 {
  animation-delay: 2.6s;
}

.bubble-4 {
  animation-delay: 3.8s;
  animation-duration: 4.4s;
}

@keyframes fish-swim {
  from {
    transform: translate(-12px, 5px);
  }

  to {
    transform: translate(14px, -7px);
  }
}

@keyframes ripple-out {
  0% {
    opacity: 0.65;
    transform: scale(0.45);
  }

  100% {
    opacity: 0;
    transform: scale(1.75);
  }
}

@keyframes wave-left {
  to {
    transform: translateX(-240px);
  }
}

@keyframes wave-right {
  from {
    transform: translateX(-240px);
  }

  to {
    transform: translateX(0);
  }
}

@keyframes bubble-rise {
  0% {
    opacity: 0;
    transform: translateY(8px) scale(0.6);
  }

  25% {
    opacity: 0.75;
  }

  100% {
    opacity: 0;
    transform: translateY(-110px) scale(1.15);
  }
}

/* ---------- 02 收银机 ---------- */
.cover-cash {
  background: radial-gradient(circle at 18% 8%, #f6e8cd 0%, #e3cca1 58%, #d3b988 100%);
}

.cover-cash::before {
  position: absolute;
  inset: 0;
  content: '';
  background: repeating-linear-gradient(
    135deg,
    rgb(20 19 15 / 4%) 0,
    rgb(20 19 15 / 4%) 1px,
    transparent 1px,
    transparent 14px
  );
}

.cash-scene {
  position: absolute;
  inset: 0;
  font-family: var(--font-mono);
}

.cash-backdrop {
  position: absolute;
  right: 2cqw;
  bottom: -1cqw;
  font-family: var(--font-latin);
  font-size: 17cqw;
  font-style: italic;
  line-height: 1;
  color: rgb(20 19 15 / 8%);
  letter-spacing: -0.04em;
  white-space: nowrap;
  user-select: none;
}

.receipt {
  position: absolute;
  top: 9cqh;
  left: 9cqw;
  z-index: 2;
  width: 43cqw;
  padding: 5.4cqw 4.4cqw 5cqw;
  color: #1a1712;
  background: #fbf6e9;
  border-radius: 0.6cqw;
  box-shadow: 0 22px 36px -12px rgb(54 34 10 / 48%);
  transform: rotate(-6deg);
}

.receipt::after {
  position: absolute;
  right: 4cqw;
  bottom: 2.2cqw;
  left: 4cqw;
  content: '';
  border-bottom: 1px dashed rgb(26 23 18 / 30%);
}

.receipt-brand {
  font-size: 2.6cqw;
  font-weight: 700;
  letter-spacing: 0.16em;
}

.receipt-sub {
  margin-top: 1.2cqw;
  font-size: 1.55cqw;
  color: rgb(26 23 18 / 58%);
  letter-spacing: 0.08em;
}

.receipt-row {
  display: flex;
  justify-content: space-between;
  margin-top: 1.8cqw;
  font-size: 1.9cqw;
  letter-spacing: 0.04em;
}

.receipt-sub + .receipt-row {
  margin-top: 4cqw;
}

.receipt-total {
  display: flex;
  justify-content: space-between;
  padding-top: 2.2cqw;
  margin-top: 2.6cqw;
  font-size: 2.7cqw;
  font-weight: 700;
  letter-spacing: 0.06em;
  border-top: 0.3cqw solid #1a1712;
}

.receipt-barcode {
  width: 68%;
  height: 4.2cqw;
  margin-top: 3cqw;
  background: repeating-linear-gradient(
    90deg,
    #1a1712 0,
    #1a1712 0.5cqw,
    transparent 0.5cqw,
    transparent 0.9cqw,
    #1a1712 0.9cqw,
    #1a1712 1.2cqw,
    transparent 1.2cqw,
    transparent 1.9cqw
  );
}

.keypad {
  position: absolute;
  top: 11cqh;
  right: 7.5cqw;
  z-index: 2;
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 1.6cqw;
  width: 31cqw;
  padding: 3cqw;
  background: #16231f;
  border-radius: 2.6cqw;
  box-shadow:
    0 24px 34px -14px rgb(48 28 8 / 55%),
    inset 0 1px 0 rgb(255 255 255 / 12%);
  transform: rotate(5deg);
}

.key {
  display: grid;
  place-items: center;
  height: 5.8cqw;
  font-size: 2.1cqw;
  font-weight: 700;
  line-height: 1;
  color: #1a1712;
  background: #efe4cb;
  border-radius: 1.2cqw;
  box-shadow: 0 0.5cqw 0 rgb(0 0 0 / 30%);
}

.key-accent {
  color: #fbf1e1;
  background: var(--vermilion);
}

.stamp {
  position: absolute;
  right: 11cqw;
  bottom: 9cqh;
  z-index: 3;
  display: flex;
  flex-direction: column;
  gap: 0.4cqw;
  align-items: center;
  justify-content: center;
  width: 23cqw;
  aspect-ratio: 1;
  font-weight: 700;
  color: #b33a17;
  border: 0.55cqw solid #b33a17;
  border-radius: 50%;
  opacity: 0.88;
  mix-blend-mode: multiply;
  transform: rotate(-13deg);
}

.stamp::before {
  position: absolute;
  inset: 1.3cqw;
  content: '';
  border: 1px solid currentcolor;
  border-radius: 50%;
}

.stamp-cn {
  font-family: var(--font-serif);
  font-size: 3.3cqw;
  line-height: 1;
  letter-spacing: 0.08em;
}

.stamp-en {
  padding-left: 0.26em;
  font-family: var(--font-mono);
  font-size: 1.7cqw;
  line-height: 1;
  letter-spacing: 0.26em;
}

/* ---------- 03 作品集站点 ---------- */
.cover-folio {
  background: radial-gradient(circle at 82% 14%, #24221a 0%, #14130f 62%);
}

.folio-scene {
  position: absolute;
  inset: 0;
  overflow: hidden;
}

.folio-grid {
  position: absolute;
  inset: 0;
  background-image:
    linear-gradient(rgb(242 236 223 / 6%) 1px, transparent 1px),
    linear-gradient(90deg, rgb(242 236 223 / 6%) 1px, transparent 1px);
  background-size: 8.333% 25%;
}

.folio-glyph {
  position: absolute;
  bottom: -13cqh;
  left: 5cqw;
  font-family: var(--font-serif);
  font-size: 60cqw;
  font-weight: 900;
  line-height: 1;
  color: var(--cream);
  letter-spacing: -0.05em;
}

.folio-seal {
  position: absolute;
  top: 8cqw;
  right: 8cqw;
  padding: 2.4cqw 1.7cqw;
  font-family: var(--font-serif);
  font-size: 2.5cqw;
  font-weight: 700;
  line-height: 1.2;
  color: #fbf1e1;
  letter-spacing: 0.3em;
  background: var(--vermilion);
  border-radius: 1.2cqw;
  box-shadow: 0 10px 24px -10px rgb(216 72 31 / 75%);
  transform: rotate(3deg);
  writing-mode: vertical-rl;
}

.folio-meta {
  position: absolute;
  right: 7cqw;
  bottom: 8cqw;
  z-index: 1;
  text-align: right;
}

.folio-title {
  font-family: var(--font-latin);
  font-size: 4.2cqw;
  font-style: italic;
  line-height: 1;
  color: var(--cream);
  letter-spacing: -0.01em;
}

.folio-sub {
  margin-top: 1.4cqw;
  font-size: 1.9cqw;
  color: rgb(247 241 227 / 56%);
  letter-spacing: 0.12em;
}

.folio-tags {
  position: absolute;
  top: 15cqw;
  left: 7cqw;
  z-index: 1;
  display: flex;
  flex-direction: column;
  gap: 1.5cqw;
}

.folio-tags li {
  display: flex;
  gap: 1.4cqw;
  align-items: center;
  font-family: var(--font-mono);
  font-size: 1.8cqw;
  color: rgb(247 241 227 / 70%);
  letter-spacing: 0.1em;
  text-transform: uppercase;
}

.folio-tags li::before {
  width: 2.2cqw;
  height: 1px;
  content: '';
  background: var(--vermilion);
}
</style>
