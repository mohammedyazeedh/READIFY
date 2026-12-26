import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/useAuth'
import Navbar from '../../Partials/Navbar/Navbar'
import { BrandBookIcon } from '../../Partials/Navbar/NavbarIcons'
import './NotFound.css'

function NotFoundIllustration() {
  return (
    <svg
      className="notfound-illustration"
      viewBox="0 0 260 150"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <rect
        x="16"
        y="16"
        width="228"
        height="118"
        rx="18"
        fill="#FAF9F6"
        stroke="#E5E5EA"
        strokeWidth="1.2"
      />
      {/* Open Book Outline */}
      <path
        d="M72 46C72 41.5817 75.5817 38 80 38H124C127.314 38 130 40.6863 130 44V106C130 102.686 127.314 100 124 100H80C75.5817 100 72 96.4183 72 92V46Z"
        fill="#FFFFFF"
        stroke="#1C1C1E"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path
        d="M188 46C188 41.5817 184.418 38 180 38H136C132.686 38 130 40.6863 130 44V106C130 102.686 132.686 100 136 100H180C184.418 100 188 96.4183 188 92V46Z"
        fill="#FFFFFF"
        stroke="#8C6D46"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <line x1="86" y1="56" x2="116" y2="56" stroke="#E5E5EA" strokeWidth="3" strokeLinecap="round" />
      <line x1="86" y1="68" x2="112" y2="68" stroke="#E5E5EA" strokeWidth="3" strokeLinecap="round" />
      <line x1="86" y1="80" x2="106" y2="80" stroke="#E5E5EA" strokeWidth="3" strokeLinecap="round" />
      <circle cx="159" cy="68" r="14" fill="#FAF6F0" stroke="#8C6D46" strokeWidth="1.4" />
      <path
        d="M156 64.5C156 62.8 157.3 61.5 159 61.5C160.7 61.5 162 62.7 162 64.2C162 65.5 161 66.2 159.8 66.9C159.2 67.3 159 67.8 159 68.7"
        stroke="#8C6D46"
        strokeWidth="1.7"
        strokeLinecap="round"
      />
      <circle cx="159" cy="72.4" r="1.1" fill="#8C6D46" />
    </svg>
  )
}

function NotFound() {
  const navigate = useNavigate()
  const { isAuthenticated, isCheckingAuth, user, logout } = useAuth()

  const handleGoBack = () => {
    if (window.history.length > 1) {
      navigate(-1)
    } else {
      navigate('/', { replace: true })
    }
  }

  return (
    <div className="notfound-layout">
      {!isCheckingAuth && isAuthenticated && (
        <Navbar
          user={
            user
              ? {
                  name: user.name,
                  email: user.email,
                }
              : undefined
          }
          onLogout={logout}
        />
      )}

      <main className="notfound-main">
        <section className="notfound-card" aria-labelledby="notfound-heading">
          {!isAuthenticated && (
            <Link to="/" className="notfound-brand">
              <BrandBookIcon className="notfound-brand__logo" />
              <span className="notfound-brand__name">READIFY</span>
            </Link>
          )}

          <div className="notfound-visual">
            <NotFoundIllustration />
          </div>

          <span className="notfound-code tabular-nums">404</span>
          <h1 id="notfound-heading" className="notfound-title">
            Page Not Found
          </h1>
          <p className="notfound-description">
            Oops! The page you&apos;re looking for doesn&apos;t exist or may
            have been moved.
          </p>

        </section>
      </main>
    </div>
  )
}

export default NotFound
