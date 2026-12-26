import { Link, useNavigate } from 'react-router-dom'
import { ArrowRightIcon, LibraryBooksIcon, PlusIcon } from './DashboardIcons'
import { resolveMediaUrl } from '../utils/mediaUrl'

const STATUS_LABELS = {
  READING: { text: 'Currently Reading', className: 'status-pill--reading' },
  COMPLETED: { text: 'Completed', className: 'status-pill--completed' },
  WANT_TO_READ: { text: 'Want to Read', className: 'status-pill--planned' },
  ON_HOLD: { text: 'On Hold', className: 'status-pill--planned' },
}

function RecentBooks({ books = [], signedIn = true, onAddBook }) {
  const navigate = useNavigate()

  const sortedBooks = [...books]
    .sort((a, b) => {
      const dateA = new Date(a.created_at || 0).getTime()
      const dateB = new Date(b.created_at || 0).getTime()
      return dateB - dateA
    })
    .slice(0, 4)

  return (
    <section className="dash-section" aria-labelledby="recent-books-heading">
      <div className="dash-section__header">
        <div>
          <h2 id="recent-books-heading" className="dash-section__title">
            Recently Added Books
          </h2>
          <p className="dash-section__subtitle">
            The latest additions to your personal collection.
          </p>
        </div>
        <Link to="/library" className="dash-section__link">
          <span>View All</span>
          <ArrowRightIcon className="dash-icon-sm" />
        </Link>
      </div>

      {sortedBooks.length === 0 ? (
        <div className="dash-empty-state dash-empty-state--compact">
          <div className="dash-empty-state__icon" aria-hidden="true">
            <LibraryBooksIcon className="dash-icon-lg" />
          </div>
          <p className="dash-empty-state__message">
            No books in your library yet. Add your first book to get started.
          </p>
          <div className="dash-empty-state__actions">
            {signedIn ? (
              <button
                type="button"
                className="dash-pill-btn dash-pill-btn--primary"
                onClick={onAddBook}
              >
                <PlusIcon className="dash-icon-sm" />
                <span>Add Book</span>
              </button>
            ) : (
              <Link to="/login" className="dash-pill-btn dash-pill-btn--primary">
                Sign In to Add Book
              </Link>
            )}
          </div>
        </div>
      ) : (
        <div className="recent-books-grid">
          {sortedBooks.map((book) => {
            const rawStatus = String(book.reading_status || '').toUpperCase()
            const statusInfo = STATUS_LABELS[rawStatus] || {
              text: book.reading_status || 'Saved',
              className: 'status-pill--planned',
            }
            const coverUrl = resolveMediaUrl(book.cover_image)
            const detailsPath = `/library/${book.id}`

            return (
              <article
                key={book.id}
                className="recent-book-card recent-book-card--interactive"
                onClick={() => navigate(detailsPath, { state: { book } })}
              >
                <div className="recent-book-card__cover-stage">
                  <div className="recent-book-card__cover">
                    {coverUrl ? (
                      <img src={coverUrl} alt={`${book.title} cover`} />
                    ) : (
                      <div className="book-cover-fallback" aria-hidden="true">
                        <LibraryBooksIcon className="dash-icon-md" />
                      </div>
                    )}
                    <span
                      className="recent-book-card__spine"
                      aria-hidden="true"
                    />
                  </div>
                </div>
                <div className="recent-book-card__info">
                  <span className={`status-pill ${statusInfo.className}`}>
                    {statusInfo.text}
                  </span>
                  <h3 className="recent-book-card__title">{book.title}</h3>
                  <p className="recent-book-card__author">{book.author}</p>
                </div>
                <div className="recent-book-card__footer">
                  <Link
                    to={detailsPath}
                    state={{ book }}
                    className="recent-book-card__details-link"
                    onClick={(event) => event.stopPropagation()}
                  >
                    <span>View Details</span>
                    <ArrowRightIcon className="recent-book-card__details-arrow" />
                  </Link>
                </div>
              </article>
            )
          })}
        </div>
      )}
    </section>
  )
}

export default RecentBooks
