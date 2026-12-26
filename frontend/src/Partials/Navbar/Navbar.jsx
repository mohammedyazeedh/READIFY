import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import {
  BrandBookIcon,
  ChevronDownIcon,
  CloseIcon,
  LogOutIcon,
  UserIcon,
} from './NavbarIcons'
import './Navbar.css'

const NAV_LINKS = [
  { label: 'Home', to: '/', end: true },
  { label: 'My Library', to: '/library' },
  { label: 'Favourites', to: '/favourites' },
  { label: 'My Notes', to: '/notes' },
]

function Navbar({ user, onLogout, showTagline = true }) {
  const navigate = useNavigate()

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)

  const profileRef = useRef(null)

  useEffect(() => {
    function handleOutsideClick(event) {
      if (profileRef.current && !profileRef.current.contains(event.target)) {
        setProfileOpen(false)
      }
    }

    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        setProfileOpen(false)
        setMobileMenuOpen(false)
      }
    }

    function handleResize() {
      if (window.innerWidth >= 960) {
        setMobileMenuOpen(false)
      }
    }

    document.addEventListener('mousedown', handleOutsideClick)
    document.addEventListener('keydown', handleKeyDown)
    window.addEventListener('resize', handleResize)

    return () => {
      document.removeEventListener('mousedown', handleOutsideClick)
      document.removeEventListener('keydown', handleKeyDown)
      window.removeEventListener('resize', handleResize)
    }
  }, [])

  useEffect(() => {
    document.body.style.overflow = mobileMenuOpen ? 'hidden' : ''
    return () => {
      document.body.style.overflow = ''
    }
  }, [mobileMenuOpen])

  const closeAllMenus = () => {
    setMobileMenuOpen(false)
    setProfileOpen(false)
  }

  const handleLogoutClick = () => {
    closeAllMenus()
    if (onLogout) {
      onLogout()
    } else {
      navigate('/login', { replace: true })
    }
  }

  const displayName = user?.name || 'READIFY User'
  const displayEmail = user?.email || ''
  const initials =
    user?.initials ||
    (user?.name
      ? user.name
          .split(' ')
          .map((part) => part[0])
          .join('')
          .slice(0, 2)
          .toUpperCase()
      : 'RD')

  return (
    <header className="readify-header">
      <div className="readify-navbar">
        {/* Left: Brand Identity */}
        <Link
          to="/"
          className="readify-brand"
          aria-label="READIFY Home"
          onClick={closeAllMenus}
        >
          <BrandBookIcon className="readify-brand__logo" />
          <span className="readify-brand__text">
            <span className="readify-brand__name">READIFY</span>
            {showTagline && (
              <span className="readify-brand__tagline">
                Your Books. Your Progress. Your Journey.
              </span>
            )}
          </span>
        </Link>

        {/* Center: Primary Navigation */}
        <nav className="readify-nav" aria-label="Main navigation">
          <ul className="readify-nav__list">
            {NAV_LINKS.map((item) => (
              <li key={item.to} className="readify-nav__item">
                <NavLink
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    `readify-nav__link${isActive ? ' is-active' : ''}`
                  }
                >
                  {item.label}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>

        {/* Right: Account Dropdown & Mobile Trigger */}
        <div className="readify-actions">
          <div
            ref={profileRef}
            className="readify-popover-wrap readify-popover-wrap--profile"
          >
            <button
              type="button"
              className={`readify-profile-trigger${profileOpen ? ' is-open' : ''}`}
              aria-label="Account menu"
              aria-expanded={profileOpen}
              aria-haspopup="menu"
              onClick={() => setProfileOpen((prev) => !prev)}
            >
              <span className="readify-avatar" aria-hidden="true">
                {user?.avatarUrl ? (
                  <img src={user.avatarUrl} alt={displayName} />
                ) : (
                  initials
                )}
              </span>
              <ChevronDownIcon className="readify-profile-trigger__chevron" />
            </button>

            {profileOpen && (
              <div
                className="readify-dropdown readify-dropdown--profile"
                role="menu"
                aria-label="User profile menu"
              >
                <div className="readify-profile-summary">
                  <span className="readify-avatar readify-avatar--md" aria-hidden="true">
                    {user?.avatarUrl ? (
                      <img src={user.avatarUrl} alt={displayName} />
                    ) : (
                      initials
                    )}
                  </span>
                  <div className="readify-profile-summary__meta">
                    <span className="readify-profile-summary__name">
                      {displayName}
                    </span>
                    <span className="readify-profile-summary__email">
                      {displayEmail}
                    </span>
                  </div>
                </div>

                <div className="readify-dropdown__divider" />

                <Link
                  to="/profile"
                  role="menuitem"
                  className="readify-dropdown__item"
                  onClick={closeAllMenus}
                >
                  <UserIcon className="readify-dropdown__icon" />
                  <span>My Profile</span>
                </Link>

                <button
                  type="button"
                  role="menuitem"
                  className="readify-dropdown__item readify-dropdown__item--danger"
                  onClick={handleLogoutClick}
                >
                  <LogOutIcon className="readify-dropdown__icon" />
                  <span>Logout</span>
                </button>
              </div>
            )}
          </div>

          {/* Mobile Hamburger Trigger */}
          <button
            type="button"
            className={`readify-hamburger${mobileMenuOpen ? ' is-open' : ''}`}
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
            aria-controls="readify-mobile-drawer"
            onClick={() => {
              setProfileOpen(false)
              setMobileMenuOpen((prev) => !prev)
            }}
          >
            <span className="readify-hamburger__line" />
            <span className="readify-hamburger__line" />
            <span className="readify-hamburger__line" />
          </button>
        </div>
      </div>

      {/* Mobile Slide-In Navigation Drawer */}
      <div
        className={`readify-drawer-backdrop${mobileMenuOpen ? ' is-open' : ''}`}
        aria-hidden={!mobileMenuOpen}
        onClick={() => setMobileMenuOpen(false)}
      />

      <aside
        id="readify-mobile-drawer"
        className={`readify-drawer${mobileMenuOpen ? ' is-open' : ''}`}
        aria-label="Mobile navigation"
        aria-hidden={!mobileMenuOpen}
      >
        <div className="readify-drawer__header">
          <Link
            to="/"
            className="readify-brand"
            onClick={() => setMobileMenuOpen(false)}
          >
            <BrandBookIcon className="readify-brand__logo" />
            <span className="readify-brand__text">
              <span className="readify-brand__name">READIFY</span>
            </span>
          </Link>
          <button
            type="button"
            className="readify-icon-btn"
            aria-label="Close navigation menu"
            onClick={() => setMobileMenuOpen(false)}
          >
            <CloseIcon className="readify-icon" />
          </button>
        </div>

        <nav className="readify-drawer__nav" aria-label="Mobile links">
          {NAV_LINKS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `readify-drawer__link${isActive ? ' is-active' : ''}`
              }
              onClick={() => setMobileMenuOpen(false)}
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="readify-drawer__footer">
          <div className="readify-profile-summary readify-profile-summary--drawer">
            <span className="readify-avatar readify-avatar--md" aria-hidden="true">
              {user?.avatarUrl ? (
                <img src={user.avatarUrl} alt={displayName} />
              ) : (
                initials
              )}
            </span>
            <div className="readify-profile-summary__meta">
              <span className="readify-profile-summary__name">{displayName}</span>
              <span className="readify-profile-summary__email">
                {displayEmail}
              </span>
            </div>
          </div>

          <div className="readify-drawer__account-links">
            <Link
              to="/profile"
              className="readify-dropdown__item"
              onClick={() => setMobileMenuOpen(false)}
            >
              <UserIcon className="readify-dropdown__icon" />
              <span>My Profile</span>
            </Link>
            <button
              type="button"
              className="readify-dropdown__item readify-dropdown__item--danger"
              onClick={handleLogoutClick}
            >
              <LogOutIcon className="readify-dropdown__icon" />
              <span>Logout</span>
            </button>
          </div>
        </div>
      </aside>
    </header>
  )
}

export default Navbar
