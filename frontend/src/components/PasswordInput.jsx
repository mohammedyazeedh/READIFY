import { EyeIcon, EyeOffIcon } from '../Pages/Login/LoginIcons'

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
            showPassword
              ? `Hide ${label.toLowerCase()}`
              : `Show ${label.toLowerCase()}`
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

export default PasswordInput
