import axios from 'axios'
import type { AxiosInstance, AxiosRequestConfig, InternalAxiosRequestConfig } from 'axios'

// GET 请求去重：防止无限滚动快速滚动时重复请求同一分页
const pendingMap = new Map<string, AbortController>()

function generateKey(config: AxiosRequestConfig): string {
  const { method, url, params } = config
  return [method, url, JSON.stringify(params)].join('&')
}

function addPending(config: InternalAxiosRequestConfig) {
  const key = generateKey(config)
  // 已有相同请求在进行中，取消前一个（取最新请求）
  if (pendingMap.has(key)) {
    pendingMap.get(key)?.abort()
  }
  const controller = new AbortController()
  config.signal = controller.signal
  pendingMap.set(key, controller)
}

function removePending(config: AxiosRequestConfig) {
  const key = generateKey(config)
  pendingMap.delete(key)
}

const service: AxiosInstance = axios.create({
  baseURL: '/api',
  timeout: 15000,
  headers: { 'Content-Type': 'application/json' },
})

// 请求拦截器
service.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    // 仅对 GET 请求做去重（写操作不去重）
    if (config.method?.toLowerCase() === 'get') {
      addPending(config)
    }
    return config
  },
  (error) => Promise.reject(error),
)

// 响应拦截器
service.interceptors.response.use(
  (response) => {
    removePending(response.config)
    const { data } = response
    // 统一处理业务错误码（POST 类接口返回 { code, message }）
    if (data && typeof data.code === 'number' && data.code !== 0) {
      return Promise.reject(new Error(data.message || '请求失败'))
    }
    return data
  },
  (error) => {
    const { config, response } = error
    if (config) removePending(config)

    if (axios.isCancel(error)) {
      // 请求被取消（去重），静默处理
      return Promise.reject(error)
    }

    // 统一 HTTP 状态码错误
    const status = response?.status
    const statusMessageMap: Record<number, string> = {
      400: '请求参数错误',
      401: '未授权，请重新登录',
      403: '拒绝访问',
      404: '请求的资源不存在',
      408: '请求超时',
      500: '服务器内部错误',
      502: '网关错误',
      503: '服务暂不可用',
      504: '网关超时',
    }
    const message = status
      ? statusMessageMap[status] || `请求失败 (${status})`
      : '网络异常，请检查网络连接'
    console.error(`[HTTP ${status || 'Network'}] ${message}`)
    return Promise.reject(new Error(message))
  },
)

export default service
