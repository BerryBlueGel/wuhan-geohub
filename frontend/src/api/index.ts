import axios, {
  type AxiosInstance,
  type AxiosError,
  type InternalAxiosRequestConfig,
  type AxiosResponse,
} from 'axios'

/**
 * Unified response envelope from the backend.
 * The backend wraps every response in { code, message, data }.
 */
export interface ApiResponse<T = unknown> {
  code: number
  message: string
  data: T
}

const http: AxiosInstance = axios.create({
  baseURL: '/api',
  timeout: 30_000,
  headers: {
    'Content-Type': 'application/json',
  },
})

// ----- Request interceptor -----
http.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    const token = localStorage.getItem('token')
    if (token && config.headers) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  (error: AxiosError) => Promise.reject(error),
)

// ----- Response interceptor -----
http.interceptors.response.use(
  (response: AxiosResponse<ApiResponse>) => {
    // Skip unwrapping for blob responses (exports) — the response is the raw file
    if (response.config.responseType === 'blob' || response.config.responseType === 'arraybuffer') {
      return response.data as unknown as AxiosResponse
    }

    const { data } = response
    // Business-level error (code !== 200)
    if (data.code !== 200) {
      console.error(`[API Error] ${data.message}`)
      return Promise.reject(new Error(data.message || 'Unknown API error'))
    }
    // Unwrap: return only the `data` field
    return data.data as unknown as AxiosResponse
  },
  (error: AxiosError) => {
    if (error.response) {
      const status = error.response.status
      const messages: Record<number, string> = {
        400: '请求参数有误',
        401: '未登录或登录过期',
        403: '没有访问权限',
        404: '请求的资源不存在',
        500: '服务器内部错误',
      }
      console.error(`[HTTP ${status}] ${messages[status] || error.message}`)
    } else if (error.request) {
      console.error('[Network Error] 网络连接异常，请检查网络')
    }
    return Promise.reject(error)
  },
)

export default http
