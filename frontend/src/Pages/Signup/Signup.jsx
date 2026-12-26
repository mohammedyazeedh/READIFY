import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { extractApiError, signupWithCredentials } from '../../api/authApi'
import GoogleAuthButton from '../../components/GoogleAuthButton'
import {
  validatePasswordStrength,
  validateSignupEmail,
  validateSignupName,
} from '../../utils/authValidation'
import { setPendingOtpContext } from '../../utils/authStorage'
import { BrandBookIcon } from '../../Partials/Navbar/NavbarIcons'
import {
  AlertCircleIcon,
  EyeIcon,
  EyeOffIcon,
} from '../Login/LoginIcons'
import '../Login/Login.css'
import './Signup.css'

function validateSignupFields({ name, email, password, confirmPassword }) {
  const errors = {}

  const nameError = validateSignupName(name)
  if (nameError) errors.name = nameError

  const emailError = validateSignupEmail(email)
  if (emailError) errors.email = emailError

  const passwordError = validatePasswordStrength(password, {
    requiredMessage: 'Password is required.',
    invalidMessage:
      'Password must contain at least 6 non-space characters, including at least 1 letter and 1 number.',
    maxMessage: 'Password must be 20 characters or fewer.',
  })
  if (passwordError) errors.password = passwordError

  if (!confirmPassword) {
    errors.confirmPassword = 'Please confirm your password.'
  } else if (confirmPassword !== password) {
    errors.confirmPassword = 'Passwords do not match.'
  }

  return errors
}

function SignupIllustration() {
  return (
    <svg
      className="login-illustration"
      viewBox="0 0 420 260"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label="Personal digital bookshelf and reading tracker illustration"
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

      {/* Library Shelf 1 */}
      <rect x="48" y="54" width="144" height="82" rx="12" fill="#0F172A" stroke="#334155" strokeWidth="1" />
      <rect x="64" y="70" width="18" height="50" rx="4" fill="#4F46E5" />
      <rect x="88" y="76" width="16" height="44" rx="4" fill="#818CF8" />
      <rect x="110" y="68" width="20" height="52" rx="4" fill="#334155" />
      <rect x="136" y="78" width="16" height="42" rx="4" fill="#6366F1" />
      <rect x="158" y="72" width="18" height="48" rx="4" fill="#475569" />

      {/* Journey Milestone Card */}
      <rect x="210" y="54" width="162" height="152" rx="14" fill="#F8FAFC" />
      <rect x="228" y="74" width="70" height="8" rx="4" fill="#4F46E5" />
      <rect x="228" y="92" width="118" height="10" rx="5" fill="#0F172A" />
      <rect x="228" y="110" width="94" height="7" rx="3.5" fill="#94A3B8" />

      {/* Progress Rings / Checklist */}
      <circle cx="236" cy="142" r="8" fill="#EEF2FF" stroke="#4F46E5" strokeWidth="1.6" />
      <path d="M232.5 142L235 144.5L239.5 139.5" stroke="#4F46E5" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="252" y="138" width="92" height="8" rx="4" fill="#CBD5E1" />

      <circle cx="236" cy="170" r="8" fill="#EEF2FF" stroke="#4F46E5" strokeWidth="1.6" />
      <path d="M232.5 170L235 172.5L239.5 167.5" stroke="#4F46E5" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="252" y="166" width="76" height="8" rx="4" fill="#CBD5E1" />

      {/* Bottom Reading Quote / Tag Card */}
      <rect x="48" y="152" width="144" height="54" rx="12" fill="#0F172A" stroke="#334155" strokeWidth="1" />
      <rect x="66" y="168" width="54" height="7" rx="3.5" fill="#A5B4FC" />
      <rect x="66" y="182" width="106" height="8" rx="4" fill="#F8FAFC" />
    </svg>
  )
}

