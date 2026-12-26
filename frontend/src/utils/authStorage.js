export const TOKEN_STORAGE_KEY = 'readify_access_token'
const PENDING_OTP_KEY = 'readify_pending_otp'
const PENDING_RESET_KEY = 'readify_pending_reset'

let inMemoryToken = null

export function getAccessToken() {
  try {
    const stored = window.localStorage.getItem(TOKEN_STORAGE_KEY)
    inMemoryToken = stored || null
    return inMemoryToken
  } catch {
    return inMemoryToken
  }
}

export function setAccessToken(token) {
  inMemoryToken = token || null
  try {
    if (token) {
      window.localStorage.setItem(TOKEN_STORAGE_KEY, token)
    } else {
      window.localStorage.removeItem(TOKEN_STORAGE_KEY)
    }
    window.sessionStorage.removeItem(TOKEN_STORAGE_KEY)
  } catch {
    // Ignore storage access errors in restricted environments
  }
}

export function clearAccessToken() {
  inMemoryToken = null
  try {
    window.localStorage.removeItem(TOKEN_STORAGE_KEY)
    window.sessionStorage.removeItem(TOKEN_STORAGE_KEY)
  } catch {
    // Ignore storage access errors in restricted environments
  }
}

export function clearAllAuthStorage() {
  clearAccessToken()
  clearPendingOtpContext()
  clearPendingResetContext()
}

export function isAuthenticated() {
  return Boolean(getAccessToken())
}

export function setPendingOtpContext(context) {
  try {
    if (context?.email) {
      window.sessionStorage.setItem(PENDING_OTP_KEY, JSON.stringify(context))
    } else {
      window.sessionStorage.removeItem(PENDING_OTP_KEY)
    }
  } catch {
    // Ignore storage access errors in restricted environments
  }
}

export function getPendingOtpContext() {
  try {
    const raw = window.sessionStorage.getItem(PENDING_OTP_KEY)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

export function clearPendingOtpContext() {
  try {
    window.sessionStorage.removeItem(PENDING_OTP_KEY)
  } catch {
    // Ignore storage access errors in restricted environments
  }
}

export function setPendingResetContext(context) {
  try {
    if (context?.email && context?.otpVerified) {
      window.sessionStorage.setItem(PENDING_RESET_KEY, JSON.stringify(context))
    } else {
      window.sessionStorage.removeItem(PENDING_RESET_KEY)
    }
  } catch {
    // Ignore storage access errors in restricted environments
  }
}

export function getPendingResetContext() {
  try {
    const raw = window.sessionStorage.getItem(PENDING_RESET_KEY)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

export function clearPendingResetContext() {
  try {
    window.sessionStorage.removeItem(PENDING_RESET_KEY)
  } catch {
    // Ignore storage access errors in restricted environments
  }
}
