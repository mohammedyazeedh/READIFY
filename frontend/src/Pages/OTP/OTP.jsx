import { useEffect, useRef, useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { extractApiError, verifyOtpCode } from '../../api/authApi'
import { useAuth } from '../../context/useAuth'
import { BrandBookIcon } from '../../Partials/Navbar/NavbarIcons'
import {
  clearPendingOtpContext,
  getAccessToken,
  getPendingOtpContext,
  setPendingResetContext,
} from '../../utils/authStorage'
import { AlertCircleIcon } from '../Login/LoginIcons'
import '../Login/Login.css'
import './OTP.css'

const OTP_LENGTH = 4
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

function OtpIllustration() {
  return (
    <svg
      className="login-illustration"
      viewBox="0 0 420 260"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label="Email OTP verification illustration"
    >
      <rect
        x="20"
        y="20"
        width="380"
        height="220"
        rx="20"
        fill="#1E293B"
        stroke="#334155"
        strokeWidth="1.2"
      />
      <rect
        x="68"
        y="56"
        width="284"
        height="148"
        rx="14"
        fill="#0F172A"
        stroke="#334155"
        strokeWidth="1"
      />
      {/* Envelope / Shield top */}
      <rect x="172" y="76" width="76" height="44" rx="10" fill="#EEF2FF" />
      <path
        d="M178 82L210 104L242 82"
        stroke="#4F46E5"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* 4 Code Boxes */}
      <rect x="132" y="140" width="32" height="38" rx="8" fill="#1E293B" stroke="#4F46E5" strokeWidth="1.5" />
      <rect x="172" y="140" width="32" height="38" rx="8" fill="#1E293B" stroke="#4F46E5" strokeWidth="1.5" />
      <rect x="212" y="140" width="32" height="38" rx="8" fill="#1E293B" stroke="#818CF8" strokeWidth="1.5" />
      <rect x="252" y="140" width="32" height="38" rx="8" fill="#1E293B" stroke="#334155" strokeWidth="1.5" />
      <circle cx="148" cy="159" r="4" fill="#F8FAFC" />
      <circle cx="188" cy="159" r="4" fill="#F8FAFC" />
      <circle cx="228" cy="159" r="4" fill="#A5B4FC" />
    </svg>
  )
}