function PasswordInput({
  id,
  name,
  label,
  value,
  placeholder,
  autoComplete,
  showPassword,
  onToggleVisibility,
  onChange,
  onBlur,
  error,
  disabled,
}) {
  return (
    <div className="login-field">
      <label htmlFor={id} className="login-field__label">
        {label}
      </label>
      <div className="login-password-wrap">
        <input
          id={id}
          name={name}
          type={showPassword ? 'text' : 'password'}
          autoComplete={autoComplete}
          value={value}
          onChange={onChange}
          onBlur={onBlur}
          placeholder={placeholder}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${id}-error` : undefined}
          className={`login-field__input login-field__input--password${
            error ? ' has-error' : ''
          }`}
          disabled={disabled}
        />
        <button
          type="button"
          className="login-password-toggle"
          aria-label={
            showPassword ? `Hide ${label.toLowerCase()}` : `Show ${label.toLowerCase()}`
          }
          aria-pressed={showPassword}
          onClick={onToggleVisibility}
          disabled={disabled}
        >
          {showPassword ? (
            <EyeOffIcon className="login-password-toggle__icon" />
          ) : (
            <EyeIcon className="login-password-toggle__icon" />
          )}
        </button>
      </div>
      {error && (
        <p id={`${id}-error`} className="login-field__error" role="alert">
          {error}
        </p>
      )}
    </div>
  )
}

function Signup() {
  const navigate = useNavigate()

  const [formValues, setFormValues] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
  })
  const [fieldErrors, setFieldErrors] = useState({})
  const [submitError, setSubmitError] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isGoogleBusy, setIsGoogleBusy] = useState(false)

  const handleChange = (event) => {
    const { name, value } = event.target
    setFormValues((prev) => ({ ...prev, [name]: value }))

    if (fieldErrors[name]) {
      setFieldErrors((prev) => ({ ...prev, [name]: '' }))
    }
    if (name === 'password' && fieldErrors.confirmPassword) {
      setFieldErrors((prev) => ({ ...prev, confirmPassword: '' }))
    }
    if (submitError) {
      setSubmitError('')
    }
  }

  const handleBlur = (event) => {
    const { name } = event.target
    const errors = validateSignupFields(formValues)
    if (errors[name]) {
      setFieldErrors((prev) => ({ ...prev, [name]: errors[name] }))
    }
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (isSubmitting) return

    setSubmitError('')

    const errors = validateSignupFields(formValues)
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors)
      return
    }

    setIsSubmitting(true)
    try {
      const data = await signupWithCredentials({
        name: formValues.name,
        email: formValues.email,
        password: formValues.password,
      })

      if (data?.success) {
        const registeredEmail =
          data?.user?.email || formValues.email.trim().toLowerCase()
        setPendingOtpContext({ email: registeredEmail, type: 'signup' })
        navigate('/otp', {
          replace: true,
          state: {
            email: registeredEmail,
            type: 'signup',
            message: data?.message,
          },
        })
        return
      }

      setSubmitError(
        data?.message || 'Unable to create your account. Please try again.'
      )
    } catch (error) {
      setSubmitError(
        extractApiError(error, 'Unable to create your account. Please try again.')
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <main className="login-page signup-page">
      <div className="login-container">
        {/* Left Side: Library Illustration & Brand Story */}
        <section className="login-branding" aria-label="READIFY overview">
          <div className="login-branding__top">
            <Link to="/" className="login-brand">
              <BrandBookIcon className="login-brand__logo" />
              <span className="login-brand__name">READIFY</span>
            </Link>
          </div>

          <div className="login-branding__content">
            <span className="login-branding__eyebrow">
              Personal Digital Library
            </span>
            <h2 className="login-branding__heading">
              Build a library that grows with you
            </h2>
            <p className="login-branding__subtitle">
              Curate your collections, log daily pages, and keep every favourite
              title within reach.
            </p>

            <div className="login-branding__visual">
              <SignupIllustration />
            </div>
          </div>

          <div className="login-branding__footer">
            <p className="login-branding__tagline">
              Your Books. Your Progress. Your Journey.
            </p>
          </div>
        </section>

        {/* Right Side: Registration Form */}
        <section className="login-form-panel" aria-label="Create account form">
          <div className="login-card signup-card">
            <div className="signup-card__brand">
              <Link to="/" className="signup-brand-lockup">
                <BrandBookIcon className="signup-brand-lockup__logo" />
                <span className="signup-brand-lockup__name">READIFY</span>
              </Link>
            </div>

            <header className="login-card__header signup-card__header">
              <h1 className="login-card__title">Create Your Account</h1>
              <p className="login-card__description">
                Start your personal reading journey with READIFY.
              </p>
            </header>

            {submitError && (
              <div className="login-alert login-alert--error" role="alert">
                <AlertCircleIcon className="login-alert__icon" />
                <span>{submitError}</span>
              </div>
            )}

            <form className="login-form signup-form" onSubmit={handleSubmit} noValidate>
              {/* 1. Name */}
              <div className="login-field">
                <label htmlFor="signup-name" className="login-field__label">
                  Name
                </label>
                <input
                  id="signup-name"
                  name="name"
                  type="text"
                  autoComplete="name"
                  maxLength={20}
                  value={formValues.name}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  placeholder="Enter your full name"
                  aria-invalid={Boolean(fieldErrors.name)}
                  aria-describedby={
                    fieldErrors.name ? 'signup-name-error' : undefined
                  }
                  className={`login-field__input${
                    fieldErrors.name ? ' has-error' : ''
                  }`}
                  disabled={isSubmitting}
                />
                {fieldErrors.name && (
                  <p
                    id="signup-name-error"
                    className="login-field__error"
                    role="alert"
                  >
                    {fieldErrors.name}
                  </p>
                )}
              </div>

              {/* 2. Email */}
              <div className="login-field">
                <label htmlFor="signup-email" className="login-field__label">
                  Email
                </label>
                <input
                  id="signup-email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  value={formValues.email}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  placeholder="Enter your email address"
                  aria-invalid={Boolean(fieldErrors.email)}
                  aria-describedby={
                    fieldErrors.email ? 'signup-email-error' : undefined
                  }
                  className={`login-field__input${
                    fieldErrors.email ? ' has-error' : ''
                  }`}
                  disabled={isSubmitting}
                />
                {fieldErrors.email && (
                  <p
                    id="signup-email-error"
                    className="login-field__error"
                    role="alert"
                  >
                    {fieldErrors.email}
                  </p>
                )}
              </div>

              {/* 3. Password */}
              <PasswordInput
                id="signup-password"
                name="password"
                label="Password"
                value={formValues.password}
                placeholder="Create your password"
                autoComplete="new-password"
                showPassword={showPassword}
                onToggleVisibility={() => setShowPassword((prev) => !prev)}
                onChange={handleChange}
                onBlur={handleBlur}
                error={fieldErrors.password}
                disabled={isSubmitting}
              />

              {/* 4. Confirm Password */}
              <PasswordInput
                id="signup-confirm-password"
                name="confirmPassword"
                label="Confirm Password"
                value={formValues.confirmPassword}
                placeholder="Confirm your password"
                autoComplete="new-password"
                showPassword={showConfirmPassword}
                onToggleVisibility={() =>
                  setShowConfirmPassword((prev) => !prev)
                }
                onChange={handleChange}
                onBlur={handleBlur}
                error={fieldErrors.confirmPassword}
                disabled={isSubmitting}
              />

              {/* Submit Button */}
              <button
                type="submit"
                className="login-submit-btn signup-submit-btn"
                disabled={isSubmitting || isGoogleBusy}
              >
                {isSubmitting && (
                  <span className="login-spinner" aria-hidden="true" />
                )}
                <span>{isSubmitting ? 'Creating account...' : 'Create Account'}</span>
              </button>
            </form>

            <div className="login-divider" aria-hidden="true">
              <span className="login-divider__line" />
              <span className="login-divider__text">OR</span>
              <span className="login-divider__line" />
            </div>

            <GoogleAuthButton
              mode="signup"
              disabled={isSubmitting}
              redirectTo="/"
              onError={setSubmitError}
              onBusyChange={setIsGoogleBusy}
            />

            {/* Login Navigation */}
            <p className="login-card__footer signup-card__footer">
              Already signed up?{' '}
              <Link to="/login" className="login-signup-link">
                Login
              </Link>
            </p>
          </div>
        </section>
      </div>
    </main>
  )
}

export default Signup
