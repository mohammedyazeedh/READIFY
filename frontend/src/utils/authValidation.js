const EMAIL_LOCAL_REGEX = /^[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+$/
const DOMAIN_LABEL_REGEX = /^[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?$/
const DOMAIN_TLD_REGEX = /^[A-Za-z]{2,}$/

export function validateSignupName(rawName) {
  const trimmed = String(rawName ?? '').trim()
  if (!trimmed) {
    return 'Name is required.'
  }
  const nonWhitespace = trimmed.replace(/\s+/g, '')
  const letters = trimmed.match(/\p{L}/gu) || []
  if (nonWhitespace.length < 3 || letters.length < 3) {
    return 'Name must contain at least 3 letters.'
  }
  if (trimmed.length > 20) {
    return 'Name must be 20 characters or fewer.'
  }
  return ''
}

export function validateSignupEmail(rawEmail) {
  const trimmed = String(rawEmail ?? '').trim()
  if (!trimmed) {
    return 'Email is required.'
  }

  const invalidMsg =
    'Please enter a valid email address with at least 4 characters before @.'

  if (/\s/.test(trimmed)) {
    return invalidMsg
  }

  const parts = trimmed.split('@')
  if (parts.length !== 2) {
    return invalidMsg
  }

  const [localPart, domainPart] = parts
  if (
    localPart.length < 4 ||
    localPart.startsWith('.') ||
    localPart.endsWith('.') ||
    localPart.includes('..') ||
    !EMAIL_LOCAL_REGEX.test(localPart)
  ) {
    return invalidMsg
  }

  if (
    !domainPart ||
    domainPart.startsWith('.') ||
    domainPart.endsWith('.') ||
    domainPart.includes('..')
  ) {
    return invalidMsg
  }

  const labels = domainPart.split('.')
  if (labels.length < 2) {
    return invalidMsg
  }

  const validLabels = labels.every((label) => DOMAIN_LABEL_REGEX.test(label))
  const tld = labels[labels.length - 1]
  if (!validLabels || !DOMAIN_TLD_REGEX.test(tld)) {
    return invalidMsg
  }

  return ''
}

export function validatePasswordStrength(
  rawPassword,
  { requiredMessage, invalidMessage, maxMessage }
) {
  const value = String(rawPassword ?? '')
  if (!value) {
    return requiredMessage
  }

  const nonWhitespace = value.replace(/\s+/g, '')
  const hasLetter = /\p{L}/u.test(value)
  const hasNumber = /\d/.test(value)

  if (nonWhitespace.length < 6 || !hasLetter || !hasNumber) {
    return invalidMessage
  }

  if (value.length > 20) {
    return maxMessage
  }

  return ''
}

const GUEST_ONLY_PATHS = new Set([
  '/login',
  '/signup',
  '/otp',
  '/forgot-password',
  '/reset-password',
])

export function resolveRedirectTarget(rawFrom) {
  if (
    typeof rawFrom !== 'string' ||
    !rawFrom.startsWith('/') ||
    rawFrom.startsWith('//')
  ) {
    return '/'
  }
  const pathOnly = rawFrom.split('?')[0]
  return GUEST_ONLY_PATHS.has(pathOnly) ? '/' : rawFrom
}
