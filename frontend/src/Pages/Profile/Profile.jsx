import { Link, useLocation, useNavigate } from 'react-router-dom'
import { CheckCircleIcon } from '../../components/DashboardIcons'
import { useAuth } from '../../context/useAuth'
import './Profile.css'

function Profile() {
  const location = useLocation()
  const navigate = useNavigate()
  const { user } = useAuth()

  const successNotice = location.state?.passwordChanged
    ? location.state?.message || 'Password updated successfully.'
    : ''

  const initials = user?.name
    ? user.name
        .split(' ')
        .map((part) => part[0])
        .join('')
        .slice(0, 2)
        .toUpperCase()
    : 'RD'

  return (
    <section className="profile-page" aria-label="User profile">
      <div className="profile-card">
        <div className="profile-card__header">
          <div className="profile-avatar" aria-hidden="true">
            {initials}
          </div>
          <div>
            <span className="page-shell__eyebrow">My Profile</span>
            <h1 className="profile-card__title">
              {user?.name || 'READIFY Member'}
            </h1>
            <p className="profile-card__subtitle">
              Manage your personal information and account password.
            </p>
          </div>
        </div>

        {successNotice && (
          <div className="profile-alert profile-alert--success" role="status">
            <CheckCircleIcon className="profile-alert__icon" />
            <span>{successNotice}</span>
          </div>
        )}

        {user && (
          <div className="profile-details">
            <div className="profile-detail-row">
              <span className="profile-detail-row__label">Name</span>
              <span className="profile-detail-row__value">{user.name}</span>
            </div>
            <div className="profile-detail-row">
              <span className="profile-detail-row__label">Email</span>
              <span className="profile-detail-row__value">{user.email}</span>
            </div>
            <div className="profile-detail-row">
              <span className="profile-detail-row__label">Account Status</span>
              <span className="profile-status-badge">
                {user.is_verified ? 'Verified' : 'Pending Verification'}
              </span>
            </div>
          </div>
        )}

        <div className="profile-card__actions">
          <button
            type="button"
            className="dash-btn dash-btn--primary"
            onClick={() => navigate('/change-password')}
          >
            Change Password
          </button>
          <Link to="/" className="dash-btn dash-btn--secondary">
            Back to Home
          </Link>
        </div>
      </div>
    </section>
  )
}

export default Profile
