import { useState } from 'react'
import { extractApiError } from '../api/authApi'
import { updateLibraryProgress } from '../api/libraryApi'
import { AlertCircleIcon } from '../Pages/Login/LoginIcons'
import { CloseIcon } from '../Partials/Navbar/NavbarIcons'

const STATUS_OPTIONS = [
  { value: 'WANT_TO_READ', label: 'Want to Read' },
  { value: 'READING', label: 'Currently Reading' },
  { value: 'COMPLETED', label: 'Completed' },
  { value: 'ON_HOLD', label: 'On Hold' },
]

function EditProgressForm({ book, onClose, onSaved }) {
  const totalPages = Number(book.total_pages) || 0
  const [readingStatus, setReadingStatus] = useState(
    book.reading_status || 'WANT_TO_READ'
  )
  const [currentPage, setCurrentPage] = useState(
    book.current_page !== undefined && book.current_page !== null
      ? String(book.current_page)
      : '0'
  )
  const [errorMessage, setErrorMessage] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  const handleStatusChange = (nextStatus) => {
    setReadingStatus(nextStatus)
    setErrorMessage('')

    if (nextStatus === 'COMPLETED') {
      setCurrentPage(String(totalPages))
    } else if (nextStatus === 'WANT_TO_READ') {
      setCurrentPage('0')
    } else if (nextStatus === 'ON_HOLD') {
      setCurrentPage(String(book.current_page ?? 0))
    }
  }

  const handlePageChange = (value) => {
    setCurrentPage(value)
    setErrorMessage('')

    const num = Number(value)
    if (value.trim() !== '' && Number.isInteger(num) && num >= 0) {
      if (totalPages > 0 && num === totalPages) {
        setReadingStatus('COMPLETED')
      } else if (
        num > 0 &&
        num < totalPages &&
        (readingStatus === 'WANT_TO_READ' || readingStatus === 'COMPLETED')
      ) {
        setReadingStatus('READING')
      }
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (isSubmitting) return

    let parsedPage = Number(currentPage)

    if (readingStatus === 'COMPLETED') {
      parsedPage = totalPages
    } else if (readingStatus === 'WANT_TO_READ') {
      parsedPage = 0
    } else {
      if (
        currentPage.trim() === '' ||
        !Number.isInteger(parsedPage) ||
        parsedPage < 0
      ) {
        setErrorMessage('Current page must be a non-negative whole number.')
        return
      }
      if (totalPages > 0 && parsedPage > totalPages) {
        setErrorMessage(
          `Current page cannot exceed total pages (${totalPages}).`
        )
        return
      }
    }

    setIsSubmitting(true)
    setErrorMessage('')

    try {
      const response = await updateLibraryProgress(book.id, {
        currentPage: parsedPage,
        readingStatus,
      })
      onSaved?.(response?.data, response?.message || 'Reading progress updated.')
      onClose?.()
    } catch (error) {
      setErrorMessage(
        extractApiError(error, 'Failed to update reading progress.')
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div
      className="dash-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="edit-progress-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isSubmitting) {
          onClose?.()
        }
      }}
    >
      <div className="dash-modal lib-progress-modal">
        <div className="dash-modal__header">
          <div>
            <h2 id="edit-progress-modal-title" className="dash-modal__title">
              Update Reading Progress
            </h2>
            <p className="dash-modal__subtitle">
              {book.title}
              {book.author ? ` — ${book.author}` : ''}
            </p>
          </div>
          <button
            type="button"
            className="readify-icon-btn"
            aria-label="Close modal"
            onClick={onClose}
            disabled={isSubmitting}
          >
            <CloseIcon className="readify-icon" />
          </button>
        </div>

        {errorMessage && (
          <div className="dash-banner dash-banner--error" role="alert">
            <AlertCircleIcon className="dash-banner__icon" />
            <span>{errorMessage}</span>
          </div>
        )}

        <form className="dash-modal__form" onSubmit={handleSubmit} noValidate>
          <div className="dash-modal__field">
            <label htmlFor="progress-modal-status">Reading Status</label>
            <select
              id="progress-modal-status"
              value={readingStatus}
              onChange={(e) => handleStatusChange(e.target.value)}
              disabled={isSubmitting}
            >
              {STATUS_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>

          <div className="dash-modal__field">
            <label htmlFor="progress-modal-page">
              Current Page (Total: {totalPages})
            </label>
            <input
              id="progress-modal-page"
              type="number"
              min="0"
              max={totalPages > 0 ? totalPages : undefined}
              step="1"
              value={currentPage}
              onChange={(e) => handlePageChange(e.target.value)}
              disabled={isSubmitting}
            />
          </div>

          <div className="dash-modal__actions">
            <button
              type="button"
              className="dash-btn dash-btn--secondary"
              onClick={onClose}
              disabled={isSubmitting}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="dash-btn dash-btn--primary"
              disabled={isSubmitting}
            >
              {isSubmitting ? 'Saving...' : 'Confirm'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

function EditProgressModal({ book, onClose, onSaved }) {
  if (!book) return null
  return (
    <EditProgressForm
      key={book.id}
      book={book}
      onClose={onClose}
      onSaved={onSaved}
    />
  )
}

export default EditProgressModal

