import { useState } from 'react'
import { extractApiError } from '../api/authApi'
import { createNote, updateNote } from '../api/notesApi'
import { AlertCircleIcon } from '../Pages/Login/LoginIcons'
import { CloseIcon } from '../Partials/Navbar/NavbarIcons'

function validateNoteFields({ isEdit, lockBook, bookId, title, content }) {
  const errors = {}

  if (!isEdit && !lockBook && !bookId) {
    errors.bookId = 'Please select a book from your library.'
  }

  const trimmedTitle = String(title ?? '').trim()
  if (!trimmedTitle) {
    errors.title = 'Note title is required.'
  } else if (trimmedTitle.length > 150) {
    errors.title = 'Note title must be 150 characters or fewer.'
  } else {
    const alphaCount = (trimmedTitle.match(/\p{L}/gu) || []).length
    if (alphaCount < 3) {
      errors.title = 'Note title must contain at least 3 alphabetic letters.'
    }
  }

  const trimmedContent = String(content ?? '').trim()
  if (!trimmedContent) {
    errors.content = 'Note content is required.'
  } else {
    const nonWhitespaceCount = trimmedContent.replace(/\s+/g, '').length
    if (nonWhitespaceCount < 20) {
      errors.content =
        'Note content must contain at least 20 non-whitespace characters.'
    }
  }

  return errors
}

function NoteModalContent({
  initialNote,
  books = [],
  preselectedBookId = null,
  preselectedBookTitle = '',
  lockBook = false,
  onClose,
  onSaved,
}) {
  const isEdit = Boolean(initialNote?.id)
  const resolvedBookId = isEdit
    ? String(initialNote.book_id)
    : preselectedBookId
    ? String(preselectedBookId)
    : ''

  const [bookId, setBookId] = useState(resolvedBookId)
  const [title, setTitle] = useState(initialNote?.title || '')
  const [content, setContent] = useState(initialNote?.content || '')
  const [fieldErrors, setFieldErrors] = useState({})
  const [apiError, setApiError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  const clearError = (field) => {
    if (fieldErrors[field]) {
      setFieldErrors((prev) => ({ ...prev, [field]: '' }))
    }
    if (apiError) setApiError('')
  }

  const noLibraryBooks = !isEdit && !lockBook && books.length === 0

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (isSubmitting || noLibraryBooks) return

    setApiError('')
    const errors = validateNoteFields({
      isEdit,
      lockBook,
      bookId,
      title,
      content,
    })

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors)
      return
    }

    setIsSubmitting(true)
    try {
      const response = isEdit
        ? await updateNote(initialNote.id, { title, content })
        : await createNote({ book_id: Number(bookId), title, content })

      onSaved?.(response?.data, isEdit, response?.message)
      onClose()
    } catch (error) {
      setApiError(
        extractApiError(
          error,
          isEdit ? 'Unable to update note.' : 'Unable to create note.'
        )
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
      aria-labelledby="note-modal-title"
      onClick={() => {
        if (!isSubmitting) onClose()
      }}
    >
      <div
        className="dash-modal dash-modal--wide"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="dash-modal__header">
          <div>
            <h2 id="note-modal-title" className="dash-modal__title">
              {isEdit ? 'Edit Note' : 'Add New Note'}
            </h2>
            <p className="dash-modal__subtitle">
              {isEdit
                ? 'Refine your thoughts or key takeaways.'
                : 'Capture reflections, quotes, or ideas for your book.'}
            </p>
          </div>
          <button
            type="button"
            className="readify-icon-btn"
            aria-label="Close note modal"
            onClick={onClose}
            disabled={isSubmitting}
          >
            <CloseIcon className="readify-icon" />
          </button>
        </div>

        {apiError && (
          <div className="dash-banner dash-banner--error" role="alert">
            <AlertCircleIcon className="dash-banner__icon" />
            <div className="dash-banner__body">{apiError}</div>
          </div>
        )}

        <form className="dash-modal__form" onSubmit={handleSubmit} noValidate>
          {isEdit ? (
            <div className="dash-modal__field">
              <label>Book</label>
              <input
                type="text"
                value={initialNote.book_title || 'Library Book'}
                disabled
                readOnly
              />
            </div>
          ) : lockBook ? (
            <div className="dash-modal__field">
              <label>Book</label>
              <input
                type="text"
                value={preselectedBookTitle || 'Selected Book'}
                disabled
                readOnly
              />
            </div>
          ) : (
            <div className="dash-modal__field">
              <label htmlFor="note-book-select">Select Book *</label>
              <select
                id="note-book-select"
                value={bookId}
                onChange={(e) => {
                  setBookId(e.target.value)
                  clearError('bookId')
                }}
                disabled={isSubmitting || noLibraryBooks}
                className={fieldErrors.bookId ? 'is-invalid' : ''}
                aria-invalid={Boolean(fieldErrors.bookId)}
              >
                <option value="">
                  {noLibraryBooks
                    ? 'No books in your library yet'
                    : 'Select a book from your library'}
                </option>
                {books.map((item) => (
                  <option key={item.book_id} value={item.book_id}>
                    {item.title} — {item.author}
                  </option>
                ))}
              </select>
              {fieldErrors.bookId && (
                <span className="dash-field-error" role="alert">
                  {fieldErrors.bookId}
                </span>
              )}
              {noLibraryBooks && (
                <span className="dash-field-error" role="alert">
                  Add a book to My Library before creating a note.
                </span>
              )}
            </div>
          )}

          <div className="dash-modal__field">
            <label htmlFor="note-title-input">Note Title *</label>
            <input
              id="note-title-input"
              type="text"
              maxLength={150}
              value={title}
              onChange={(e) => {
                setTitle(e.target.value)
                clearError('title')
              }}
              placeholder="e.g. Chapter 3 – Compound Habits"
              disabled={isSubmitting}
              className={fieldErrors.title ? 'is-invalid' : ''}
              aria-invalid={Boolean(fieldErrors.title)}
            />
            {fieldErrors.title && (
              <span className="dash-field-error" role="alert">
                {fieldErrors.title}
              </span>
            )}
          </div>

          <div className="dash-modal__field">
            <label htmlFor="note-content-input">Note Content *</label>
            <textarea
              id="note-content-input"
              rows={5}
              value={content}
              onChange={(e) => {
                setContent(e.target.value)
                clearError('content')
              }}
              placeholder="Write your thoughts, highlights, or quotes (at least 20 non-whitespace characters)..."
              disabled={isSubmitting}
              className={fieldErrors.content ? 'is-invalid' : ''}
              aria-invalid={Boolean(fieldErrors.content)}
            />
            {fieldErrors.content && (
              <span className="dash-field-error" role="alert">
                {fieldErrors.content}
              </span>
            )}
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
              disabled={isSubmitting || noLibraryBooks}
            >
              {isSubmitting
                ? 'Saving...'
                : isEdit
                ? 'Update Note'
                : 'Save Note'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

function NoteModal({
  isOpen,
  initialNote = null,
  books = [],
  preselectedBookId = null,
  preselectedBookTitle = '',
  lockBook = false,
  onClose,
  onSaved,
}) {
  if (!isOpen) return null
  return (
    <NoteModalContent
      key={
        initialNote?.id
          ? `edit-note-${initialNote.id}`
          : `new-note-${preselectedBookId || 'any'}`
      }
      initialNote={initialNote}
      books={books}
      preselectedBookId={preselectedBookId}
      preselectedBookTitle={preselectedBookTitle}
      lockBook={lockBook}
      onClose={onClose}
      onSaved={onSaved}
    />
  )
}

export default NoteModal
