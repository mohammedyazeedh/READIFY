import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { extractApiError } from '../../api/authApi'
import { fetchLibrary } from '../../api/libraryApi'
import { deleteNote, getAllNotes } from '../../api/notesApi'
import {
  ArrowRightIcon,
  BookOpenIcon,
  CheckCircleIcon,
  PlusIcon,
} from '../../components/DashboardIcons'
import DeleteNoteModal from '../../components/DeleteNoteModal'
import { EditIcon, TrashIcon } from '../../components/LibraryIcons'
import LibraryPagination from '../../components/LibraryPagination'
import NoteModal from '../../components/NoteModal'
import { deduplicateApiErrors } from '../../utils/apiError'
import { resolveMediaUrl } from '../../utils/mediaUrl'
import { AlertCircleIcon } from '../Login/LoginIcons'
import '../Home/Home.css'
import './Notes.css'

const PAGE_SIZE = 9

function NoteIcon({ className = '' }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <path
        d="M7 4.5H15.5L19.5 8.5V19.5C19.5 20.0523 19.0523 20.5 18.5 20.5H7C6.44772 20.5 6 20.0523 6 19.5V5.5C6 4.94772 6.44772 4.5 7 4.5Z"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinejoin="round"
      />
      <path
        d="M15 4.5V9H19.5M9.25 12.25H16.25M9.25 15.75H14.25"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
      />
    </svg>
  )
}

function formatDisplayDate(isoString) {
  if (!isoString) return '—'
  const date = new Date(isoString)
  if (Number.isNaN(date.getTime())) return '—'
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(date)
}

