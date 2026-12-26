import { useCallback, useEffect, useState } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'
import { extractApiError } from '../../api/authApi'
import { addToFavourites, removeFromFavourites } from '../../api/favouritesApi'
import { fetchLibraryItem } from '../../api/libraryApi'
import { deleteNote, getBookNotes } from '../../api/notesApi'
import {
  BookOpenIcon,
  CheckCircleIcon,
  HeartIcon,
  PlusIcon,
} from '../../components/DashboardIcons'
import DeleteNoteModal from '../../components/DeleteNoteModal'
import EditProgressModal from '../../components/EditProgressModal'
import { ChevronLeftIcon, EditIcon, TrashIcon } from '../../components/LibraryIcons'
import NoteModal from '../../components/NoteModal'
import { resolveMediaUrl } from '../../utils/mediaUrl'
import { AlertCircleIcon } from '../Login/LoginIcons'
import '../Home/Home.css'
import './BookDetails.css'

const STATUS_LABELS = {
  WANT_TO_READ: 'Want to Read',
  READING: 'Currently Reading',
  COMPLETED: 'Completed',
  ON_HOLD: 'On Hold',
}

function formatNoteDate(isoString) {
  if (!isoString) return '—'
  const date = new Date(isoString)
  if (Number.isNaN(date.getTime())) return '—'
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(date)
}

