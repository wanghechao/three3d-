<script setup lang="ts">
import { RouterLink } from 'vue-router'
</script>

<template>
  <main class="not-found">
    <p class="code">404</p>
    <h1 class="title">页面不存在</h1>
    <p class="description">你访问的地址可能已被移除，或者从未存在。</p>
    <RouterLink class="link" to="/">返回首页</RouterLink>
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
}

.code {
  font-size: clamp(72px, 16vw, 120px);
  font-weight: 700;
  line-height: 1;
  color: var(--color-primary);
}

.title {
  margin-top: 16px;
  font-size: clamp(24px, 4vw, 32px);
}

.description {
  margin-top: 12px;
  color: var(--color-text-muted);
}

.link {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 10px 20px;
  margin-top: 28px;
  font-size: 14px;
  font-weight: 600;
  color: var(--color-on-primary);
  background: var(--color-primary);
  border-radius: var(--radius-pill);
  transition: opacity 0.2s ease;
}

.link:hover {
  opacity: 0.88;
}

.link:focus-visible {
  outline: 2px solid var(--color-text);
  outline-offset: 3px;
}
</style>
