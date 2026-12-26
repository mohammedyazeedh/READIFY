import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../context/useAuth'
import { getAccessToken } from '../utils/authStorage'
import { resolveRedirectTarget } from '../utils/authValidation'

function PublicOnlyRoute() {
  const location = useLocation()
  const { isAuthenticated, isCheckingAuth } = useAuth()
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

  if (isAuthenticated && hasToken) {
    return (
      <Navigate
        to={resolveRedirectTarget(location.state?.from)}
        replace
      />
    )
  }

  return <Outlet />
}

export default PublicOnlyRoute