function Notes() {
  const [notes, setNotes] = useState([])
  const [libraryBooks, setLibraryBooks] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [apiError, setApiError] = useState('')
  const [statusNotice, setStatusNotice] = useState('')
  const [currentPage, setCurrentPage] = useState(1)

  const [noteModalOpen, setNoteModalOpen] = useState(false)
  const [editingNote, setEditingNote] = useState(null)
  const [noteToDelete, setNoteToDelete] = useState(null)
  const [isDeleting, setIsDeleting] = useState(false)

  const loadNotesData = useCallback(async () => {
    setIsLoading(true)
    setApiError('')
    try {
      const [notesRes, libraryRes] = await Promise.allSettled([
        getAllNotes(),
        fetchLibrary({ sortBy: 'TITLE_ASC', page: 1, pageSize: 100 }),
      ])

      const errors = []
      if (notesRes.status === 'fulfilled') {
        setNotes(notesRes.value)
      } else {
        errors.push(notesRes.reason)
      }

      if (libraryRes.status === 'fulfilled') {
        setLibraryBooks(libraryRes.value?.items || [])
      } else {
        errors.push(libraryRes.reason)
      }

      if (errors.length > 0) {
        setApiError(deduplicateApiErrors(errors))
      }
    } catch (error) {
      setApiError(extractApiError(error))
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    let active = true
    Promise.allSettled([
      getAllNotes(),
      fetchLibrary({ sortBy: 'TITLE_ASC', page: 1, pageSize: 100 }),
    ])
      .then(([notesRes, libraryRes]) => {
        if (!active) return
        const errors = []
        if (notesRes.status === 'fulfilled') {
          setNotes(notesRes.value)
        } else {
          errors.push(notesRes.reason)
        }

        if (libraryRes.status === 'fulfilled') {
          setLibraryBooks(libraryRes.value?.items || [])
        } else {
          errors.push(libraryRes.reason)
        }

        setApiError(errors.length > 0 ? deduplicateApiErrors(errors) : '')
      })
      .catch((error) => {
        if (active) {
          setApiError(extractApiError(error))
        }
      })
      .finally(() => {
        if (active) setIsLoading(false)
      })

    return () => {
      active = false
    }
  }, [])

  const totalPages = Math.max(1, Math.ceil(notes.length / PAGE_SIZE))
  const safePage = Math.min(currentPage, totalPages)
  const paginatedNotes = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE
    return notes.slice(start, start + PAGE_SIZE)
  }, [notes, safePage])

  const handleConfirmDelete = async (note) => {
    setIsDeleting(true)
    setApiError('')
    try {
      await deleteNote(note.id)
      setNoteToDelete(null)
      setStatusNotice(`Deleted note "${note.title}".`)
      await loadNotesData()
    } catch (error) {
      setApiError(extractApiError(error, 'Failed to delete note.'))
    } finally {
      setIsDeleting(false)
    }
  }

  return (
    <div className="notes-page">
      <header className="notes-header">
        <div className="notes-header__text">
          <h1 className="notes-header__title">My Notes</h1>
          <p className="notes-header__subtitle">
            Your personal thoughts and ideas from every book.
          </p>
        </div>

        <button
          type="button"
          className="notes-add-btn"
          onClick={() => {
            setEditingNote(null)
            setNoteModalOpen(true)
          }}
        >
          <PlusIcon className="dash-icon-sm" />
          <span>Add New Note</span>
        </button>
      </header>

      {apiError && (
        <div className="dash-banner dash-banner--error" role="alert">
          <AlertCircleIcon className="dash-banner__icon" />
          <div className="dash-banner__body">{apiError}</div>
          <button
            type="button"
            className="dash-btn dash-btn--secondary dash-btn--sm"
            onClick={loadNotesData}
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

      {isLoading ? (
        <div className="notes-grid" aria-busy="true" aria-label="Loading notes">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div key={idx} className="skeleton-card notes-skeleton-card" />
          ))}
        </div>
      ) : notes.length === 0 ? (
        <div className="notes-empty">
          <div className="notes-empty__icon" aria-hidden="true">
            <NoteIcon className="dash-icon-lg" />
          </div>
          <h2 className="notes-empty__title">No notes yet</h2>
          <p className="notes-empty__desc">
            Capture your thoughts, ideas, and favourite moments while reading.
          </p>
          <button
            type="button"
            className="notes-add-btn"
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
        <>
          <div className="notes-grid">
            {paginatedNotes.map((note) => {
              const coverUrl = resolveMediaUrl(note.book_cover_image)
              const bookDetailsHref = note.library_id
                ? `/library/${note.library_id}`
                : '/library'

              return (
                <article key={note.id} className="note-card">
                  <div className="note-card__book-row">
                    <div className="note-card__thumb">
                      {coverUrl ? (
                        <img
                          src={coverUrl}
                          alt={`${note.book_title || 'Book'} cover`}
                        />
                      ) : (
                        <div className="note-card__thumb-fallback" aria-hidden="true">
                          <BookOpenIcon className="dash-icon-sm" />
                        </div>
                      )}
                    </div>

                    <div className="note-card__book-meta">
                      <span className="note-card__book-title">
                        {note.book_title || 'Library Book'}
                      </span>
                      {note.book_author && (
                        <span className="note-card__book-author">
                          {note.book_author}
                        </span>
                      )}
                    </div>

                    <div className="note-card__quick-actions">
                      <button
                        type="button"
                        className="note-card__icon-btn"
                        aria-label={`Edit note ${note.title}`}
                        title="Edit note"
                        onClick={() => {
                          setEditingNote(note)
                          setNoteModalOpen(true)
                        }}
                      >
                        <EditIcon className="dash-icon-sm" />
                      </button>
                      <button
                        type="button"
                        className="note-card__icon-btn note-card__icon-btn--danger"
                        aria-label={`Delete note ${note.title}`}
                        title="Delete note"
                        onClick={() => setNoteToDelete(note)}
                      >
                        <TrashIcon className="dash-icon-sm" />
                      </button>
                    </div>
                  </div>

                  <div className="note-card__content-wrap">
                    <h2 className="note-card__title">{note.title}</h2>
                    <p className="note-card__preview">{note.content}</p>
                  </div>

                  <div className="note-card__footer">
                    <div className="note-card__dates tabular-nums">
                      <span>Created {formatDisplayDate(note.created_at)}</span>
                      <span>Updated {formatDisplayDate(note.updated_at)}</span>
                    </div>

                    <Link
                      to={bookDetailsHref}
                      className="note-card__view-book"
                    >
                      <span>View Book</span>
                      <ArrowRightIcon className="note-card__view-arrow" />
                    </Link>
                  </div>
                </article>
              )
            })}
          </div>

          {totalPages > 1 && (
            <LibraryPagination
              currentPage={safePage}
              totalPages={totalPages}
              totalItems={notes.length}
              onPageChange={setCurrentPage}
            />
          )}
        </>
      )}

      <NoteModal
        isOpen={noteModalOpen}
        initialNote={editingNote}
        books={libraryBooks}
        onClose={() => {
          setNoteModalOpen(false)
          setEditingNote(null)
        }}
        onSaved={(_saved, isEdit, message) => {
          setStatusNotice(
            message ||
              (isEdit
                ? 'Note updated successfully.'
                : 'Note created successfully.')
          )
          loadNotesData()
        }}
      />

      <DeleteNoteModal
        note={noteToDelete}
        isDeleting={isDeleting}
        onCancel={() => {
          if (!isDeleting) setNoteToDelete(null)
        }}
        onConfirm={handleConfirmDelete}
      />
    </div>
  )
}

export default Notes
