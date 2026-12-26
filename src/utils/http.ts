import axios, { type AxiosRequestConfig } from 'axios'

export const http = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL,
  timeout: 10_000,
})

// 如需统一注入 Token、处理 401 或业务错误码，可在 http 实例上追加拦截器：
// http.interceptors.request.use(...)
// http.interceptors.response.use(...)

/**
 * 通用请求方法：直接返回响应体数据。
 */
export async function request<T = unknown>(config: AxiosRequestConfig): Promise<T> {
  const response = await http.request<T>(config)
  return response.data
}
