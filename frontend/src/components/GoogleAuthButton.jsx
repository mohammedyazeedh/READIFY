import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { extractApiError, loginWithGoogle } from '../api/authApi'
import { useAuth } from '../context/useAuth'
import { GoogleLogoIcon } from '../Pages/Login/LoginIcons'
import {
  clearPendingOtpContext,
  clearPendingResetContext,
} from '../utils/authStorage'

function GoogleAuthButton({
  mode = 'login',
  disabled = false,
  redirectTo = '/',
  onError,
  onBusyChange,
}) {
  const navigate = useNavigate()
  const { completeLogin } = useAuth()
  const clientId = (import.meta.env.VITE_GOOGLE_CLIENT_ID || '').trim()

  const buttonSlotRef = useRef(null)
  const submittingRef = useRef(false)
  const [gisReady, setGisReady] = useState(() =>
    Boolean(clientId && window.google?.accounts?.id)
  )
  const [gisLoadFailed, setGisLoadFailed] = useState(false)
  const [isGoogleSubmitting, setIsGoogleSubmitting] = useState(false)

  const handleCredential = useCallback(
    async (response) => {
      if (submittingRef.current) return

      const credential = response?.credential
      if (!credential) {
        onError?.(
          'Google Sign-In did not return a valid credential. Please try again.'
        )
        return
      }

      submittingRef.current = true
      setIsGoogleSubmitting(true)
      onBusyChange?.(true)
      onError?.('')

      try {
        const data = await loginWithGoogle(credential)
        if (data?.success && data?.access_token) {
          clearPendingOtpContext()
          clearPendingResetContext()
          await completeLogin(data.access_token)
          navigate(redirectTo, { replace: true })
          return
        }
        onError?.('Unable to complete Google Sign-In. Please try again.')
      } catch (error) {
        onError?.(
          extractApiError(
            error,
            'Google authentication failed. Please try again.'
          )
        )
      } finally {
        submittingRef.current = false
        setIsGoogleSubmitting(false)
        onBusyChange?.(false)
      }
    },
    [completeLogin, navigate, onBusyChange, onError, redirectTo]
  )

  const callbackRef = useRef(handleCredential)
  useEffect(() => {
    callbackRef.current = handleCredential
  }, [handleCredential])

  useEffect(() => {
    if (!clientId) return undefined

    let cancelled = false
    let pollId = null
    let timeoutId = null

    const renderGoogleButton = (shouldInitialize = true) => {
      if (
        cancelled ||
        !window.google?.accounts?.id ||
        !buttonSlotRef.current
      ) {
        return false
      }

      if (shouldInitialize) {
        window.google.accounts.id.initialize({
          client_id: clientId,
          callback: (res) => callbackRef.current?.(res),
        })
      }

      const rawWidth = buttonSlotRef.current.offsetWidth || 356
      const width = Math.min(400, Math.max(240, rawWidth))

      buttonSlotRef.current.innerHTML = ''
      window.google.accounts.id.renderButton(buttonSlotRef.current, {
        type: 'standard',
        theme: 'outline',
        size: 'large',
        shape: 'rectangular',
        text: mode === 'signup' ? 'signup_with' : 'continue_with',
        width,
      })

      setGisReady(true)
      setGisLoadFailed(false)
      return true
    }

    if (!renderGoogleButton(true)) {
      pollId = window.setInterval(() => {
        if (renderGoogleButton(true)) {
          window.clearInterval(pollId)
          window.clearTimeout(timeoutId)
        }
      }, 150)

      timeoutId = window.setTimeout(() => {
        window.clearInterval(pollId)
        if (!cancelled && !window.google?.accounts?.id) {
          setGisLoadFailed(true)
        }
      }, 6000)
    }

    const handleResize = () => {
      if (window.google?.accounts?.id) {
        renderGoogleButton(false)
      }
    }
    window.addEventListener('resize', handleResize)

    return () => {
      cancelled = true
      if (pollId) window.clearInterval(pollId)
      if (timeoutId) window.clearTimeout(timeoutId)
      window.removeEventListener('resize', handleResize)
    }
  }, [clientId, mode])

  const handleFallbackClick = () => {
    if (!clientId) {
      onError?.(
        'Google Sign-In is not configured (missing VITE_GOOGLE_CLIENT_ID).'
      )
      return
    }
    if (gisLoadFailed) {
      onError?.(
        'Unable to load Google Sign-In script. Please check your connection and reload.'
      )
      return
    }
    onError?.('Google Sign-In is initializing. Please try again in a moment.')
  }

  return (
    <div
      className={`google-auth-wrap${
        disabled || isGoogleSubmitting ? ' is-disabled' : ''
      }`}
    >
      {isGoogleSubmitting && (
        <div className="login-google-btn" role="status" aria-live="polite">
          <span
            className="login-spinner login-spinner--dark"
            aria-hidden="true"
          />
          <span>
            {mode === 'signup'
              ? 'Connecting Google account...'
              : 'Signing in with Google...'}
          </span>
        </div>
      )}

      <div
        ref={buttonSlotRef}
        className={`google-auth-slot${
          !gisReady || isGoogleSubmitting ? ' is-hidden' : ''
        }`}
      />

      {!gisReady && !isGoogleSubmitting && (
        <button
          type="button"
          className="login-google-btn"
          onClick={handleFallbackClick}
          disabled={disabled}
        >
          <GoogleLogoIcon className="login-google-btn__icon" />
          <span>
            {mode === 'signup' ? 'Sign up with Google' : 'Continue with Google'}
          </span>
        </button>
      )}
    </div>
  )
}

export default GoogleAuthButton
