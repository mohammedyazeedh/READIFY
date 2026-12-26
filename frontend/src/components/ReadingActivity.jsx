import { Link } from 'react-router-dom'
import { AlertCircleIcon } from '../Pages/Login/LoginIcons'
import { TrendingUpIcon } from './DashboardIcons'

const PERIOD_OPTIONS = [
  { value: 'weekly', label: 'Weekly' },
  { value: 'monthly', label: 'Monthly' },
  { value: 'yearly', label: 'Yearly' },
]

function ReadingActivity({
  period = 'weekly',
  stats = null,
  isLoading = false,
  errorMessage = '',
  signedIn = true,
  onPeriodChange,
  onRetry,
}) {
  const series = Array.isArray(stats?.series) ? stats.series : []
  const totalPagesRead = Number(stats?.total_pages_read ?? 0)
  const totalBooksCompleted = Number(stats?.total_books_completed ?? 0)
  const totalBooksAdded = Number(stats?.total_books_added ?? 0)
  const hasActivity =
    totalPagesRead > 0 || totalBooksCompleted > 0 || totalBooksAdded > 0

  let metricKey = 'pages_read'
  let metricLabel = 'Pages Read'
  if (totalPagesRead === 0 && totalBooksCompleted > 0) {
    metricKey = 'books_completed'
    metricLabel = 'Books Completed'
  } else if (
    totalPagesRead === 0 &&
    totalBooksCompleted === 0 &&
    totalBooksAdded > 0
  ) {
    metricKey = 'books_added'
    metricLabel = 'Books Added'
  }

  const maxVal = Math.max(
    1,
    ...series.map((item) => Number(item?.[metricKey] ?? 0))
  )
  const midVal = Math.ceil(maxVal / 2)

  return (
    <section
      className="dash-section dash-card"
      aria-labelledby="reading-statistics-heading"
    >
      <div className="dash-section__header stats-panel__header">
        <div>
          <h2 id="reading-statistics-heading" className="dash-section__title">
            Reading Statistics
          </h2>
          <p className="dash-section__subtitle">
            {stats?.period_label
              ? `${stats.period_label} • ${metricLabel}`
              : 'Your reading activity from tracked library records.'}
          </p>
        </div>

        <div
          className="stats-period-tabs"
          role="tablist"
          aria-label="Reading statistics period"
        >
          {PERIOD_OPTIONS.map((option) => {
            const isActive = period === option.value
            return (
              <button
                key={option.value}
                type="button"
                role="tab"
                aria-selected={isActive}
                className={`stats-period-tab ${
                  isActive ? 'stats-period-tab--active' : ''
                }`}
                onClick={() => onPeriodChange?.(option.value)}
                disabled={isLoading || !signedIn}
              >
                {option.label}
              </button>
            )
          })}
        </div>
      </div>

      <div className="activity-metrics">
        <div className="activity-metric">
          <span className="activity-metric__label">Pages Read</span>
          <span className="activity-metric__value tabular-nums">
            {totalPagesRead.toLocaleString()}
          </span>
        </div>
        <div className="activity-metric">
          <span className="activity-metric__label">Books Completed</span>
          <span className="activity-metric__value tabular-nums">
            {totalBooksCompleted}
          </span>
        </div>
        <div className="activity-metric">
          <span className="activity-metric__label">Books Added</span>
          <span className="activity-metric__value tabular-nums">
            {totalBooksAdded}
          </span>
        </div>
      </div>

      {errorMessage ? (
        <div className="dash-banner dash-banner--error" role="alert">
          <AlertCircleIcon className="dash-banner__icon" />
          <div className="dash-banner__body">{errorMessage}</div>
          <button
            type="button"
            className="dash-btn dash-btn--secondary dash-btn--sm"
            onClick={onRetry}
          >
            Retry
          </button>
        </div>
      ) : !signedIn ? (
        <div className="activity-empty">
          <p>
            Sign in to view your weekly, monthly, and yearly reading statistics.{' '}
            <Link to="/login" className="stats-empty-link">
              Sign In
            </Link>
          </p>
        </div>
      ) : isLoading ? (
        <div
          className="stats-chart-skeleton"
          aria-busy="true"
          aria-label="Loading reading statistics"
        >
          {Array.from({ length: period === 'yearly' ? 12 : 7 }).map((_, idx) => (
            <div key={idx} className="skeleton-card stats-chart-skeleton__bar" />
          ))}
        </div>
      ) : !hasActivity || series.length === 0 ? (
        <div className="activity-empty">
          <span className="dash-pill-icon" aria-hidden="true">
            <TrendingUpIcon className="dash-icon-sm" />
          </span>
          <p>
            No reading activity recorded for this {period} period yet. Update
            your current page or book status to see your statistics here.
          </p>
        </div>
      ) : (
        <div className="stats-chart-wrap" aria-label={`${metricLabel} chart`}>
          <div className="stats-chart-y-axis" aria-hidden="true">
            <span>{maxVal}</span>
            <span>{midVal}</span>
            <span>0</span>
          </div>

          <div className="stats-chart-plot">
            <div className="stats-chart-gridlines" aria-hidden="true">
              <div className="stats-chart-gridline" />
              <div className="stats-chart-gridline" />
              <div className="stats-chart-gridline" />
            </div>

            <div
              className="stats-chart-bars"
              style={{
                gridTemplateColumns: `repeat(${series.length}, minmax(0, 1fr))`,
              }}
            >
              {series.map((item) => {
                const value = Number(item?.[metricKey] ?? 0)
                const heightPct =
                  value > 0
                    ? Math.max(8, Math.round((value / maxVal) * 100))
                    : 0
                const tooltipText = `${item.full_label}: ${item.pages_read} pages read, ${item.books_completed} completed, ${item.books_added} added`

                return (
                  <div
                    key={item.label}
                    className="stats-chart-col"
                    title={tooltipText}
                  >
                    <div className="stats-chart-bar-area">
                      {value > 0 && (
                        <span className="stats-chart-value">{value}</span>
                      )}
                      <div
                        className={`stats-chart-bar ${
                          value === 0 ? 'stats-chart-bar--zero' : ''
                        }`}
                        style={{ height: `${heightPct}%` }}
                        aria-label={tooltipText}
                      />
                    </div>
                    <span className="stats-chart-label">{item.label}</span>
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      )}
    </section>
  )
}

export default ReadingActivity
