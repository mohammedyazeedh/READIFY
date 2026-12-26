import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { extractApiError, forgotPasswordRequest } from '../../api/authApi'
import { BrandBookIcon } from '../../Partials/Navbar/NavbarIcons'
import { setPendingOtpContext } from '../../utils/authStorage'
import { AlertCircleIcon } from '../Login/LoginIcons'
import '../Login/Login.css'
import './ForgotPassword.css'

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

function ForgotPasswordIllustration() {
  return (
    <svg
      className="login-illustration"
      viewBox="0 0 420 260"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label="Account recovery illustration"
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
        x="72"
        y="56"
        width="276"
        height="148"
        rx="14"
        fill="#0F172A"
        stroke="#334155"
        strokeWidth="1"
      />
      <circle cx="210" cy="112" r="28" fill="#EEF2FF" />
      <rect x="198" y="109" width="24" height="18" rx="4" fill="#4F46E5" />
      <path
        d="M203 109V103C203 99.134 206.134 96 210 96C213.866 96 217 99.134 217 103V109"
        stroke="#4F46E5"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <rect x="132" y="158" width="156" height="10" rx="5" fill="#334155" />
      <rect x="160" y="176" width="100" height="8" rx="4" fill="#4F46E5" />
    </svg>
  )
}

function ForgotPassword() {
  const navigate = useNavigate()

  const [email, setEmail] = useState('')
  const [fieldError, setFieldError] = useState('')
  const [apiError, setApiError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  const validateEmail = (value) => {
    const trimmed = value.trim()
    if (!trimmed) return 'Email address is required.'
    if (!EMAIL_PATTERN.test(trimmed)) return 'Please enter a valid email address.'
    return ''
  }

  const handleChange = (event) => {
    setEmail(event.target.value)
    if (fieldError) setFieldError('')
    if (apiError) setApiError('')
  }

  const handleBlur = () => {
    const err = validateEmail(email)
    if (err) setFieldError(err)
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (isSubmitting) return

    setApiError('')
    const err = validateEmail(email)
    if (err) {
      setFieldError(err)
      return
    }

    setIsSubmitting(true)
    try {
      const data = await forgotPasswordRequest({ email })

      if (data?.success) {
        const targetEmail = data?.email || email.trim().toLowerCase()
        setPendingOtpContext({ email: targetEmail, type: 'reset_password' })
        navigate('/otp', {
          replace: true,
          state: {
            email: targetEmail,
            type: 'reset_password',
            message:
              data?.message ||
              'A 4-digit verification OTP has been sent to your email.',
          },
        })
        return
      }

      setApiError(data?.message || 'Unable to process your request.')
    } catch (error) {
      setApiError(extractApiError(error, 'Invalid user'))
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <main className="login-page forgot-page">
      <div className="login-container">
        <section className="login-branding" aria-label="READIFY account recovery">
          <div className="login-branding__top">
            <Link to="/" className="login-brand">
              <BrandBookIcon className="login-brand__logo" />
              <span className="login-brand__name">READIFY</span>
            </Link>
          </div>

          <div className="login-branding__content">
            <span className="login-branding__eyebrow">Account Recovery</span>
            <h2 className="login-branding__heading">
              Recover access to your personal library
            </h2>
            <p className="login-branding__subtitle">
              Enter your registered email address and we will send a 4-digit OTP
              to verify your identity.
            </p>

            <div className="login-branding__visual">
              <ForgotPasswordIllustration />
            </div>
          </div>

          <div className="login-branding__footer">
            <p className="login-branding__tagline">
              Your Books. Your Progress. Your Journey.
            </p>
          </div>
        </section>

        <section className="login-form-panel" aria-label="Forgot password form">
          <div className="login-card forgot-card">
            <div className="forgot-card__brand">
              <Link to="/" className="forgot-brand-lockup">
                <BrandBookIcon className="forgot-brand-lockup__logo" />
                <span className="forgot-brand-lockup__name">READIFY</span>
              </Link>
            </div>

            <header className="login-card__header">
              <h1 className="login-card__title">Forgot Password</h1>
              <p className="login-card__description">
                Enter your registered email address to receive a verification
                OTP.
              </p>
            </header>

            {apiError && (
              <div className="login-alert login-alert--error" role="alert">
                <AlertCircleIcon className="login-alert__icon" />
                <span>{apiError}</span>
              </div>
            )}

            <form className="login-form" onSubmit={handleSubmit} noValidate>
              <div className="login-field">
                <label htmlFor="forgot-email" className="login-field__label">
                  Email
                </label>
                <input
                  id="forgot-email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  placeholder="Enter your email address"
                  aria-invalid={Boolean(fieldError)}
                  aria-describedby={
                    fieldError ? 'forgot-email-error' : undefined
                  }
                  className={`login-field__input${
                    fieldError ? ' has-error' : ''
                  }`}
                  disabled={isSubmitting}
                />
                {fieldError && (
                  <p
                    id="forgot-email-error"
                    className="login-field__error"
                    role="alert"
                  >
                    {fieldError}
                  </p>
                )}
              </div>

              <button
                type="submit"
                className="login-submit-btn"
                disabled={isSubmitting}
              >
                {isSubmitting && (
                  <span className="login-spinner" aria-hidden="true" />
                )}
                <span>{isSubmitting ? 'Submitting...' : 'Submit'}</span>
              </button>
            </form>

          </div>
        </section>
      </div>
    </main>
  )
}

export default ForgotPassword
