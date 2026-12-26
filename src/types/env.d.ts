/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** 应用标题，用于页面 title 与首页展示 */
  readonly VITE_APP_TITLE: string
  /** 接口请求基础路径 */
  readonly VITE_API_BASE_URL: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
