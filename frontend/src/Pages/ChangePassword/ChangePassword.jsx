import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { changePasswordRequest, extractApiError } from '../../api/authApi'
import PasswordInput from '../../components/PasswordInput'
import { useAuth } from '../../context/useAuth'
import { validatePasswordStrength } from '../../utils/authValidation'
import {
  clearAccessToken,
  setPendingOtpContext,
} from '../../utils/authStorage'
import { AlertCircleIcon } from '../Login/LoginIcons'
import '../Login/Login.css'
import './ChangePassword.css'

function validateChangePassword({
  currentPassword,
  newPassword,
  confirmPassword,
}) {
  const errors = {}

  if (!currentPassword) {
    errors.currentPassword = 'Current password is required.'
  }

  const newPasswordError = validatePasswordStrength(newPassword, {
    requiredMessage: 'New password is required.',
    invalidMessage:
      'New password must contain at least 6 non-space characters, including at least 1 letter and 1 number.',
    maxMessage: 'New password must be 20 characters or fewer.',
  })
  if (newPasswordError) {
    errors.newPassword = newPasswordError
  } else if (currentPassword && newPassword === currentPassword) {
    errors.newPassword = 'New password must be different from current password.'
  }

  if (!confirmPassword) {
    errors.confirmPassword = 'Please confirm your new password.'
  } else if (confirmPassword !== newPassword) {
    errors.confirmPassword = 'Passwords do not match.'
  }

  return errors
}

function ChangePassword() {
  const navigate = useNavigate()
  const { isAuthenticated: signedIn } = useAuth()

  const [formValues, setFormValues] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  })
  const [fieldErrors, setFieldErrors] = useState({})
  const [submitError, setSubmitError] = useState('')
  const [showCurrent, setShowCurrent] = useState(false)
  const [showNew, setShowNew] = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const handleChange = (event) => {
    const { name, value } = event.target
    setFormValues((prev) => ({ ...prev, [name]: value }))

    if (fieldErrors[name]) {
      setFieldErrors((prev) => ({ ...prev, [name]: '' }))
    }
    if (name === 'newPassword' && fieldErrors.confirmPassword) {
      setFieldErrors((prev) => ({ ...prev, confirmPassword: '' }))
    }
    if (submitError) setSubmitError('')
  }

  const handleBlur = (event) => {
    const { name } = event.target
    const errors = validateChangePassword(formValues)
    if (errors[name]) {
      setFieldErrors((prev) => ({ ...prev, [name]: errors[name] }))
    }
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (isSubmitting) return

    setSubmitError('')

    if (!signedIn) {
      setSubmitError('Please sign in before changing your password.')
      return
    }

    const errors = validateChangePassword(formValues)
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors)
      return
    }

    setIsSubmitting(true)
    try {
      const data = await changePasswordRequest({
        currentPassword: formValues.currentPassword,
        newPassword: formValues.newPassword,
      })

      if (data?.success) {
        const targetEmail = data?.email || ''
        setPendingOtpContext({
          email: targetEmail,
          type: 'change_password',
        })
        navigate('/otp', {
          replace: true,
          state: {
            email: targetEmail,
            type: 'change_password',
            newPassword: formValues.newPassword,
            message:
              data?.message ||
              'A 4-digit verification OTP has been sent to confirm your password change.',
          },
        })
        return
      }

      setSubmitError(data?.message || 'Unable to verify your password.')
    } catch (error) {
      if (error?.response?.status === 401) {
        clearAccessToken()
        setSubmitError('Your session expired. Please sign in again.')
      } else {
        setSubmitError(
          extractApiError(error, 'Invalid current password.')
        )
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  if (!signedIn) {
    return (
      <section className="change-password-page">
        <div className="login-card change-password-card">
          <header className="login-card__header">
            <h1 className="login-card__title">Change Password</h1>
            <p className="login-card__description">
              You need to be signed in to update your password.
            </p>
          </header>
          <Link to="/login" className="login-submit-btn change-password-cta">
            Go to Sign In
          </Link>
        </div>
      </section>
    )
  }

  return (
    <section className="change-password-page" aria-label="Change password">
      <div className="login-card change-password-card">
        <header className="login-card__header">
          <span className="page-shell__eyebrow">Account Security</span>
          <h1 className="login-card__title">Change Password</h1>
          <p className="login-card__description">
            Enter your current password and new password. You will confirm this
            update with a 4-digit email OTP.
          </p>
        </header>

        {submitError && (
          <div className="login-alert login-alert--error" role="alert">
            <AlertCircleIcon className="login-alert__icon" />
            <span>{submitError}</span>
          </div>
        )}

        <form className="login-form" onSubmit={handleSubmit} noValidate>
          <PasswordInput
            id="change-current-password"
            name="currentPassword"
            label="Current Password"
            value={formValues.currentPassword}
            placeholder="Enter your current password"
            autoComplete="current-password"
            showPassword={showCurrent}
            onToggleVisibility={() => setShowCurrent((prev) => !prev)}
            onChange={handleChange}
            onBlur={handleBlur}
            error={fieldErrors.currentPassword}
            disabled={isSubmitting}
          />

          <PasswordInput
            id="change-new-password"
            name="newPassword"
            label="New Password"
            value={formValues.newPassword}
            placeholder="Create new password (6–20 characters)"
            autoComplete="new-password"
            showPassword={showNew}
            onToggleVisibility={() => setShowNew((prev) => !prev)}
            onChange={handleChange}
            onBlur={handleBlur}
            error={fieldErrors.newPassword}
            disabled={isSubmitting}
          />

          <PasswordInput
            id="change-confirm-password"
            name="confirmPassword"
            label="Confirm Password"
            value={formValues.confirmPassword}
            placeholder="Confirm your new password"
            autoComplete="new-password"
            showPassword={showConfirm}
            onToggleVisibility={() => setShowConfirm((prev) => !prev)}
            onChange={handleChange}
            onBlur={handleBlur}
            error={fieldErrors.confirmPassword}
            disabled={isSubmitting}
          />

          <div className="change-password-actions">
            <Link to="/profile" className="dash-btn dash-btn--secondary">
              Cancel
            </Link>
            <button
              type="submit"
              className="login-submit-btn change-password-submit"
              disabled={isSubmitting}
            >
              {isSubmitting && (
                <span className="login-spinner" aria-hidden="true" />
              )}
              <span>{isSubmitting ? 'Validating...' : 'Submit'}</span>
            </button>
          </div>
        </form>
      </div>
    </section>
  )
}

export default ChangePassword
