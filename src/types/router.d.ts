import 'vue-router'

export {}

declare module 'vue-router' {
  interface RouteMeta {
    /** 页面标题，用于设置 document.title */
    title: string
  }
}