function OTP() {
  const location = useLocation()
  const navigate = useNavigate()
  const { isAuthenticated, isCheckingAuth, completeLogin } = useAuth()
  const hasToken = Boolean(getAccessToken())
  const storedContext = getPendingOtpContext()

  const initialEmail = location.state?.email || storedContext?.email || ''
  const otpType = location.state?.type || storedContext?.type || 'signup'
  const pendingNewPassword = location.state?.newPassword || ''
  const initialNotice = location.state?.message || ''

  const [email, setEmail] = useState(initialEmail)
  const [digits, setDigits] = useState(Array(OTP_LENGTH).fill(''))
  const [errorMessage, setErrorMessage] = useState('')
  const [statusMessage, setStatusMessage] = useState(initialNotice)
  const [isVerifying, setIsVerifying] = useState(false)

  const inputRefs = useRef([])

  useEffect(() => {
    if (inputRefs.current[0]) {
      inputRefs.current[0].focus()
    }
  }, [])

  const handleDigitChange = (index, rawValue) => {
    const clean = rawValue.replace(/\D/g, '')
    if (!clean) {
      setDigits((prev) => {
        const next = [...prev]
        next[index] = ''
        return next
      })
      return
    }

    if (clean.length > 1) {
      const pasted = clean.slice(0, OTP_LENGTH).split('')
      setDigits((prev) => {
        const next = [...prev]
        for (let i = 0; i < OTP_LENGTH; i += 1) {
          next[i] = pasted[i] || ''
        }
        return next
      })
      const focusIdx = Math.min(pasted.length, OTP_LENGTH - 1)
      inputRefs.current[focusIdx]?.focus()
    } else {
      setDigits((prev) => {
        const next = [...prev]
        next[index] = clean
        return next
      })
      if (index < OTP_LENGTH - 1) {
        inputRefs.current[index + 1]?.focus()
      }
    }

    if (errorMessage) setErrorMessage('')
  }

  const handleKeyDown = (index, event) => {
    if (event.key === 'Backspace' && !digits[index] && index > 0) {
      inputRefs.current[index - 1]?.focus()
    } else if (event.key === 'ArrowLeft' && index > 0) {
      event.preventDefault()
      inputRefs.current[index - 1]?.focus()
    } else if (event.key === 'ArrowRight' && index < OTP_LENGTH - 1) {
      event.preventDefault()
      inputRefs.current[index + 1]?.focus()
    }
  }

  const handlePaste = (event) => {
    const pastedText = event.clipboardData.getData('text')
    const clean = pastedText.replace(/\D/g, '').slice(0, OTP_LENGTH)
    if (!clean) return

    event.preventDefault()
    const nextDigits = Array(OTP_LENGTH).fill('')
    clean.split('').forEach((char, idx) => {
      nextDigits[idx] = char
    })
    setDigits(nextDigits)
    if (errorMessage) setErrorMessage('')
    const focusIdx = Math.min(clean.length, OTP_LENGTH - 1)
    inputRefs.current[focusIdx]?.focus()
  }

  const handleVerifySubmit = async (event) => {
    event.preventDefault()
    if (isVerifying) return

    setErrorMessage('')
    setStatusMessage('')

    const trimmedEmail = email.trim()
    if (!trimmedEmail || !EMAIL_PATTERN.test(trimmedEmail)) {
      setErrorMessage('Please enter a valid registered email address.')
      return
    }

    const otpCode = digits.join('')
    if (otpCode.length !== OTP_LENGTH) {
      setErrorMessage('Please enter the complete 4-digit OTP.')
      return
    }

    if (otpType === 'change_password' && !pendingNewPassword) {
      setErrorMessage(
        'Your password change session has expired. Please re-enter your passwords on the Change Password page.'
      )
      return
    }

    setIsVerifying(true)
    try {
      const data = await verifyOtpCode({
        email: trimmedEmail,
        otp: otpCode,
        type: otpType,
        password:
          otpType === 'change_password' ? pendingNewPassword : undefined,
      })

      if (data?.success) {
        clearPendingOtpContext()

        if (otpType === 'reset_password') {
          const resetContext = {
            email: trimmedEmail,
            otpVerified: true,
            resetToken: data?.reset_token || null,
          }
          setPendingResetContext(resetContext)
          navigate('/reset-password', {
            replace: true,
            state: resetContext,
          })
          return
        }

        if (otpType === 'change_password') {
          navigate('/profile', {
            replace: true,
            state: {
              passwordChanged: true,
              message: 'Your password has been updated successfully.',
            },
          })
          return
        }

        if (data?.access_token) {
          await completeLogin(data.access_token)
        }
        navigate('/', { replace: true })
        return
      }

      setErrorMessage(data?.message || 'OTP verification failed.')
    } catch (error) {
      setErrorMessage(extractApiError(error, 'Invalid OTP. Please try again.'))
    } finally {
      setIsVerifying(false)
    }
  }

  if (isCheckingAuth) {
    return (
      <div
        className="auth-checking-screen"
        aria-busy="true"
        aria-label="Verifying session"
      >
        <div className="auth-checking-spinner" aria-hidden="true" />
        <span>Verifying your session...</span>
      </div>
    )
  }

  if (isAuthenticated && hasToken && otpType !== 'change_password') {
    return <Navigate to="/" replace />
  }

  return (
    <main className="login-page otp-page">
      <div className="login-container">
        {/* Left Branding */}
        <section className="login-branding" aria-label="READIFY verification">
          <div className="login-branding__top">
            <Link to="/" className="login-brand">
              <BrandBookIcon className="login-brand__logo" />
              <span className="login-brand__name">READIFY</span>
            </Link>
          </div>

          <div className="login-branding__content">
            <span className="login-branding__eyebrow">Account Security</span>
            <h2 className="login-branding__heading">
              Verify your email to enter your library
            </h2>
            <p className="login-branding__subtitle">
              We sent a 4-digit verification code to confirm your identity and
              keep your reading space secure.
            </p>

            <div className="login-branding__visual">
              <OtpIllustration />
            </div>
          </div>

          <div className="login-branding__footer">
            <p className="login-branding__tagline">
              Your Books. Your Progress. Your Journey.
            </p>
          </div>
        </section>

        {/* Right Verification Card */}
        <section className="login-form-panel" aria-label="OTP verification form">
          <div className="login-card otp-card">
            <div className="otp-card__brand">
              <Link to="/" className="otp-brand-lockup">
                <BrandBookIcon className="otp-brand-lockup__logo" />
                <span className="otp-brand-lockup__name">READIFY</span>
              </Link>
            </div>

            <header className="login-card__header">
              <h1 className="login-card__title">OTP Verification</h1>
              <p className="login-card__description">
                {initialEmail ? (
                  <>
                    Enter the 4-digit code sent to{' '}
                    <strong className="otp-email-highlight">{email}</strong>
                  </>
                ) : (
                  'Enter your email and the 4-digit verification code.'
                )}
              </p>
            </header>

            {errorMessage && (
              <div className="login-alert login-alert--error" role="alert">
                <AlertCircleIcon className="login-alert__icon" />
                <span>{errorMessage}</span>
              </div>
            )}

            {statusMessage && !errorMessage && (
              <div className="login-alert login-alert--info" role="status">
                <AlertCircleIcon className="login-alert__icon" />
                <span>{statusMessage}</span>
              </div>
            )}

            <form
              className="login-form"
              onSubmit={handleVerifySubmit}
              noValidate
            >
              {!initialEmail && (
                <div className="login-field">
                  <label htmlFor="otp-email" className="login-field__label">
                    Email
                  </label>
                  <input
                    id="otp-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Enter your email address"
                    className="login-field__input"
                    disabled={isVerifying}
                  />
                </div>
              )}

              <div className="login-field otp-digits-field">
                <span className="login-field__label">4-Digit Code</span>
                <div
                  className="otp-digits-group"
                  role="group"
                  aria-label="4-digit OTP code"
                >
                  {digits.map((digit, index) => (
                    <input
                      key={index}
                      ref={(el) => {
                        inputRefs.current[index] = el
                      }}
                      type="text"
                      inputMode="numeric"
                      autoComplete={index === 0 ? 'one-time-code' : 'off'}
                      maxLength={1}
                      value={digit}
                      onChange={(e) => handleDigitChange(index, e.target.value)}
                      onKeyDown={(e) => handleKeyDown(index, e)}
                      onPaste={handlePaste}
                      aria-label={`Digit ${index + 1} of ${OTP_LENGTH}`}
                      className={`otp-digit-input${
                        errorMessage ? ' has-error' : ''
                      }`}
                      disabled={isVerifying}
                    />
                  ))}
                </div>
              </div>

              <button
                type="submit"
                className="login-submit-btn"
                disabled={isVerifying}
              >
                {isVerifying && (
                  <span className="login-spinner" aria-hidden="true" />
                )}
                <span>{isVerifying ? 'Verifying...' : 'Verify OTP'}</span>
              </button>
            </form>

            {/* Action Row */}
            <div className="otp-resend-bar">
              <p className="otp-timer-text">Need to adjust your password details?</p>

              <button
                type="button"
                className="otp-resend-btn"
                onClick={() => navigate('/change-password')}
                disabled={isVerifying}
              >
                Back to Change Password
              </button>
            </div>

            {otpType !== 'change_password' && (
              <p className="login-card__footer">
                Want to use a different account?{' '}
                <Link to="/login" className="login-signup-link">
                  Back to Login
                </Link>
              </p>
            )}
          </div>
        </section>
      </div>
    </main>
  )
}

export default OTP
