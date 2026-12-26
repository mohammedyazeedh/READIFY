import { Link } from 'react-router-dom'
import { BrandBookIcon } from '../../Partials/Navbar/NavbarIcons'

function LibraryIllustration() {
  return (
    <svg
      className="login-illustration"
      viewBox="0 0 420 280"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label="Digital library and reading progress illustration"
    >
      {/* Subtle geometric backdrop */}
      <rect
        x="24"
        y="24"
        width="372"
        height="228"
        rx="20"
        fill="#1E293B"
        stroke="#334155"
        strokeWidth="1.2"
      />

      {/* Reading progress card */}
      <rect
        x="52"
        y="50"
        width="186"
        height="112"
        rx="12"
        fill="#0F172A"
        stroke="#334155"
        strokeWidth="1"
      />
      <rect x="70" y="68" width="64" height="8" rx="4" fill="#818CF8" />
      <rect x="70" y="86" width="136" height="10" rx="5" fill="#F8FAFC" />
      <rect x="70" y="103" width="96" height="7" rx="3.5" fill="#64748B" />

      {/* Progress bar */}
      <rect x="70" y="128" width="148" height="8" rx="4" fill="#1E293B" />
      <rect x="70" y="128" width="112" height="8" rx="4" fill="#4F46E5" />
      <circle cx="182" cy="132" r="5" fill="#A5B4FC" />

      {/* Open book card */}
      <rect
        x="194"
        y="108"
        width="174"
        height="118"
        rx="14"
        fill="#F8FAFC"
      />
      <path
        d="M222 134C222 129.582 225.582 126 230 126H275C278.314 126 281 128.686 281 132V196C281 193.239 278.761 191 276 191H230C225.582 191 222 187.418 222 183V134Z"
        fill="#EEF2FF"
        stroke="#4F46E5"
        strokeWidth="1.6"
      />
      <path
        d="M340 134C340 129.582 336.418 126 332 126H287C283.686 126 281 128.686 281 132V196C281 193.239 283.239 191 286 191H332C336.418 191 340 187.418 340 183V134Z"
        fill="#FFFFFF"
        stroke="#0F172A"
        strokeWidth="1.6"
      />
      {/* Page text lines */}
      <rect x="234" y="141" width="34" height="4" rx="2" fill="#818CF8" />
      <rect x="234" y="151" width="36" height="4" rx="2" fill="#C7D2FE" />
      <rect x="234" y="161" width="28" height="4" rx="2" fill="#C7D2FE" />
      <rect x="294" y="141" width="34" height="4" rx="2" fill="#334155" />
      <rect x="294" y="151" width="32" height="4" rx="2" fill="#94A3B8" />
      <rect x="294" y="161" width="24" height="4" rx="2" fill="#94A3B8" />
      {/* Bookmark ribbon */}
      <path
        d="M318 126V146L323 142.5L328 146V126H318Z"
        fill="#4F46E5"
      />

      {/* Minimal book stack on shelf */}
      <rect x="52" y="182" width="122" height="14" rx="4" fill="#334155" />
      <rect x="64" y="198" width="110" height="14" rx="4" fill="#4F46E5" />
      <rect x="56" y="214" width="118" height="14" rx="4" fill="#475569" />
    </svg>
  )
}

function LoginBranding() {
  return (
    <section className="login-branding" aria-label="READIFY overview">
      <div className="login-branding__top">
        <Link to="/" className="login-brand">
          <BrandBookIcon className="login-brand__logo" />
          <span className="login-brand__name">READIFY</span>
        </Link>
      </div>

      <div className="login-branding__content">
        <span className="login-branding__eyebrow">Personal Digital Library</span>
        <h1 className="login-branding__heading">Welcome Back to READIFY</h1>
        <p className="login-branding__subtitle">
          Your personal library is waiting for you.
        </p>

        <div className="login-branding__visual">
          <LibraryIllustration />
        </div>
      </div>

      <div className="login-branding__footer">
        <p className="login-branding__tagline">
          Your Books. Your Progress. Your Journey.
        </p>
      </div>
    </section>
  )
}

export default LoginBranding
