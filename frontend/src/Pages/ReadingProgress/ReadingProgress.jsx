import { useCallback, useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { extractApiError } from '../../api/authApi'
import {
  fetchReadingBooks,
  fetchReadingStats,
  updateReadingProgress,
  updateReadingStatus,
} from '../../api/readingApi'
import {
  BookOpenIcon,
  CheckCircleIcon,
  TrendingUpIcon,
} from '../../components/DashboardIcons'
import { BookmarkIcon } from '../../components/LibraryIcons'
import StatCard from '../../components/StatCard'
import { resolveMediaUrl } from '../../utils/mediaUrl'
import { AlertCircleIcon } from '../Login/LoginIcons'
import '../Home/Home.css'
import './ReadingProgress.css'

const STATUS_TABS = [
  { value: 'CURRENTLY_READING', label: 'Currently Reading' },
  { value: 'ALL', label: 'All Books' },
  { value: 'COMPLETED', label: 'Completed' },
  { value: 'WANT_TO_READ', label: 'Want to Read' },
  { value: 'ON_HOLD', label: 'On Hold' },
]

const STATUS_BADGES = {
  WANT_TO_READ: { label: 'Want to Read', className: 'lib-status--want' },
  CURRENTLY_READING: {
    label: 'Currently Reading',
    className: 'lib-status--reading',
  },
  COMPLETED: { label: 'Completed', className: 'lib-status--completed' },
  ON_HOLD: { label: 'On Hold', className: 'lib-status--hold' },
}

function formatDate(isoString) {
  if (!isoString) return '—'
  const dt = new Date(isoString)
  if (Number.isNaN(dt.getTime())) return '—'
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(dt)
}

function ReadingProgress() {
  const location = useLocation()
  const preselectedId = location.state?.bookId || null

  const [statusFilter, setStatusFilter] = useState(
    preselectedId ? 'ALL' : 'CURRENTLY_READING'
  )
  const [books, setBooks] = useState([])
  const [stats, setStats] = useState({
    currently_reading: 0,
    completed_books: 0,
    total_pages_read: 0,
    total_pages_remaining: 0,
    average_progress: 0,
  })
  const [selectedId, setSelectedId] = useState(preselectedId)
  const [pageInput, setPageInput] = useState('')
  const [statusInput, setStatusInput] = useState('CURRENTLY_READING')

  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [apiError, setApiError] = useState('')
  const [formError, setFormError] = useState('')
  const [statusNotice, setStatusNotice] = useState('')

  const syncSelection = useCallback(
    (items, preferredId) => {
      if (!items.length) {
        setSelectedId(null)
        setPageInput('')
        return
      }
      const chosen =
        items.find((b) => b.id === preferredId) || items[0]
      setSelectedId(chosen.id)
      setPageInput(String(chosen.current_page ?? 0))
      setStatusInput(chosen.reading_status || 'CURRENTLY_READING')
    },
    []
  )

  const loadReadingData = useCallback(
    async (preferredId = selectedId) => {
      setIsLoading(true)
      setApiError('')
      try {
        const [items, statsData] = await Promise.all([
          fetchReadingBooks(statusFilter),
          fetchReadingStats(),
        ])
        setBooks(items)
        setStats(statsData)
        syncSelection(items, preferredId)
      } catch (error) {
        setApiError(
          extractApiError(error, 'Unable to load reading progress.')
        )
      } finally {
        setIsLoading(false)
      }
    },
    [statusFilter, selectedId, syncSelection]
  )

  useEffect(() => {
    let active = true
    Promise.all([fetchReadingBooks(statusFilter), fetchReadingStats()])
      .then(([items, statsData]) => {
        if (!active) return
        setBooks(items)
        setStats(statsData)
        const target =
          items.find((b) => b.id === preselectedId) || items[0] || null
        if (target) {
          setSelectedId(target.id)
          setPageInput(String(target.current_page ?? 0))
          setStatusInput(target.reading_status || 'CURRENTLY_READING')
        } else {
          setSelectedId(null)
          setPageInput('')
        }
        setApiError('')
      })
      .catch((error) => {
        if (active) {
          setApiError(
            extractApiError(error, 'Unable to load reading progress.')
          )
        }
      })
      .finally(() => {
        if (active) setIsLoading(false)
      })

    return () => {
      active = false
    }
  }, [statusFilter, preselectedId])

  const selectedBook = books.find((b) => b.id === selectedId) || null

  const handleSelectBook = (book) => {
    setSelectedId(book.id)
    setPageInput(String(book.current_page ?? 0))
    setStatusInput(book.reading_status || 'CURRENTLY_READING')
    setFormError('')
    setStatusNotice('')
  }

  const parsedPage = Number(pageInput)
  const previewValid =
    selectedBook &&
    pageInput !== '' &&
    Number.isInteger(parsedPage) &&
    parsedPage >= 0 &&
    parsedPage <= selectedBook.total_pages

  const previewPercent = previewValid
    ? Math.round((parsedPage / selectedBook.total_pages) * 100)
    : selectedBook
    ? Math.round(selectedBook.progress_percentage ?? 0)
    : 0

  const previewRemaining = previewValid
    ? Math.max(0, selectedBook.total_pages - parsedPage)
    : selectedBook
    ? selectedBook.remaining_pages ?? 0
    : 0

  const handleUpdateProgress = async (event) => {
    event.preventDefault()
    if (!selectedBook || isSaving) return

    setFormError('')
    setStatusNotice('')

    if (pageInput === '' || !Number.isInteger(parsedPage)) {
      setFormError('Please enter a valid whole page number.')
      return
    }
    if (parsedPage < 0) {
      setFormError('Current page cannot be negative.')
      return
    }
    if (parsedPage > selectedBook.total_pages) {
      setFormError(
        `Current page cannot exceed total pages (${selectedBook.total_pages}).`
      )
      return
    }

    setIsSaving(true)
    try {
      const response = await updateReadingProgress(selectedBook.id, parsedPage)
      const updated = response?.data
      setStatusNotice(
        updated?.reading_status === 'COMPLETED'
          ? `Congratulations! "${selectedBook.title}" marked as Completed (100%).`
          : `Updated "${selectedBook.title}" to page ${parsedPage} (${updated?.progress_percentage ?? previewPercent}%).`
      )
      await loadReadingData(selectedBook.id)
    } catch (error) {
      setFormError(extractApiError(error, 'Failed to update reading progress.'))
    } finally {
      setIsSaving(false)
    }
  }

  const handleMarkCompleted = async () => {
    if (!selectedBook || isSaving) return

    setFormError('')
    setStatusNotice('')
    setIsSaving(true)
    try {
      await updateReadingStatus(selectedBook.id, 'COMPLETED')
      setStatusNotice(`"${selectedBook.title}" marked as Completed (100%).`)
      await loadReadingData(selectedBook.id)
    } catch (error) {
      setFormError(extractApiError(error, 'Failed to mark book as completed.'))
    } finally {
      setIsSaving(false)
    }
  }

  const handleStatusChange = async (newStatus) => {
    if (!selectedBook || isSaving) return
    setStatusInput(newStatus)
    setFormError('')
    setStatusNotice('')
    setIsSaving(true)
    try {
      await updateReadingStatus(selectedBook.id, newStatus)
      setStatusNotice(`Updated reading status for "${selectedBook.title}".`)
      await loadReadingData(selectedBook.id)
    } catch (error) {
      setFormError(extractApiError(error, 'Failed to update reading status.'))
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <div className="progress-page">
      <header className="lib-header">
        <div className="lib-header__text">
          <h1 className="lib-header__title">Reading Progress</h1>
          <p className="lib-header__subtitle">
            Track your active reads, update pages read, and celebrate completed
            books.
          </p>
        </div>

        <Link to="/library" className="dash-btn dash-btn--secondary">
          Open My Library
        </Link>
      </header>

      {apiError && (
        <div className="dash-banner dash-banner--error" role="alert">
          <AlertCircleIcon className="dash-banner__icon" />
          <div className="dash-banner__body">{apiError}</div>
          <button
            type="button"
            className="dash-btn dash-btn--secondary dash-btn--sm"
            onClick={() => loadReadingData()}
          >
            Retry
          </button>
        </div>
      )}

      {statusNotice && (
        <div className="dash-banner dash-banner--success" role="status">
          <CheckCircleIcon className="dash-banner__icon" />
          <div className="dash-banner__body">{statusNotice}</div>
          <button
            type="button"
            className="dash-btn dash-btn--secondary dash-btn--sm"
            onClick={() => setStatusNotice('')}
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Reading Statistics */}
      <section aria-label="Reading statistics">
        {isLoading ? (
          <div className="progress-stats-grid">
            {Array.from({ length: 5 }).map((_, idx) => (
              <div key={idx} className="skeleton-card skeleton-stat" />
            ))}
          </div>
        ) : (
          <div className="progress-stats-grid">
            <StatCard
              label="Currently Reading"
              value={stats.currently_reading}
              icon={<BookOpenIcon className="dash-icon-md" />}
              accentTone="indigo"
            />
            <StatCard
              label="Completed Books"
              value={stats.completed_books}
              icon={<CheckCircleIcon className="dash-icon-md" />}
              accentTone="emerald"
            />
            <StatCard
              label="Total Pages Read"
              value={Number(stats.total_pages_read || 0).toLocaleString()}
              icon={<TrendingUpIcon className="dash-icon-md" />}
              accentTone="navy"
            />
            <StatCard
              label="Pages Remaining"
              value={Number(stats.total_pages_remaining || 0).toLocaleString()}
              icon={<BookmarkIcon className="dash-icon-md" />}
              accentTone="rose"
            />
            <StatCard
              label="Avg. Progress"
              value={`${stats.average_progress ?? 0}%`}
              icon={<TrendingUpIcon className="dash-icon-md" />}
              accentTone="indigo"
            />
          </div>
        )}
      </section>

      {/* Filter Tabs */}
      <div
        className="lib-status-tabs"
        role="tablist"
        aria-label="Filter reading tracker by status"
      >
        {STATUS_TABS.map((tab) => (
          <button
            key={tab.value}
            type="button"
            role="tab"
            aria-selected={statusFilter === tab.value}
            className={`lib-status-tab${
              statusFilter === tab.value ? ' is-active' : ''
            }`}
            onClick={() => setStatusFilter(tab.value)}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {isLoading ? (
        <div className="progress-layout">
          <div className="skeleton-card" style={{ height: '320px' }} />
          <div className="skeleton-card" style={{ height: '320px' }} />
        </div>
      ) : books.length === 0 ? (
        <div className="dash-empty-state">
          <div className="dash-empty-state__icon" aria-hidden="true">
            <BookOpenIcon className="dash-icon-lg" />
          </div>
          <p className="dash-empty-state__message">
            {statusFilter === 'CURRENTLY_READING'
              ? 'No books are currently marked as Currently Reading.'
              : 'No books found for this reading status.'}
          </p>
          <div className="dash-empty-state__actions">
            <Link to="/library" className="dash-btn dash-btn--primary">
              Go to My Library
            </Link>
            {statusFilter !== 'ALL' && (
              <button
                type="button"
                className="dash-btn dash-btn--secondary"
                onClick={() => setStatusFilter('ALL')}
              >
                Show All Library Books
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="progress-layout">
          {/* Left: Books List */}
          <div className="progress-books-list">
            {books.map((book) => {
              const isSelected = book.id === selectedId
              const statusKey = String(book.reading_status || '').toUpperCase()
              const badge =
                STATUS_BADGES[statusKey] || STATUS_BADGES.CURRENTLY_READING
              const pct = Math.round(book.progress_percentage ?? 0)

              return (
                <article
                  key={book.id}
                  className={`progress-book-item${
                    isSelected ? ' is-selected' : ''
                  }`}
                  onClick={() => handleSelectBook(book)}
                >
                  <div className="progress-book-item__cover">
                    {book.cover_image ? (
                      <img
                        src={resolveMediaUrl(book.cover_image)}
                        alt={`${book.title} cover`}
                      />
                    ) : (
                      <div className="book-cover-fallback" aria-hidden="true">
                        <BookOpenIcon className="dash-icon-md" />
                      </div>
                    )}
                  </div>

                  <div className="progress-book-item__body">
                    <div className="progress-book-item__top">
                      <div>
                        <h2 className="progress-book-item__title">
                          {book.title}
                        </h2>
                        <p className="progress-book-item__author">
                          {book.author}
                        </p>
                      </div>
                      <span className={`lib-status-badge progress-status-pill ${badge.className}`}>
                        {badge.label}
                      </span>
                    </div>

                    <div className="progress-book-item__metrics">
                      <span>
                        Page <strong>{book.current_page}</strong> of{' '}
                        <strong>{book.total_pages}</strong>
                      </span>
                      <span>
                        {book.remaining_pages} pages left
                      </span>
                      <span className="reading-card__percent">{pct}%</span>
                    </div>

                    <div
                      className="reading-progress-track"
                      role="progressbar"
                      aria-valuenow={pct}
                      aria-valuemin={0}
                      aria-valuemax={100}
                    >
                      <div
                        className="reading-progress-fill"
                        style={{ width: `${pct}%` }}
                      />
                    </div>

                    <div className="progress-book-item__footer">
                      <span>Last updated: {formatDate(book.updated_at)}</span>
                      <button
                        type="button"
                        className="lib-clear-btn"
                        onClick={(e) => {
                          e.stopPropagation()
                          handleSelectBook(book)
                        }}
                      >
                        Update Progress
                      </button>
                    </div>
                  </div>
                </article>
              )
            })}
          </div>

          {/* Right: Update Progress Panel */}
          {selectedBook && (
            <aside
              className="dash-card progress-editor"
              aria-label="Update reading progress"
            >
              <span className="page-shell__eyebrow">Update Progress</span>
              <h2 className="progress-editor__title">{selectedBook.title}</h2>
              <p className="progress-editor__author">
                by {selectedBook.author} • {selectedBook.total_pages} pages
              </p>

              {formError && (
                <div className="dash-banner dash-banner--error" role="alert">
                  <AlertCircleIcon className="dash-banner__icon" />
                  <span>{formError}</span>
                </div>
              )}

              <div className="progress-editor__preview">
                <div className="progress-editor__preview-row">
                  <span>Updated Progress</span>
                  <strong>{previewPercent}%</strong>
                </div>
                <div
                  className="reading-progress-track"
                  role="progressbar"
                  aria-valuenow={previewPercent}
                  aria-valuemin={0}
                  aria-valuemax={100}
                >
                  <div
                    className="reading-progress-fill"
                    style={{ width: `${previewPercent}%` }}
                  />
                </div>
                <span className="progress-editor__remaining">
                  {previewRemaining} remaining pages
                </span>
              </div>

              <form
                className="progress-editor__form"
                onSubmit={handleUpdateProgress}
                noValidate
              >
                <div className="dash-modal__field">
                  <label htmlFor="progress-select-book">Select Book</label>
                  <select
                    id="progress-select-book"
                    value={selectedBook.id}
                    onChange={(e) => {
                      const found = books.find(
                        (b) => b.id === Number(e.target.value)
                      )
                      if (found) handleSelectBook(found)
                    }}
                    disabled={isSaving}
                  >
                    {books.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.title}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="dash-modal__field">
                  <label htmlFor="progress-current-page">
                    Current Page (0 – {selectedBook.total_pages})
                  </label>
                  <input
                    id="progress-current-page"
                    type="number"
                    min="0"
                    max={selectedBook.total_pages}
                    value={pageInput}
                    onChange={(e) => {
                      setPageInput(e.target.value)
                      if (formError) setFormError('')
                    }}
                    disabled={isSaving}
                  />
                </div>

                <button
                  type="submit"
                  className="dash-btn dash-btn--primary"
                  disabled={isSaving}
                >
                  {isSaving ? 'Updating...' : 'Update Reading Progress'}
                </button>
              </form>

              <div className="progress-editor__divider" />

              <div className="dash-modal__field">
                <label htmlFor="progress-status-select">Reading Status</label>
                <select
                  id="progress-status-select"
                  value={statusInput}
                  onChange={(e) => handleStatusChange(e.target.value)}
                  disabled={isSaving}
                >
                  <option value="WANT_TO_READ">Want to Read</option>
                  <option value="CURRENTLY_READING">Currently Reading</option>
                  <option value="COMPLETED">Completed</option>
                  <option value="ON_HOLD">On Hold</option>
                </select>
              </div>

              {selectedBook.reading_status !== 'COMPLETED' && (
                <button
                  type="button"
                  className="dash-btn dash-btn--subtle"
                  onClick={handleMarkCompleted}
                  disabled={isSaving}
                >
                  <CheckCircleIcon className="dash-icon-sm" />
                  <span>Mark as Completed</span>
                </button>
              )}
            </aside>
          )}
        </div>
      )}
    </div>
  )
}

export default ReadingProgress
