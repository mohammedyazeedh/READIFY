import { useEffect, useRef, useState } from 'react'
import { extractApiError } from '../api/authApi'
import { addBookToLibrary, updateLibraryItem } from '../api/libraryApi'
import { AlertCircleIcon } from '../Pages/Login/LoginIcons'
import { CloseIcon } from '../Partials/Navbar/NavbarIcons'
import {
  ALLOWED_GENRES,
  READING_STATUS_OPTIONS,
  validateBookForm,
} from '../utils/bookValidation'
import { resolveMediaUrl } from '../utils/mediaUrl'
import { BookOpenIcon } from './DashboardIcons'

const ALLOWED_IMAGE_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
])
const ALLOWED_IMAGE_EXT = /\.(jpg|jpeg|png|webp)$/i
const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024

function BookFormContent({ initialBook, onClose, onSaved }) {
  const isEdit = Boolean(initialBook?.id)

  const initialGenre = ALLOWED_GENRES.includes(initialBook?.genre)
    ? initialBook.genre
    : ''

  const [title, setTitle] = useState(initialBook?.title || '')
  const [author, setAuthor] = useState(initialBook?.author || '')
  const [totalPages, setTotalPages] = useState(
    initialBook?.total_pages ? String(initialBook.total_pages) : ''
  )
  const [readingStatus, setReadingStatus] = useState(
    initialBook?.reading_status || 'WANT_TO_READ'
  )
  const [currentPage, setCurrentPage] = useState(
    initialBook?.current_page !== undefined && initialBook?.current_page !== null
      ? String(initialBook.current_page)
      : '0'
  )
  const [genre, setGenre] = useState(initialGenre)
  const [publisher, setPublisher] = useState(initialBook?.publisher || '')
  const [publishedYear, setPublishedYear] = useState(
    initialBook?.published_year ? String(initialBook.published_year) : ''
  )
  const [purchaseDate, setPurchaseDate] = useState(
    initialBook?.purchase_date || ''
  )
  const [purchasePrice, setPurchasePrice] = useState(
    initialBook?.purchase_price !== null &&
      initialBook?.purchase_price !== undefined
      ? String(initialBook.purchase_price)
      : ''
  )
  const [description, setDescription] = useState(
    initialBook?.description || ''
  )

  const [coverFile, setCoverFile] = useState(null)
  const [previewObjectUrl, setPreviewObjectUrl] = useState('')
  const [removeExistingCover, setRemoveExistingCover] = useState(false)
  const [fieldErrors, setFieldErrors] = useState({})
  const [errorMessage, setErrorMessage] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  const fileInputRef = useRef(null)

  useEffect(() => {
    return () => {
      if (previewObjectUrl) {
        URL.revokeObjectURL(previewObjectUrl)
      }
    }
  }, [previewObjectUrl])

  const existingCoverUrl = removeExistingCover
    ? null
    : resolveMediaUrl(initialBook?.cover_image)
  const activePreviewUrl = previewObjectUrl || existingCoverUrl

  const clearFieldError = (name) => {
    if (fieldErrors[name]) {
      setFieldErrors((prev) => ({ ...prev, [name]: '' }))
    }
    if (errorMessage) {
      setErrorMessage('')
    }
  }

  const handleStatusChange = (nextStatus) => {
    setReadingStatus(nextStatus)
    clearFieldError('readingStatus')
    clearFieldError('currentPage')

    const trimmedTotal = String(totalPages).trim()
    if (nextStatus === 'COMPLETED' && /^\d+$/.test(trimmedTotal)) {
      setCurrentPage(trimmedTotal)
    } else if (nextStatus === 'WANT_TO_READ') {
      setCurrentPage('0')
    }
  }

  const handleFileChange = (event) => {
    const file = event.target.files?.[0]
    if (!file) return

    setErrorMessage('')

    const validMime =
      !file.type || ALLOWED_IMAGE_TYPES.has(file.type.toLowerCase())
    const validExt = ALLOWED_IMAGE_EXT.test(file.name)
    if (!validMime || !validExt) {
      setErrorMessage(
        'Unsupported image format. Please choose a JPG, JPEG, PNG, or WEBP file.'
      )
      event.target.value = ''
      return
    }

    if (file.size > MAX_FILE_SIZE_BYTES) {
      setErrorMessage('Cover image size must not exceed 5 MB.')
      event.target.value = ''
      return
    }

    if (previewObjectUrl) {
      URL.revokeObjectURL(previewObjectUrl)
    }
    setCoverFile(file)
    setPreviewObjectUrl(URL.createObjectURL(file))
    setRemoveExistingCover(false)
    clearFieldError('coverImage')
  }

  const handleRemoveCover = () => {
    if (previewObjectUrl) {
      URL.revokeObjectURL(previewObjectUrl)
    }
    setCoverFile(null)
    setPreviewObjectUrl('')
    setRemoveExistingCover(true)
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (isSubmitting) return

    setErrorMessage('')
    const validationErrors = validateBookForm({
      title,
      author,
      totalPages,
      currentPage,
      readingStatus,
      genre,
      publisher,
      publishedYear,
      purchaseDate,
      purchasePrice,
      description,
      hasCoverImage: Boolean(coverFile || existingCoverUrl),
    })

    if (Object.keys(validationErrors).length > 0) {
      setFieldErrors(validationErrors)
      return
    }

    const parsedTotal = Number(totalPages.trim())
    let parsedCurrent = Number(String(currentPage || '0').trim() || 0)
    if (readingStatus === 'COMPLETED') {
      parsedCurrent = parsedTotal
    } else if (readingStatus === 'WANT_TO_READ') {
      parsedCurrent = 0
    }

    const formData = new FormData()
    formData.append('title', title.trim())
    formData.append('author', author.trim())
    formData.append('total_pages', String(parsedTotal))
    formData.append('reading_status', readingStatus)
    formData.append('current_page', String(parsedCurrent))

    if (isEdit || genre.trim()) {
      formData.append('genre', genre.trim())
    }
    if (isEdit || publisher.trim()) {
      formData.append('publisher', publisher.trim())
    }
    if (isEdit || publishedYear.trim()) {
      formData.append('published_year', publishedYear.trim())
    }
    if (isEdit || purchaseDate.trim()) {
      formData.append('purchase_date', purchaseDate.trim())
    }
    if (isEdit || purchasePrice.trim()) {
      formData.append('purchase_price', purchasePrice.trim())
    }
    if (isEdit || description.trim()) {
      formData.append('description', description.trim())
    }

    if (coverFile) {
      formData.append('cover_image', coverFile)
    } else if (isEdit && removeExistingCover) {
      formData.append('remove_cover', 'true')
    }

    setIsSubmitting(true)
    try {
      const response = isEdit
        ? await updateLibraryItem(initialBook.id, formData)
        : await addBookToLibrary(formData)

      onSaved?.(response?.data, isEdit, response?.message)
      onClose()
    } catch (error) {
      setErrorMessage(
        extractApiError(
          error,
          isEdit ? 'Failed to update book.' : 'Failed to add book to library.'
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
      aria-labelledby="add-book-modal-title"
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
            <h2 id="add-book-modal-title" className="dash-modal__title">
              {isEdit ? 'Edit Book' : 'Add New Book'}
            </h2>
            <p className="dash-modal__subtitle">
              {isEdit
                ? 'Update book metadata, cover image, or reading status.'
                : 'Add a book to your personal READIFY library.'}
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
          <div className="dash-modal__row">
            <div className="dash-modal__field">
              <label htmlFor="book-title">Book Name *</label>
              <input
                id="book-title"
                type="text"
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value)
                  clearFieldError('title')
                }}
                placeholder="e.g. Atomic Habits"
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
              <label htmlFor="book-author">Author *</label>
              <input
                id="book-author"
                type="text"
                value={author}
                onChange={(e) => {
                  setAuthor(e.target.value)
                  clearFieldError('author')
                }}
                placeholder="e.g. James Clear"
                disabled={isSubmitting}
                className={fieldErrors.author ? 'is-invalid' : ''}
                aria-invalid={Boolean(fieldErrors.author)}
              />
              {fieldErrors.author && (
                <span className="dash-field-error" role="alert">
                  {fieldErrors.author}
                </span>
              )}
            </div>
          </div>

          <div className="dash-modal__row dash-modal__row--3">
            <div className="dash-modal__field">
              <label htmlFor="book-pages">Total Pages *</label>
              <input
                id="book-pages"
                type="number"
                min="1"
                max="100000"
                step="1"
                value={totalPages}
                onChange={(e) => {
                  setTotalPages(e.target.value)
                  clearFieldError('totalPages')
                }}
                placeholder="e.g. 320"
                disabled={isSubmitting}
                className={fieldErrors.totalPages ? 'is-invalid' : ''}
                aria-invalid={Boolean(fieldErrors.totalPages)}
              />
              {fieldErrors.totalPages && (
                <span className="dash-field-error" role="alert">
                  {fieldErrors.totalPages}
                </span>
              )}
            </div>

            <div className="dash-modal__field">
              <label htmlFor="book-current-page">Current Page</label>
              <input
                id="book-current-page"
                type="number"
                min="0"
                step="1"
                value={currentPage}
                onChange={(e) => {
                  setCurrentPage(e.target.value)
                  clearFieldError('currentPage')
                }}
                placeholder="0"
                disabled={
                  isSubmitting ||
                  readingStatus === 'COMPLETED' ||
                  readingStatus === 'WANT_TO_READ'
                }
                className={fieldErrors.currentPage ? 'is-invalid' : ''}
                aria-invalid={Boolean(fieldErrors.currentPage)}
              />
              {fieldErrors.currentPage && (
                <span className="dash-field-error" role="alert">
                  {fieldErrors.currentPage}
                </span>
              )}
            </div>

            <div className="dash-modal__field">
              <label htmlFor="book-status">Reading Status *</label>
              <select
                id="book-status"
                value={readingStatus}
                onChange={(e) => handleStatusChange(e.target.value)}
                disabled={isSubmitting}
                className={fieldErrors.readingStatus ? 'is-invalid' : ''}
                aria-invalid={Boolean(fieldErrors.readingStatus)}
              >
                {READING_STATUS_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
              {fieldErrors.readingStatus && (
                <span className="dash-field-error" role="alert">
                  {fieldErrors.readingStatus}
                </span>
              )}
            </div>
          </div>

          <div className="dash-modal__row">
            <div className="dash-modal__field">
              <label htmlFor="book-genre">Genre *</label>
              <select
                id="book-genre"
                value={genre}
                onChange={(e) => {
                  setGenre(e.target.value)
                  clearFieldError('genre')
                }}
                disabled={isSubmitting}
                className={fieldErrors.genre ? 'is-invalid' : ''}
                aria-invalid={Boolean(fieldErrors.genre)}
              >
                <option value="">Select Genre</option>
                {ALLOWED_GENRES.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
              {fieldErrors.genre && (
                <span className="dash-field-error" role="alert">
                  {fieldErrors.genre}
                </span>
              )}
            </div>

            <div className="dash-modal__field">
              <label htmlFor="book-publisher">Publisher</label>
              <input
                id="book-publisher"
                type="text"
                value={publisher}
                onChange={(e) => {
                  setPublisher(e.target.value)
                  clearFieldError('publisher')
                }}
                placeholder="e.g. Penguin Random House"
                disabled={isSubmitting}
                className={fieldErrors.publisher ? 'is-invalid' : ''}
                aria-invalid={Boolean(fieldErrors.publisher)}
              />
              {fieldErrors.publisher && (
                <span className="dash-field-error" role="alert">
                  {fieldErrors.publisher}
                </span>
              )}
            </div>
          </div>

          <div className="dash-modal__row dash-modal__row--3">
            <div className="dash-modal__field">
              <label htmlFor="book-published-year">Published Year</label>
              <input
                id="book-published-year"
                type="number"
                min="1000"
                max={new Date().getFullYear()}
                step="1"
                value={publishedYear}
                onChange={(e) => {
                  setPublishedYear(e.target.value)
                  clearFieldError('publishedYear')
                }}
                placeholder="e.g. 2018"
                disabled={isSubmitting}
                className={fieldErrors.publishedYear ? 'is-invalid' : ''}
                aria-invalid={Boolean(fieldErrors.publishedYear)}
              />
              {fieldErrors.publishedYear && (
                <span className="dash-field-error" role="alert">
                  {fieldErrors.publishedYear}
                </span>
              )}
            </div>

            <div className="dash-modal__field">
              <label htmlFor="book-purchase-date">Purchase Date</label>
              <input
                id="book-purchase-date"
                type="date"
                value={purchaseDate}
                onChange={(e) => {
                  setPurchaseDate(e.target.value)
                  clearFieldError('purchaseDate')
                  clearFieldError('publishedYear')
                }}
                disabled={isSubmitting}
                className={fieldErrors.purchaseDate ? 'is-invalid' : ''}
                aria-invalid={Boolean(fieldErrors.purchaseDate)}
              />
              {fieldErrors.purchaseDate && (
                <span className="dash-field-error" role="alert">
                  {fieldErrors.purchaseDate}
                </span>
              )}
            </div>

            <div className="dash-modal__field">
              <label htmlFor="book-purchase-price">Purchase Price</label>
              <input
                id="book-purchase-price"
                type="number"
                min="0"
                step="1"
                value={purchasePrice}
                onChange={(e) => {
                  setPurchasePrice(e.target.value)
                  clearFieldError('purchasePrice')
                }}
                placeholder="e.g. 15"
                disabled={isSubmitting}
                className={fieldErrors.purchasePrice ? 'is-invalid' : ''}
                aria-invalid={Boolean(fieldErrors.purchasePrice)}
              />
              {fieldErrors.purchasePrice && (
                <span className="dash-field-error" role="alert">
                  {fieldErrors.purchasePrice}
                </span>
              )}
            </div>
          </div>

          {/* Cover Image File Upload */}
          <div className="dash-modal__field">
            <label htmlFor="book-cover-file">Book Cover Image *</label>
            <div
              className={`cover-upload-box${
                fieldErrors.coverImage ? ' is-invalid' : ''
              }`}
            >
              <div className="cover-upload-preview">
                {activePreviewUrl ? (
                  <img
                    src={activePreviewUrl}
                    alt="Selected book cover preview"
                  />
                ) : (
                  <div className="book-cover-fallback" aria-hidden="true">
                    <BookOpenIcon className="dash-icon-md" />
                  </div>
                )}
              </div>

              <div className="cover-upload-controls">
                <input
                  ref={fileInputRef}
                  id="book-cover-file"
                  type="file"
                  accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                  onChange={handleFileChange}
                  disabled={isSubmitting}
                  className="cover-upload-input"
                />
                <div className="cover-upload-buttons">
                  <button
                    type="button"
                    className="dash-btn dash-btn--secondary dash-btn--sm"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={isSubmitting}
                  >
                    {activePreviewUrl ? 'Replace Image' : 'Upload Cover Image'}
                  </button>

                  {activePreviewUrl && (
                    <button
                      type="button"
                      className="dash-btn dash-btn--subtle dash-btn--sm"
                      onClick={handleRemoveCover}
                      disabled={isSubmitting}
                    >
                      Remove Image
                    </button>
                  )}
                </div>
                <span className="cover-upload-hint">
                  JPG, JPEG, PNG, or WEBP up to 5 MB.
                </span>
              </div>
            </div>
            {fieldErrors.coverImage && (
              <span className="dash-field-error" role="alert">
                {fieldErrors.coverImage}
              </span>
            )}
          </div>

          <div className="dash-modal__field">
            <label htmlFor="book-description">Description *</label>
            <textarea
              id="book-description"
              rows={2}
              value={description}
              onChange={(e) => {
                setDescription(e.target.value)
                clearFieldError('description')
              }}
              placeholder="Brief summary or personal notes (at least 20 non-space characters)..."
              disabled={isSubmitting}
              className={fieldErrors.description ? 'is-invalid' : ''}
              aria-invalid={Boolean(fieldErrors.description)}
            />
            {fieldErrors.description && (
              <span className="dash-field-error" role="alert">
                {fieldErrors.description}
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
              disabled={isSubmitting}
            >
              {isSubmitting
                ? 'Saving...'
                : isEdit
                ? 'Update Book'
                : 'Save Book'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

function AddBookModal({ isOpen, initialBook = null, onClose, onSaved }) {
  if (!isOpen) return null
  return (
    <BookFormContent
      key={initialBook?.id || 'new-book'}
      initialBook={initialBook}
      onClose={onClose}
      onSaved={onSaved}
    />
  )
}

export default AddBookModal