function BookDetails() {
  const { bookId } = useParams()
  const location = useLocation()
  const initialBook = location.state?.book || null

  const [book, setBook] = useState(initialBook)
  const [isLoading, setIsLoading] = useState(!initialBook)
  const [isTogglingFav, setIsTogglingFav] = useState(false)
  const [isProgressModalOpen, setIsProgressModalOpen] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')
  const [progressSuccess, setProgressSuccess] = useState('')

  const [bookNotes, setBookNotes] = useState([])
  const [loadedNotesBookId, setLoadedNotesBookId] = useState(null)
  const [notesRefreshing, setNotesRefreshing] = useState(false)
  const [notesError, setNotesError] = useState('')
  const [notesSuccess, setNotesSuccess] = useState('')
  const [noteModalOpen, setNoteModalOpen] = useState(false)
  const [editingNote, setEditingNote] = useState(null)
  const [noteToDelete, setNoteToDelete] = useState(null)
  const [isDeletingNote, setIsDeletingNote] = useState(false)

  const targetBookId = book?.book_id
  const notesLoading =
    notesRefreshing ||
    Boolean(targetBookId && loadedNotesBookId !== targetBookId)

  const loadNotesForBook = useCallback(async () => {
    if (!targetBookId) return
    setNotesRefreshing(true)
    setNotesError('')
    try {
      const items = await getBookNotes(targetBookId)
      setBookNotes(items)
      setLoadedNotesBookId(targetBookId)
    } catch (error) {
      setNotesError(
        extractApiError(error, 'Unable to load notes for this book.')
      )
    } finally {
      setNotesRefreshing(false)
    }
  }, [targetBookId])

  useEffect(() => {
    if (!targetBookId) return undefined
    let active = true
    getBookNotes(targetBookId)
      .then((items) => {
        if (!active) return
        setBookNotes(items)
        setNotesError('')
      })
      .catch((error) => {
        if (active) {
          setNotesError(
            extractApiError(error, 'Unable to load notes for this book.')
          )
        }
      })
      .finally(() => {
        if (active) {
          setLoadedNotesBookId(targetBookId)
        }
      })
    return () => {
      active = false
    }
  }, [targetBookId])

  const handleConfirmDeleteNote = async (note) => {
    setIsDeletingNote(true)
    setNotesError('')
    try {
      await deleteNote(note.id)
      setNoteToDelete(null)
      setNotesSuccess(`Deleted note "${note.title}".`)
      await loadNotesForBook()
    } catch (error) {
      setNotesError(extractApiError(error, 'Failed to delete note.'))
    } finally {
      setIsDeletingNote(false)
    }
  }

  const loadBookDetails = useCallback(async () => {
    setIsLoading(true)
    setErrorMessage('')
    try {
      const item = await fetchLibraryItem(bookId)
      if (item) {
        setBook(item)
      }
    } catch (error) {
      setErrorMessage(extractApiError(error))
    } finally {
      setIsLoading(false)
    }
  }, [bookId])

  useEffect(() => {
    let active = true
    fetchLibraryItem(bookId)
      .then((item) => {
        if (!active || !item) return
        setBook(item)
        setErrorMessage('')
      })
      .catch((error) => {
        if (active) {
          setErrorMessage(extractApiError(error))
        }
      })
      .finally(() => {
        if (active) {
          setIsLoading(false)
        }
      })

    return () => {
      active = false
    }
  }, [bookId])

  const handleToggleFavourite = async () => {
    if (!book || isTogglingFav) return
    setIsTogglingFav(true)
    setErrorMessage('')
    try {
      if (book.is_favourite) {
        await removeFromFavourites(book.book_id)
      } else {
        await addToFavourites(book.book_id)
      }
      setBook((prev) =>
        prev ? { ...prev, is_favourite: !prev.is_favourite } : prev
      )
    } catch (error) {
      setErrorMessage(
        extractApiError(error, 'Unable to update favourite status.')
      )
    } finally {
      setIsTogglingFav(false)
    }
  }

  if (isLoading) {
    return (
      <section className="book-details-page" aria-busy="true">
        <div className="skeleton-card" style={{ height: '360px' }} />
      </section>
    )
  }

  if (!book) {
    return (
      <section className="book-details-page">
        <Link to="/library" className="book-details__back">
          <ChevronLeftIcon className="dash-icon-sm" />
          <span>Back to My Library</span>
        </Link>

        <div className="dash-banner dash-banner--error" role="alert">
          <AlertCircleIcon className="dash-banner__icon" />
          <div className="dash-banner__body">
            {errorMessage || 'The requested book could not be found.'}
          </div>
          <button
            type="button"
            className="dash-btn dash-btn--secondary dash-btn--sm"
            onClick={loadBookDetails}
          >
            Retry
          </button>
        </div>
      </section>
    )
  }

  const currentPage = Number(book.current_page ?? 0)
  const totalPages = Number(book.total_pages ?? 0)
  const rawPct = totalPages > 0 ? (currentPage / totalPages) * 100 : 0
  const progress = Math.max(0, Math.min(100, Math.round(rawPct)))
  const coverUrl = resolveMediaUrl(book.cover_image)
  const statusKey = String(book.reading_status || 'WANT_TO_READ').toUpperCase()

  const metadataFields = [
    { label: 'Genre', value: book.genre },
    { label: 'Publisher', value: book.publisher },
    { label: 'Published Year', value: book.published_year },
    { label: 'Total Pages', value: totalPages || null },
    { label: 'Purchase Date', value: book.purchase_date },
    {
      label: 'Purchase Price',
      value:
        book.purchase_price !== null && book.purchase_price !== undefined
          ? `$${book.purchase_price}`
          : null,
    },
    {
      label: 'Reading Status',
      value: STATUS_LABELS[statusKey] || book.reading_status,
    },
  ]

  return (
    <section className="book-details-page" aria-label="Book details">
      <Link to="/library" className="book-details__back">
        <ChevronLeftIcon className="dash-icon-sm" />
        <span>Back to My Library</span>
      </Link>

      {errorMessage && (
        <div className="dash-banner dash-banner--error" role="alert">
          <AlertCircleIcon className="dash-banner__icon" />
          <div className="dash-banner__body">{errorMessage}</div>
          <button
            type="button"
            className="dash-btn dash-btn--secondary dash-btn--sm"
            onClick={loadBookDetails}
          >
            Retry
          </button>
        </div>
      )}

      <div className="book-details-card">
        <div className="book-details__cover">
          {coverUrl ? (
            <img src={coverUrl} alt={`${book.title} cover`} />
          ) : (
            <div className="book-card__cover-fallback" aria-hidden="true">
              <BookOpenIcon className="dash-icon-lg" />
            </div>
          )}
          <button
            type="button"
            className={`book-details__fav-btn ${book.is_favourite ? 'is-favourite' : ''
              }`}
            aria-label={
              book.is_favourite
                ? `Remove ${book.title} from favourites`
                : `Add ${book.title} to favourites`
            }
            aria-pressed={Boolean(book.is_favourite)}
            title={
              book.is_favourite
                ? 'Unlike (Remove from Favourites)'
                : 'Like (Add to Favourites)'
            }
            onClick={handleToggleFavourite}
            disabled={isTogglingFav}
          >
            <HeartIcon className="dash-icon-sm" />
          </button>
        </div>

        <div className="book-details__content">
          <span className="page-shell__eyebrow">
            {STATUS_LABELS[statusKey] || 'Library Book'}
          </span>
          <h1 className="book-details__title">{book.title}</h1>
          <p className="book-details__author">by {book.author}</p>

          <div className="book-details__progress-box">
            <div className="book-card__progress-row">
              <span>
                Pages Read: <strong>{currentPage}</strong>/{totalPages}
              </span>
              <span className="book-card__percent"> {progress}%</span>
            </div>
            <div
              className="reading-progress-track"
              role="progressbar"
              aria-valuenow={progress}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="Reading progress"
            >
              <div
                className="reading-progress-fill"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>

          {book.description && (
            <p className="book-details__description">{book.description}</p>
          )}

          {/* Reading Progress Section */}
          <section
            className="book-progress-section"
            aria-labelledby="book-reading-progress-heading"
          >
            <div className="book-progress-section__header">
              <div>
                <h2
                  id="book-reading-progress-heading"
                  className="book-progress-section__title"
                >
                  Reading Progress
                </h2>
                <p className="book-progress-section__subtitle">
                  Status:{' '}
                  <strong>
                    {STATUS_LABELS[statusKey] || book.reading_status}
                  </strong>{' '}
                  &bull; Current Page: <strong>{currentPage}</strong> /{' '}
                  {totalPages}
                </p>
              </div>

              <div className="book-progress-section__actions">
                <span className="book-progress-section__badge">
                  {STATUS_LABELS[statusKey] || book.reading_status}
                </span>
                <button
                  type="button"
                  className="book-progress-section__edit-btn"
                  aria-label={`Edit reading status for ${book.title}`}
                  title="Edit reading status & progress"
                  onClick={() => {
                    setProgressSuccess('')
                    setIsProgressModalOpen(true)
                  }}
                >
                  <EditIcon className="dash-icon-sm" />
                </button>
              </div>
            </div>

            {progressSuccess && (
              <div className="dash-banner dash-banner--success" role="status">
                <CheckCircleIcon className="dash-banner__icon" />
                <div className="dash-banner__body">{progressSuccess}</div>
              </div>
            )}
          </section>

          <dl className="book-details__meta-grid">
            {metadataFields.map((field) => (
              <div key={field.label} className="book-details__meta-item">
                <dt>{field.label}</dt>
                <dd>{field.value ?? '—'}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>

      <EditProgressModal
        book={isProgressModalOpen ? book : null}
        onClose={() => setIsProgressModalOpen(false)}
        onSaved={(updatedBook, message) => {
          if (updatedBook) {
            setBook(updatedBook)
          }
          setProgressSuccess(
            message || 'Reading progress updated successfully.'
          )
        }}
      />

      {/* Personal Notes Section */}
      <section
        className="book-notes-section"
        aria-labelledby="book-notes-heading"
      >
        <div className="book-notes-section__header">
          <div>
            <h2 id="book-notes-heading" className="book-notes-section__title">
              My Notes
            </h2>
            <p className="book-notes-section__subtitle">
              Your reflections, quotes, and personal highlights for{' '}
              <strong>{book.title}</strong>.
            </p>
          </div>

          <button
            type="button"
            className="dash-btn dash-btn--primary"
            onClick={() => {
              setNotesSuccess('')
              setEditingNote(null)
              setNoteModalOpen(true)
            }}
          >
            <PlusIcon className="dash-icon-sm" />
            <span>Add Note</span>
          </button>
        </div>

        {notesError && !errorMessage && (
          <div className="dash-banner dash-banner--error" role="alert">
            <AlertCircleIcon className="dash-banner__icon" />
            <div className="dash-banner__body">{notesError}</div>
            <button
              type="button"
              className="dash-btn dash-btn--secondary dash-btn--sm"
              onClick={loadNotesForBook}
            >
              Retry
            </button>
          </div>
        )}

        {notesSuccess && (
          <div className="dash-banner dash-banner--success" role="status">
            <CheckCircleIcon className="dash-banner__icon" />
            <div className="dash-banner__body">{notesSuccess}</div>
            <button
              type="button"
              className="dash-btn dash-btn--secondary dash-btn--sm"
              onClick={() => setNotesSuccess('')}
            >
              Dismiss
            </button>
          </div>
        )}

        {notesLoading ? (
          <div className="book-notes-list" aria-busy="true">
            <div className="skeleton-card" style={{ height: '112px' }} />
            <div className="skeleton-card" style={{ height: '112px' }} />
          </div>
        ) : bookNotes.length === 0 ? (
          <div className="book-notes-empty">
            <p className="book-notes-empty__title">No notes for this book yet</p>
            <p className="book-notes-empty__desc">
              Capture your thoughts, ideas, and favourite passages as you read.
            </p>
            <button
              type="button"
              className="dash-btn dash-btn--secondary dash-btn--sm"
              onClick={() => {
                setEditingNote(null)
                setNoteModalOpen(true)
              }}
            >
              <PlusIcon className="dash-icon-sm" />
              <span>Add Your First Note</span>
            </button>
          </div>
        ) : (
          <div className="book-notes-list">
            {bookNotes.map((note) => (
              <article key={note.id} className="book-note-item">
                <div className="book-note-item__top">
                  <div>
                    <h3 className="book-note-item__title">{note.title}</h3>
                    <span className="book-note-item__date tabular-nums">
                      Updated {formatNoteDate(note.updated_at || note.created_at)}
                    </span>
                  </div>

                  <div className="book-note-item__actions">
                    <button
                      type="button"
                      className="book-note-item__action-btn"
                      aria-label={`Edit note ${note.title}`}
                      title="Edit note"
                      onClick={() => {
                        setNotesSuccess('')
                        setEditingNote(note)
                        setNoteModalOpen(true)
                      }}
                    >
                      <EditIcon className="dash-icon-sm" />
                    </button>
                    <button
                      type="button"
                      className="book-note-item__action-btn book-note-item__action-btn--danger"
                      aria-label={`Delete note ${note.title}`}
                      title="Delete note"
                      onClick={() => setNoteToDelete(note)}
                    >
                      <TrashIcon className="dash-icon-sm" />
                    </button>
                  </div>
                </div>
                <p className="book-note-item__content">{note.content}</p>
              </article>
            ))}
          </div>
        )}
      </section>

      <NoteModal
        isOpen={noteModalOpen}
        initialNote={editingNote}
        preselectedBookId={book.book_id}
        preselectedBookTitle={book.title}
        lockBook
        onClose={() => {
          setNoteModalOpen(false)
          setEditingNote(null)
        }}
        onSaved={(_saved, isEdit, message) => {
          setNotesSuccess(
            message ||
            (isEdit
              ? 'Note updated successfully.'
              : 'Note added successfully.')
          )
          loadNotesForBook()
        }}
      />

      <DeleteNoteModal
        note={noteToDelete}
        isDeleting={isDeletingNote}
        onCancel={() => {
          if (!isDeletingNote) setNoteToDelete(null)
        }}
        onConfirm={handleConfirmDeleteNote}
      />
    </section>
  )
}

export default BookDetails
