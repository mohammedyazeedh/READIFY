import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { extractApiError, resetPasswordRequest } from '../../api/authApi'
import PasswordInput from '../../components/PasswordInput'
import { useAuth } from '../../context/useAuth'
import { BrandBookIcon } from '../../Partials/Navbar/NavbarIcons'
import { validatePasswordStrength } from '../../utils/authValidation'
import {
  clearPendingResetContext,
  getPendingResetContext,
} from '../../utils/authStorage'
import { AlertCircleIcon } from '../Login/LoginIcons'
import '../Login/Login.css'
import './ResetPassword.css'

function validateResetFields({ password, confirmPassword }) {
  const errors = {}

  const passwordError = validatePasswordStrength(password, {
    requiredMessage: 'New password is required.',
    invalidMessage:
      'New password must contain at least 6 non-space characters, including at least 1 letter and 1 number.',
    maxMessage: 'New password must be 20 characters or fewer.',
  })
  if (passwordError) errors.password = passwordError

  if (!confirmPassword) {
    errors.confirmPassword = 'Please confirm your password.'
  } else if (confirmPassword !== password) {
    errors.confirmPassword = 'Passwords do not match.'
  }

  return errors
}

function ResetPassword() {
  const location = useLocation()
  const navigate = useNavigate()
  const { completeLogin } = useAuth()

  const storedReset = getPendingResetContext()
  const verifiedEmail = location.state?.email || storedReset?.email || ''
  const otpVerified = Boolean(
    (location.state?.email && location.state?.otpVerified) ||
      (storedReset?.email && storedReset?.otpVerified)
  )
  const resetToken =
    location.state?.resetToken || storedReset?.resetToken || null

  const [formValues, setFormValues] = useState({
    password: '',
    confirmPassword: '',
  })
  const [fieldErrors, setFieldErrors] = useState({})
  const [submitError, setSubmitError] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const handleChange = (event) => {
    const { name, value } = event.target
    setFormValues((prev) => ({ ...prev, [name]: value }))

    if (fieldErrors[name]) {
      setFieldErrors((prev) => ({ ...prev, [name]: '' }))
    }
    if (name === 'password' && fieldErrors.confirmPassword) {
      setFieldErrors((prev) => ({ ...prev, confirmPassword: '' }))
    }
    if (submitError) setSubmitError('')
  }

  const handleBlur = (event) => {
    const { name } = event.target
    const errors = validateResetFields(formValues)
    if (errors[name]) {
      setFieldErrors((prev) => ({ ...prev, [name]: errors[name] }))
    }
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (isSubmitting) return

    setSubmitError('')

    if (!otpVerified || !verifiedEmail) {
      setSubmitError(
        'OTP verification is required before resetting your password.'
      )
      return
    }

    const errors = validateResetFields(formValues)
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors)
      return
    }

    setIsSubmitting(true)
    try {
      const data = await resetPasswordRequest({
        email: verifiedEmail,
        newPassword: formValues.password,
        resetToken,
      })

      if (data?.success) {
        clearPendingResetContext()
        if (data?.access_token) {
          await completeLogin(data.access_token)
        }
        navigate('/', { replace: true })
        return
      }

      setSubmitError(data?.message || 'Unable to reset password.')
    } catch (error) {
      setSubmitError(
        extractApiError(error, 'Unable to reset password. Please try again.')
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <main className="login-page reset-page">
      <div className="login-container">
        <section className="login-branding" aria-label="READIFY security">
          <div className="login-branding__top">
            <Link to="/" className="login-brand">
              <BrandBookIcon className="login-brand__logo" />
              <span className="login-brand__name">READIFY</span>
            </Link>
          </div>

          <div className="login-branding__content">
            <span className="login-branding__eyebrow">Password Reset</span>
            <h2 className="login-branding__heading">
              Set a fresh password for your account
            </h2>
            <p className="login-branding__subtitle">
              Your email has been verified. Choose a new password to jump right
              back into your reading dashboard.
            </p>
          </div>

          <div className="login-branding__footer">
            <p className="login-branding__tagline">
              Your Books. Your Progress. Your Journey.
            </p>
          </div>
        </section>

        <section className="login-form-panel" aria-label="Reset password form">
          <div className="login-card reset-card">
            <div className="reset-card__brand">
              <Link to="/" className="reset-brand-lockup">
                <BrandBookIcon className="reset-brand-lockup__logo" />
                <span className="reset-brand-lockup__name">READIFY</span>
              </Link>
            </div>

            <header className="login-card__header">
              <h1 className="login-card__title">Reset Password</h1>
              <p className="login-card__description">
                {verifiedEmail
                  ? `Create a new password for ${verifiedEmail}.`
                  : 'Verify your email through Forgot Password first.'}
              </p>
            </header>

            {!otpVerified && (
              <div className="login-alert login-alert--error" role="alert">
                <AlertCircleIcon className="login-alert__icon" />
                <span>
                  Please verify an OTP via{' '}
                  <Link to="/forgot-password" className="login-signup-link">
                    Forgot Password
                  </Link>{' '}
                  before setting a new password.
                </span>
              </div>
            )}

            {submitError && (
              <div className="login-alert login-alert--error" role="alert">
                <AlertCircleIcon className="login-alert__icon" />
                <span>{submitError}</span>
              </div>
            )}

            <form className="login-form" onSubmit={handleSubmit} noValidate>
              <PasswordInput
                id="reset-password"
                name="password"
                label="Password"
                value={formValues.password}
                placeholder="Enter new password (6–20 characters)"
                autoComplete="new-password"
                showPassword={showPassword}
                onToggleVisibility={() => setShowPassword((prev) => !prev)}
                onChange={handleChange}
                onBlur={handleBlur}
                error={fieldErrors.password}
                disabled={isSubmitting || !otpVerified}
              />

              <PasswordInput
                id="reset-confirm-password"
                name="confirmPassword"
                label="Confirm Password"
                value={formValues.confirmPassword}
                placeholder="Confirm your new password"
                autoComplete="new-password"
                showPassword={showConfirmPassword}
                onToggleVisibility={() =>
                  setShowConfirmPassword((prev) => !prev)
                }
                onChange={handleChange}
                onBlur={handleBlur}
                error={fieldErrors.confirmPassword}
                disabled={isSubmitting || !otpVerified}
              />

              <button
                type="submit"
                className="login-submit-btn"
                disabled={isSubmitting || !otpVerified}
              >
                {isSubmitting && (
                  <span className="login-spinner" aria-hidden="true" />
                )}
                <span>{isSubmitting ? 'Updating password...' : 'Submit'}</span>
              </button>
            </form>

            <p className="login-card__footer">
              <Link to="/login" className="login-signup-link">
                Back to Login
              </Link>
            </p>
          </div>
        </section>
      </div>
    </main>
  )
}

export default ResetPassword
