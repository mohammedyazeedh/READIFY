import apiClient from './apiClient'
import { getFriendlyApiError } from '../utils/apiError'

export async function loginWithCredentials({ email, password }) {
  const response = await apiClient.post('/auth/login', {
    email: email.trim(),
    password,
  })
  return response.data
}

export async function loginWithGoogle(idToken) {
  const response = await apiClient.post('/auth/google', {
    id_token: idToken,
  })
  return response.data
}

export async function signupWithCredentials({ name, email, password }) {
  const response = await apiClient.post('/auth/signup', {
    name: name.trim(),
    email: email.trim(),
    password,
  })
  return response.data
}

export async function verifyOtpCode({ email, otp, type = 'signup', password }) {
  const payload = {
    email: email.trim(),
    otp: otp.trim(),
    type,
  }
  if (password) {
    payload.password = password
  }
  const response = await apiClient.post('/auth/verify-otp', payload)
  return response.data
}

export async function resendOtpCode({ email, type = 'signup' }) {
  const response = await apiClient.post('/auth/resend-otp', {
    email: email.trim(),
    type,
  })
  return response.data
}

export async function forgotPasswordRequest({ email }) {
  const response = await apiClient.post('/auth/forgot-password', {
    email: email.trim(),
  })
  return response.data
}

export async function resetPasswordRequest({
  email,
  newPassword,
  resetToken,
}) {
  const payload = {
    email: email.trim(),
    new_password: newPassword,
  }
  if (resetToken) {
    payload.reset_token = resetToken
  }
  const response = await apiClient.post('/auth/reset-password', payload)
  return response.data
}

export async function changePasswordRequest({
  currentPassword,
  newPassword,
}) {
  const response = await apiClient.post('/auth/change-password', {
    current_password: currentPassword,
    new_password: newPassword,
  })
  return response.data
}

export async function fetchCurrentUser() {
  const response = await apiClient.get('/auth/me')
  return response.data
}

export function extractApiError(
  error,
  fallback = 'Something went wrong. Please try again.'
) {
  return getFriendlyApiError(error, fallback)
}
