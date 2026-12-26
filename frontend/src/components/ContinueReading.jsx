import { Link, useNavigate } from 'react-router-dom'
import { ArrowRightIcon, BookOpenIcon } from './DashboardIcons'
import { resolveMediaUrl } from '../utils/mediaUrl'

function calculateProgress(currentPage, totalPages, backendPct) {
  if (typeof backendPct === 'number') return Math.round(backendPct)
  if (!totalPages || totalPages <= 0) return 0
  return Math.max(
    0,
    Math.min(100, Math.round((Number(currentPage || 0) / Number(totalPages)) * 100))
  )
}

function ContinueReading({ books = [] }) {
  const navigate = useNavigate()

  const activeBooks = [...books]
    .filter((book) => String(book.reading_status).toUpperCase() === 'READING')
    .sort((a, b) => {
      const dateA = new Date(a.created_at || 0).getTime()
      const dateB = new Date(b.created_at || 0).getTime()
      return dateB - dateA
    })
    .slice(0, 4)

  return (
    <section className="dash-section" aria-labelledby="continue-reading-heading">
      <div className="dash-section__header">
        <div>
          <h2 id="continue-reading-heading" className="dash-section__title">
            Continue Reading
          </h2>
          <p className="dash-section__subtitle">
            Pick up right where you left off in your current books.
          </p>
        </div>
        <Link to="/library?status=READING" className="dash-section__link">
          <span>View All</span>
          <ArrowRightIcon className="dash-icon-sm" />
        </Link>
      </div>

      {activeBooks.length === 0 ? (
        <div className="dash-empty-state">
          <div className="dash-empty-state__icon" aria-hidden="true">
            <BookOpenIcon className="dash-icon-lg" />
          </div>
          <p className="dash-empty-state__message">
            You do not have any books currently being read.
          </p>
          <div className="dash-empty-state__actions">
            <Link to="/library" className="dash-pill-btn dash-pill-btn--primary">
              Explore My Library
            </Link>
          </div>
        </div>
      ) : (
        <div className="continue-grid">
          {activeBooks.map((book) => {
            const currentPage = Number(book.current_page ?? 0)
            const totalPages = Number(book.total_pages ?? 0)
            const progress = calculateProgress(
              currentPage,
              totalPages,
              book.progress_percentage
            )
            const coverUrl = resolveMediaUrl(book.cover_image)

            return (
              <article
                key={book.id}
                className="reading-card"
                onClick={() =>
                  navigate(`/library/${book.id}`, { state: { book } })
                }
              >
                <div className="reading-card__cover">
                  {coverUrl ? (
                    <img src={coverUrl} alt={`${book.title} cover`} />
                  ) : (
                    <div className="book-cover-fallback" aria-hidden="true">
                      <BookOpenIcon className="dash-icon-md" />
                    </div>
                  )}
                  <span className="reading-card__spine" aria-hidden="true" />
                </div>

                <div className="reading-card__body">
                  <div className="reading-card__meta">
                    <span className="home-status-badge home-status-badge--reading">
                      Reading
                    </span>
                    <h3 className="reading-card__title">{book.title}</h3>
                    <p className="reading-card__author">{book.author}</p>
                  </div>

                  <div className="reading-card__progress-wrap">
                    <p className="reading-card__progress-text">
                      <span className="tabular-nums">
                        {currentPage} / {totalPages} pages
                      </span>
                      {' • '}
                      <span className="reading-card__percent tabular-nums">
                        {progress}%
                      </span>
                    </p>
                    <div
                      className="reading-progress-track"
                      role="progressbar"
                      aria-valuenow={progress}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-label={`${book.title} reading progress`}
                    >
                      <div
                        className="reading-progress-fill"
                        style={{ width: `${progress}%` }}
                      />
                    </div>
                  </div>

                  <button
                    type="button"
                    className="reading-card__cta"
                    onClick={(event) => {
                      event.stopPropagation()
                      navigate(`/library/${book.id}`, { state: { book } })
                    }}
                  >
                    <span>Continue Reading</span>
                    <ArrowRightIcon className="dash-icon-sm" />
                  </button>
                </div>
              </article>
            )
          })}
        </div>
      )}
    </section>
  )
}

export default ContinueReading
