<script setup lang="ts">
import { RouterLink } from 'vue-router'
</script>

<template>
  <main class="not-found">
    <p class="kicker">Error 404 — Page Not Found</p>
    <p class="code" aria-hidden="true">404</p>
    <h1 class="title">这一页好像被剪掉了</h1>
    <p class="description">你访问的地址可能已被移除，或者从未存在。</p>
    <RouterLink class="link" to="/">
      回到作品集<span class="link-icon" aria-hidden="true">→</span>
    </RouterLink>
  </main>
</template>

<style scoped>
.not-found {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  min-height: 100vh;
  padding: 24px;
  text-align: center;
  background: var(--paper);
}

.kicker {
  font-family: var(--font-mono);
  font-size: 11px;
  color: var(--vermilion);
  text-transform: uppercase;
  letter-spacing: 0.2em;
}

.code {
  margin-top: 12px;
  font-family: var(--font-latin);
  font-size: clamp(96px, 22vw, 220px);
  font-style: italic;
  line-height: 0.9;
  color: var(--vermilion);
  letter-spacing: -0.05em;
}

.title {
  margin-top: 20px;
  font-family: var(--font-serif);
  font-size: clamp(26px, 4vw, 40px);
  font-weight: 700;
  letter-spacing: -0.03em;
}

.description {
  margin-top: 12px;
  font-size: 14px;
  color: var(--color-text-muted);
}

.link {
  display: inline-flex;
  gap: 10px;
  align-items: center;
  justify-content: center;
  padding: 13px 24px;
  margin-top: 32px;
  font-size: 13px;
  font-weight: 600;
  color: var(--cream);
  letter-spacing: 0.04em;
  background: var(--ink);
  border-radius: var(--radius-pill);
  transition:
    background-color 0.25s ease,
    transform 0.25s ease;
}

.link:hover {
  background: var(--vermilion);
  transform: translateY(-2px);
}

.link-icon {
  transition: transform 0.3s ease;
}

.link:hover .link-icon {
  transform: translateX(3px);
}
</style>
