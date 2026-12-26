import { flushPromises, mount } from '@vue/test-utils'
import { createMemoryHistory, createRouter } from 'vue-router'
import { describe, expect, it, vi } from 'vitest'
import App from '@/App.vue'
import HomeView from '@/views/HomeView.vue'

vi.mock('@/components/CashRegister3D.vue', async () => {
  const { h } = await import('vue')
  return {
    default: {
      name: 'CashRegister3D',
      render: () => h('div', { 'data-test': 'cash-register-3d' }),
    },
  }
})

vi.mock('@/components/FishCounter3D.vue', async () => {
  const { h } = await import('vue')
  return {
    default: {
      name: 'FishCounter3D',
      render: () => h('div', { 'data-test': 'fish-counter-3d' }),
    },
  }
})

describe('App', () => {
  it('renders the matched route view and switches models', async () => {
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [{ path: '/', component: HomeView }],
    })

    await router.push('/')
    await router.isReady()

    const wrapper = mount(App, {
      global: { plugins: [router] },
    })
    await flushPromises()

    expect(wrapper.get('h1').text()).toContain('数鱼苗机')
    expect(wrapper.find('[data-test="fish-counter-3d"]').exists()).toBe(true)

    const buttons = wrapper.findAll('.switch-button')
    expect(buttons).toHaveLength(2)
    await buttons[1]!.trigger('click')

    expect(wrapper.get('h1').text()).toContain('收银机')
    expect(wrapper.find('[data-test="cash-register-3d"]').exists()).toBe(true)
  })
})
