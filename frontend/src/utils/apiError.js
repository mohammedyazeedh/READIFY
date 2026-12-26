const DEFAULT_MESSAGES = {
  NETWORK: 'Unable to connect to the server. Please try again later.',
  TIMEOUT: 'The request took too long. Please try again.',
  SERVER_500: 'Something went wrong. Please try again.',
  SERVICE_UNAVAILABLE:
    'Service is temporarily unavailable. Please try again later.',
  UNAUTHORIZED: 'Your session has expired. Please log in again.',
  FORBIDDEN: "You don't have permission to perform this action.",
  NOT_FOUND: 'The requested information could not be found.',
  VALIDATION: 'Please check your input and try again.',
  UNKNOWN: 'Something went wrong. Please try again later.',
}

const TECHNICAL_PATTERNS = [
  /internal server error/i,
  /network error/i,
  /failed to fetch/i,
  /axios/i,
  /traceback/i,
  /stack ?trace/i,
  /sqlalchemy/i,
  /psycopg/i,
  /pg8000/i,
  /sqlite/i,
  /postgresql/i,
  /\bsql\b/i,
  /exception/i,
  /syntaxerror|typeerror|valueerror|keyerror|attributeerror|runtimeerror/i,
  /econn|etimedout|enotfound|err_network|econnaborted/i,
  /socket|connection refused|winerror/i,
  /[a-z]:\\|\/usr\/|\/home\/|\.py\b/i,
  /127\.0\.0\.1|localhost:\d+/i,
  /status code \d{3}/i,
]

function isTechnicalText(text) {
  if (!text || typeof text !== 'string') return true
  const trimmed = text.trim()
  if (!trimmed || trimmed.length > 260) return true
  return TECHNICAL_PATTERNS.some((pattern) => pattern.test(trimmed))
}

function cleanValidationString(rawMsg) {
  if (typeof rawMsg !== 'string') return ''
  let cleaned = rawMsg.trim()
  if (cleaned.startsWith('Value error, ')) {
    cleaned = cleaned.slice('Value error, '.length).trim()
  }
  // Remove field prefix like "body.title: " or "title: " if followed by full sentence
  const colonIdx = cleaned.indexOf(': ')
  if (colonIdx > 0 && colonIdx < 28) {
    const prefix = cleaned.slice(0, colonIdx)
    const rest = cleaned.slice(colonIdx + 2).trim()
    if (/^[a-z0-9_.]+$/i.test(prefix) && rest.length >= 8) {
      cleaned = rest
    }
  }
  return cleaned
}

function extractSafeDetail(error) {
  const detail = error?.response?.data?.detail
  if (typeof detail === 'string') {
    const cleaned = cleanValidationString(detail)
    return !isTechnicalText(cleaned) ? cleaned : ''
  }

  if (Array.isArray(detail) && detail.length > 0) {
    const firstMsg = cleanValidationString(detail[0]?.msg || '')
    return !isTechnicalText(firstMsg) ? firstMsg : ''
  }

  const message = error?.response?.data?.message
  if (typeof message === 'string') {
    const cleaned = cleanValidationString(message)
    return !isTechnicalText(cleaned) ? cleaned : ''
  }

  return ''
}

/**
 * Convert any Axios/network/HTTP error into a clean, non-technical user message.
 */
export function getFriendlyApiError(
  error,
  fallback = DEFAULT_MESSAGES.UNKNOWN
) {
  if (!error) {
    return fallback
  }

  if (error?.code === 'ERR_CANCELED') {
    return ''
  }

  if (
    error?.code === 'ECONNABORTED' ||
    /timeout/i.test(String(error?.message || ''))
  ) {
    return DEFAULT_MESSAGES.TIMEOUT
  }

  if (!error?.response || error?.code === 'ERR_NETWORK') {
    return DEFAULT_MESSAGES.NETWORK
  }

  const status = Number(error.response.status)

  if (status === 500) {
    return DEFAULT_MESSAGES.SERVER_500
  }

  if (status === 502 || status === 503 || status === 504 || status >= 505) {
    return DEFAULT_MESSAGES.SERVICE_UNAVAILABLE
  }

  const safeDetail = extractSafeDetail(error)

  if (status === 401) {
    return safeDetail || DEFAULT_MESSAGES.UNAUTHORIZED
  }

  if (status === 403) {
    return safeDetail || DEFAULT_MESSAGES.FORBIDDEN
  }

  if (status === 404) {
    return safeDetail || DEFAULT_MESSAGES.NOT_FOUND
  }

  if (status === 400 || status === 409 || status === 422) {
    return safeDetail || DEFAULT_MESSAGES.VALIDATION
  }

  if (safeDetail) {
    return safeDetail
  }

  return isTechnicalText(fallback) ? DEFAULT_MESSAGES.UNKNOWN : fallback
}

/**
 * Pick a single clean non-duplicate error message from multiple failed requests.
 */
export function deduplicateApiErrors(errors, fallback = DEFAULT_MESSAGES.UNKNOWN) {
  const seen = new Set()
  const messages = []

  for (const err of errors) {
    if (!err) continue
    const msg = getFriendlyApiError(err, fallback)
    if (msg && !seen.has(msg)) {
      seen.add(msg)
      messages.push(msg)
    }
  }

  return messages[0] || ''
}

export { DEFAULT_MESSAGES as API_ERROR_MESSAGES }
