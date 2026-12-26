import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { setUnauthorizedHandler } from '../api/apiClient'
import { extractApiError, fetchCurrentUser } from '../api/authApi'
import {
  clearAllAuthStorage,
  getAccessToken,
  setAccessToken,
  TOKEN_STORAGE_KEY,
} from '../utils/authStorage'
import { AuthContext } from './useAuth'

const PUBLIC_ROUTE_PATHS = new Set([
  '/login',
  '/signup',
  '/otp',
  '/forgot-password',
  '/reset-password',
])

export function AuthProvider({ children }) {
  const navigate = useNavigate()
  const location = useLocation()

  const [user, setUser] = useState(null)
  const [authVerifyError, setAuthVerifyError] = useState('')
  const [isCheckingAuth, setIsCheckingAuth] = useState(() =>
    Boolean(getAccessToken())
  )

  const locationRef = useRef(location)
  useEffect(() => {
    locationRef.current = location
  }, [location])

  const handleUnauthorized = useCallback(() => {
    clearAllAuthStorage()
    setUser(null)
    setAuthVerifyError('')
    setIsCheckingAuth(false)

    const currentLoc = locationRef.current
    if (!PUBLIC_ROUTE_PATHS.has(currentLoc.pathname)) {
      navigate('/login', {
        replace: true,
        state: {
          from: `${currentLoc.pathname}${currentLoc.search}`,
          sessionExpired: true,
        },
      })
    }
  }, [navigate])

  useEffect(() => {
    setUnauthorizedHandler(handleUnauthorized)
    return () => setUnauthorizedHandler(null)
  }, [handleUnauthorized])

  const verifySession = useCallback(async () => {
    const token = getAccessToken()
    if (!token) {
      setUser(null)
      setAuthVerifyError('')
      setIsCheckingAuth(false)
      return
    }

    setIsCheckingAuth(true)
    setAuthVerifyError('')
    try {
      const data = await fetchCurrentUser()
      if (data?.user) {
        setUser(data.user)
        setAuthVerifyError('')
      } else {
        clearAllAuthStorage()
        setUser(null)
      }
    } catch (error) {
      if (error?.response?.status === 401) {
        clearAllAuthStorage()
        setUser(null)
        setAuthVerifyError('')
      } else {
        setAuthVerifyError(extractApiError(error))
      }
    } finally {
      setIsCheckingAuth(false)
    }
  }, [])

  useEffect(() => {
    const token = getAccessToken()
    if (!token) {
      return undefined
    }

    let active = true
    fetchCurrentUser()
      .then((data) => {
        if (!active) return
        if (data?.user) {
          setUser(data.user)
          setAuthVerifyError('')
        } else {
          clearAllAuthStorage()
          setUser(null)
        }
      })
      .catch((error) => {
        if (!active) return
        if (error?.response?.status === 401) {
          clearAllAuthStorage()
          setUser(null)
          setAuthVerifyError('')
        } else {
          setAuthVerifyError(extractApiError(error))
        }
      })
      .finally(() => {
        if (active) {
          setIsCheckingAuth(false)
        }
      })

    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    function handleStorageSync(event) {
      if (event.key !== TOKEN_STORAGE_KEY) return
      if (!event.newValue) {
        handleUnauthorized()
      } else {
        verifySession()
      }
    }

    window.addEventListener('storage', handleStorageSync)
    return () => window.removeEventListener('storage', handleStorageSync)
  }, [handleUnauthorized, verifySession])

  const completeLogin = useCallback(async (accessToken) => {
    setAccessToken(accessToken)
    setAuthVerifyError('')
    setIsCheckingAuth(true)
    try {
      const data = await fetchCurrentUser()
      if (!data?.user) {
        throw new Error('Unable to verify authenticated user.')
      }
      setUser(data.user)
      return data.user
    } catch (error) {
      clearAllAuthStorage()
      setUser(null)
      throw error
    } finally {
      setIsCheckingAuth(false)
    }
  }, [])

  const logout = useCallback(() => {
    clearAllAuthStorage()
    setUser(null)
    setAuthVerifyError('')
    setIsCheckingAuth(false)
    navigate('/login', { replace: true })
  }, [navigate])

  const value = useMemo(
    () => ({
      user,
      isAuthenticated: Boolean(user && getAccessToken()),
      isCheckingAuth,
      authVerifyError,
      retryAuthVerification: verifySession,
      completeLogin,
      logout,
    }),
    [
      user,
      isCheckingAuth,
      authVerifyError,
      verifySession,
      completeLogin,
      logout,
    ]
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
