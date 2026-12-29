import { flushPromises, mount } from '@vue/test-utils'
import { createMemoryHistory, createRouter } from 'vue-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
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

async function mountHome() {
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
  return wrapper
}

describe('App', () => {
  beforeEach(() => {
    Element.prototype.scrollIntoView = vi.fn()
  })

  it('renders the portfolio home and switches 3D models', async () => {
    const wrapper = await mountHome()

    expect(wrapper.get('h1').text()).toContain('做过的东西')
    expect(wrapper.get('.model-title').text()).toContain('数鱼苗机')
    expect(wrapper.find('[data-test="fish-counter-3d"]').exists()).toBe(true)

    const buttons = wrapper.findAll('.switch-button')
    expect(buttons).toHaveLength(2)
    await buttons[1]!.trigger('click')

    expect(wrapper.get('.model-title').text()).toContain('收银机')
    expect(wrapper.find('[data-test="cash-register-3d"]').exists()).toBe(true)
  })

  it('lists every project and opens an interactive one from the index', async () => {
    const wrapper = await mountHome()

    expect(wrapper.findAll('.project-card')).toHaveLength(3)

    const buttons = wrapper.findAll('.switch-button')
    await buttons[1]!.trigger('click')
    expect(wrapper.find('[data-test="cash-register-3d"]').exists()).toBe(true)

    const actions = wrapper.findAll('.card-action')
    expect(actions).toHaveLength(2)
    await actions[0]!.trigger('click')

    expect(wrapper.get('.model-title').text()).toContain('数鱼苗机')
    expect(wrapper.find('[data-test="fish-counter-3d"]').exists()).toBe(true)
    expect(Element.prototype.scrollIntoView).toHaveBeenCalled()
  })
})
