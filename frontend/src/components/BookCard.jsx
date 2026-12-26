import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { resolveMediaUrl } from '../utils/mediaUrl'
import { ArrowRightIcon, BookOpenIcon, HeartIcon } from './DashboardIcons'
import { EditIcon, MoreVerticalIcon, TrashIcon } from './LibraryIcons'

const STATUS_META = {
  WANT_TO_READ: { label: 'Want to Read', className: 'lib-status--want' },
  READING: { label: 'Reading', className: 'lib-status--reading' },
  COMPLETED: { label: 'Completed', className: 'lib-status--completed' },
  ON_HOLD: { label: 'On Hold', className: 'lib-status--hold' },
}

function calculateProgress(currentPage, totalPages, backendPct) {
  if (typeof backendPct === 'number') return Math.round(backendPct)
  if (!totalPages || totalPages <= 0) return 0
  return Math.max(
    0,
    Math.min(100, Math.round((Number(currentPage || 0) / Number(totalPages)) * 100))
  )
}

function BookCard({
  book,
  onEditBook,
  onToggleFavourite,
  onRequestDelete,
}) {
  const navigate = useNavigate()
  const [menuOpen, setMenuOpen] = useState(false)
  const menuRef = useRef(null)

  useEffect(() => {
    if (!menuOpen) return undefined

    function handleOutside(event) {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setMenuOpen(false)
      }
    }

    function handleEsc(event) {
      if (event.key === 'Escape') {
        setMenuOpen(false)
      }
    }

    document.addEventListener('mousedown', handleOutside)
    document.addEventListener('keydown', handleEsc)
    return () => {
      document.removeEventListener('mousedown', handleOutside)
      document.removeEventListener('keydown', handleEsc)
    }
  }, [menuOpen])

  const statusKey = String(book.reading_status || 'WANT_TO_READ').toUpperCase()
  const statusInfo = STATUS_META[statusKey] || STATUS_META.WANT_TO_READ

  const currentPage = Number(book.current_page ?? 0)
  const totalPages = Number(book.total_pages ?? 0)
  const progress = calculateProgress(
    currentPage,
    totalPages,
    book.progress_percentage
  )
  const coverUrl = resolveMediaUrl(book.cover_image)
  const isFavourite = Boolean(book.is_favourite)
  const detailsPath = `/library/${book.id}`

  return (
    <article className="book-card">
      <div className="book-card__cover-stage">
        <Link
          to={detailsPath}
          state={{ book }}
          className="book-card__cover-link"
          aria-label={`View details for ${book.title}`}
        >
          <div className="book-card__artwork">
            {coverUrl ? (
              <img
                src={coverUrl}
                alt={`${book.title} cover`}
                className="book-card__cover-img"
              />
            ) : (
              <div className="book-card__cover-fallback" aria-hidden="true">
                <BookOpenIcon className="dash-icon-lg" />
              </div>
            )}
            <span className="book-card__spine-crease" aria-hidden="true" />
          </div>
        </Link>
      </div>

      <div className="book-card__body">
        <div className="book-card__top-row">
          <span className={`lib-status-badge ${statusInfo.className}`}>
            {statusInfo.label}
          </span>

          <div className="book-card__top-actions">
            <button
              type="button"
              className={`book-card__fav-btn${isFavourite ? ' is-favourite' : ''}`}
              aria-label={
                isFavourite ? 'Remove from favourites' : 'Add to favourites'
              }
              aria-pressed={isFavourite}
              onClick={() => onToggleFavourite?.(book)}
            >
              <HeartIcon className="dash-icon-sm" />
            </button>

            <div ref={menuRef} className="book-card__menu-wrap">
              <button
                type="button"
                className="book-card__menu-btn"
                aria-label={`Actions for ${book.title}`}
                aria-expanded={menuOpen}
                aria-haspopup="menu"
                onClick={() => setMenuOpen((prev) => !prev)}
              >
                <MoreVerticalIcon className="dash-icon-sm" />
              </button>

              {menuOpen && (
                <div className="book-card__menu" role="menu">
                  <button
                    type="button"
                    role="menuitem"
                    className="book-card__menu-item"
                    onClick={() => {
                      setMenuOpen(false)
                      navigate(detailsPath, { state: { book } })
                    }}
                  >
                    <BookOpenIcon className="dash-icon-sm" />
                    <span>View Details</span>
                  </button>

                  <button
                    type="button"
                    role="menuitem"
                    className="book-card__menu-item"
                    onClick={() => {
                      setMenuOpen(false)
                      onEditBook?.(book)
                    }}
                  >
                    <EditIcon className="dash-icon-sm" />
                    <span>Edit Book</span>
                  </button>

                  <button
                    type="button"
                    role="menuitem"
                    className="book-card__menu-item"
                    onClick={() => {
                      setMenuOpen(false)
                      onToggleFavourite?.(book)
                    }}
                  >
                    <HeartIcon className="dash-icon-sm" />
                    <span>
                      {isFavourite
                        ? 'Remove from Favourites'
                        : 'Add to Favourites'}
                    </span>
                  </button>

                  <div className="book-card__menu-divider" />

                  <button
                    type="button"
                    role="menuitem"
                    className="book-card__menu-item book-card__menu-item--danger"
                    onClick={() => {
                      setMenuOpen(false)
                      onRequestDelete?.(book)
                    }}
                  >
                    <TrashIcon className="dash-icon-sm" />
                    <span>Remove from Library</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="book-card__meta">
          <Link
            to={detailsPath}
            state={{ book }}
            className="book-card__title-link"
          >
            <h3 className="book-card__title">{book.title}</h3>
          </Link>
          <p className="book-card__author">{book.author}</p>
          {book.genre && (
            <span className="book-card__genre">{book.genre}</span>
          )}
        </div>

        <div className="book-card__progress">
          <p className="book-card__progress-text">
            {currentPage} / {totalPages} pages &bull;{' '}
            <span className="book-card__percent">{progress}%</span>
          </p>
          <div
            className="reading-progress-track"
            role="progressbar"
            aria-valuenow={progress}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label={`${book.title} progress`}
          >
            <div
              className="reading-progress-fill"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>

        <div className="book-card__footer-actions">
          <Link
            to={detailsPath}
            state={{ book }}
            className="book-card__details-link"
          >
            <span>View Details</span>
            <ArrowRightIcon className="book-card__details-arrow" />
          </Link>
        </div>
      </div>
    </article>
  )
}

export default BookCard
