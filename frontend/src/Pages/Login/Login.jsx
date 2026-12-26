import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { extractApiError, loginWithCredentials } from '../../api/authApi'
import GoogleAuthButton from '../../components/GoogleAuthButton'
import { useAuth } from '../../context/useAuth'
import {
  clearPendingOtpContext,
  setPendingOtpContext,
} from '../../utils/authStorage'
import { resolveRedirectTarget } from '../../utils/authValidation'
import LoginBranding from './LoginBranding'
import { AlertCircleIcon, EyeIcon, EyeOffIcon } from './LoginIcons'
import './Login.css'

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

function validateFields({ email, password }) {
  const errors = {}
  const trimmedEmail = email.trim()

  if (!trimmedEmail) {
    errors.email = 'Email address is required.'
  } else if (!EMAIL_PATTERN.test(trimmedEmail)) {
    errors.email = 'Please enter a valid email address.'
  }

  if (!password) {
    errors.password = 'Password is required.'
  }

  return errors
}

function Login() {
  const location = useLocation()
  const navigate = useNavigate()
  const { completeLogin } = useAuth()
  const redirectTarget = resolveRedirectTarget(location.state?.from)
  const sessionExpiredNotice = location.state?.sessionExpired
    ? 'Your session has expired. Please sign in again to continue.'
    : ''

  const [formValues, setFormValues] = useState({
    email: '',
    password: '',
  })
  const [fieldErrors, setFieldErrors] = useState({})
  const [authError, setAuthError] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isGoogleBusy, setIsGoogleBusy] = useState(false)

  const handleChange = (event) => {
    const { name, value } = event.target
    setFormValues((prev) => ({ ...prev, [name]: value }))

    if (fieldErrors[name]) {
      setFieldErrors((prev) => ({ ...prev, [name]: '' }))
    }
    if (authError) {
      setAuthError('')
    }
  }

  const handleBlur = (event) => {
    const { name } = event.target
    const errors = validateFields(formValues)
    if (errors[name]) {
      setFieldErrors((prev) => ({ ...prev, [name]: errors[name] }))
    }
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (isSubmitting) return

    setAuthError('')

    const errors = validateFields(formValues)
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors)
      return
    }

    setIsSubmitting(true)
    try {
      const data = await loginWithCredentials(formValues)

      if (data?.success && data?.access_token) {
        clearPendingOtpContext()
        await completeLogin(data.access_token)
        navigate(redirectTarget, { replace: true })
        return
      }

      if (data?.success === false || data?.requires_verification) {
        const targetEmail =
          data?.email || formValues.email.trim().toLowerCase()
        const notice =
          data?.message ||
          'Account not verified. A new OTP has been sent to your email.'
        setPendingOtpContext({ email: targetEmail, type: 'signup' })
        navigate('/otp', {
          replace: true,
          state: {
            email: targetEmail,
            type: 'signup',
            message: notice,
          },
        })
        return
      }

      setAuthError('Unexpected response from server. Please try again.')
    } catch (error) {
      setAuthError(extractApiError(error, 'Invalid email or password.'))
    } finally {
      setIsSubmitting(false)
    }
  }

  const formBusy = isSubmitting || isGoogleBusy

  return (
    <main className="login-page">
      <div className="login-container">
        <LoginBranding />

        <section className="login-form-panel" aria-label="Sign in form">
          <div className="login-card">
            <header className="login-card__header">
              <h2 className="login-card__title">Sign In</h2>
              <p className="login-card__description">
                Continue your reading journey.
              </p>
            </header>

            {authError && (
              <div className="login-alert login-alert--error" role="alert">
                <AlertCircleIcon className="login-alert__icon" />
                <span>{authError}</span>
              </div>
            )}

            {!authError && sessionExpiredNotice && (
              <div className="login-alert login-alert--info" role="status">
                <AlertCircleIcon className="login-alert__icon" />
                <span>{sessionExpiredNotice}</span>
              </div>
            )}

            <form
              className="login-form"
              onSubmit={handleSubmit}
              noValidate
            >
              {/* Email Field */}
              <div className="login-field">
                <label htmlFor="login-email" className="login-field__label">
                  Email
                </label>
                <input
                  id="login-email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  value={formValues.email}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  placeholder="Enter your email address"
                  aria-invalid={Boolean(fieldErrors.email)}
                  aria-describedby={
                    fieldErrors.email ? 'login-email-error' : undefined
                  }
                  className={`login-field__input${
                    fieldErrors.email ? ' has-error' : ''
                  }`}
                  disabled={isSubmitting}
                />
                {fieldErrors.email && (
                  <p
                    id="login-email-error"
                    className="login-field__error"
                    role="alert"
                  >
                    {fieldErrors.email}
                  </p>
                )}
              </div>

              {/* Password Field */}
              <div className="login-field">
                <div className="login-field__label-row">
                  <label
                    htmlFor="login-password"
                    className="login-field__label"
                  >
                    Password
                  </label>
                  <Link to="/forgot-password" className="login-forgot-link">
                    Forgot Password?
                  </Link>
                </div>
                <div className="login-password-wrap">
                  <input
                    id="login-password"
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    value={formValues.password}
                    onChange={handleChange}
                    onBlur={handleBlur}
                    placeholder="Enter your password"
                    aria-invalid={Boolean(fieldErrors.password)}
                    aria-describedby={
                      fieldErrors.password ? 'login-password-error' : undefined
                    }
                    className={`login-field__input login-field__input--password${
                      fieldErrors.password ? ' has-error' : ''
                    }`}
                    disabled={isSubmitting}
                  />
                  <button
                    type="button"
                    className="login-password-toggle"
                    aria-label={
                      showPassword ? 'Hide password' : 'Show password'
                    }
                    aria-pressed={showPassword}
                    onClick={() => setShowPassword((prev) => !prev)}
                    disabled={isSubmitting}
                  >
                    {showPassword ? (
                      <EyeOffIcon className="login-password-toggle__icon" />
                    ) : (
                      <EyeIcon className="login-password-toggle__icon" />
                    )}
                  </button>
                </div>
                {fieldErrors.password && (
                  <p
                    id="login-password-error"
                    className="login-field__error"
                    role="alert"
                  >
                    {fieldErrors.password}
                  </p>
                )}
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                className="login-submit-btn"
                disabled={formBusy}
              >
                {isSubmitting && (
                  <span className="login-spinner" aria-hidden="true" />
                )}
                <span>{isSubmitting ? 'Signing in...' : 'Sign In'}</span>
              </button>
            </form>

            {/* OR Divider */}
            <div className="login-divider" aria-hidden="true">
              <span className="login-divider__line" />
              <span className="login-divider__text">OR</span>
              <span className="login-divider__line" />
            </div>

            {/* Continue with Google */}
            <GoogleAuthButton
              mode="login"
              disabled={isSubmitting}
              redirectTo={redirectTarget}
              onError={setAuthError}
              onBusyChange={setIsGoogleBusy}
            />

            {/* Signup Navigation */}
            <p className="login-card__footer">
              Don&apos;t have an account?{' '}
              <Link to="/signup" className="login-signup-link">
                Create an account
              </Link>
            </p>
          </div>
        </section>
      </div>
    </main>
  )
}

export default Login
