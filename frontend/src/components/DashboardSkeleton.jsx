function DashboardSkeleton() {
  return (
    <div className="home-dashboard" aria-busy="true" aria-label="Loading dashboard">
      <div className="skeleton-card skeleton-header" />

      <div className="stats-grid home-stats-grid">
        <div className="skeleton-card skeleton-stat" />
        <div className="skeleton-card skeleton-stat" />
        <div className="skeleton-card skeleton-stat" />
        <div className="skeleton-card skeleton-stat" />
      </div>

      <div className="home-main-grid">
        <div className="home-main-primary">
          <div className="skeleton-card skeleton-section" />
          <div className="skeleton-card skeleton-section" />
        </div>
        <div className="home-main-sidebar">
          <div className="skeleton-card skeleton-panel" />
        </div>
      </div>
    </div>
  )
}

export default DashboardSkeleton
