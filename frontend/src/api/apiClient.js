import axios from 'axios'
import { clearAccessToken, getAccessToken } from '../utils/authStorage'
import { getFriendlyApiError } from '../utils/apiError'

export const API_BASE_URL =
  import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000'

const PUBLIC_AUTH_PATHS = [
  '/auth/login',
  '/auth/google',
  '/auth/signup',
  '/auth/verify-otp',
  '/auth/resend-otp',
  '/auth/forgot-password',
  '/auth/reset-password',
]

let unauthorizedHandler = null
let handlingUnauthorized = false

export function setUnauthorizedHandler(handler) {
  unauthorizedHandler = typeof handler === 'function' ? handler : null
}

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
})

apiClient.interceptors.request.use((config) => {
  const token = getAccessToken()
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  if (config.data instanceof FormData) {
    delete config.headers['Content-Type']
  }
  return config
})

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error?.response?.status
    const requestUrl = String(error?.config?.url || '')
    const isPublicAuthRequest = PUBLIC_AUTH_PATHS.some((path) =>
      requestUrl.includes(path)
    )
    const hadAuthHeader = Boolean(
      error?.config?.headers?.Authorization ||
        error?.config?.headers?.authorization
    )

    if (status === 401 && !isPublicAuthRequest && hadAuthHeader) {
      clearAccessToken()
      if (!handlingUnauthorized && unauthorizedHandler) {
        handlingUnauthorized = true
        try {
          unauthorizedHandler()
        } finally {
          window.setTimeout(() => {
            handlingUnauthorized = false
          }, 300)
        }
      }
    }

    if (error && typeof error === 'object') {
      error.userMessage = getFriendlyApiError(error)
    }

    return Promise.reject(error)
  }
)

export default apiClient
