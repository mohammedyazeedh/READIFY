import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../context/useAuth'
import { getAccessToken } from '../utils/authStorage'

function ProtectedRoute() {
  const location = useLocation()
  const {
    isAuthenticated,
    isCheckingAuth,
    authVerifyError,
    retryAuthVerification,
    logout,
  } = useAuth()
  const hasToken = Boolean(getAccessToken())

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

  if (authVerifyError && hasToken && !isAuthenticated) {
    return (
      <div className="auth-checking-screen" role="alert">
        <p className="auth-checking-error">{authVerifyError}</p>
        <div className="auth-checking-actions">
          <button
            type="button"
            className="auth-checking-btn auth-checking-btn--primary"
            onClick={retryAuthVerification}
          >
            Retry
          </button>
          <button
            type="button"
            className="auth-checking-btn auth-checking-btn--secondary"
            onClick={logout}
          >
            Sign Out
          </button>
        </div>
      </div>
    )
  }

  if (!isAuthenticated || !hasToken) {
    return (
      <Navigate
        to="/login"
        replace
        state={{ from: `${location.pathname}${location.search}` }}
      />
    )
  }

  return <Outlet />
}

export default ProtectedRoute
