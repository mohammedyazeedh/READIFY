import { CloseIcon } from '../Partials/Navbar/NavbarIcons'
import { TrashIcon } from './LibraryIcons'

function DeleteConfirmation({ book, isDeleting = false, onCancel, onConfirm }) {
  if (!book) return null

  return (
    <div
      className="dash-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="delete-book-title"
      onClick={onCancel}
    >
      <div className="dash-modal lib-delete-modal" onClick={(e) => e.stopPropagation()}>
        <div className="dash-modal__header">
          <div className="lib-delete-modal__title-wrap">
            <span className="lib-delete-modal__icon" aria-hidden="true">
              <TrashIcon className="dash-icon-md" />
            </span>
            <div>
              <h2 id="delete-book-title" className="dash-modal__title">
                Delete Book
              </h2>
              <p className="dash-modal__subtitle">
                This action cannot be undone.
              </p>
            </div>
          </div>
          <button
            type="button"
            className="readify-icon-btn"
            aria-label="Close confirmation dialog"
            onClick={onCancel}
            disabled={isDeleting}
          >
            <CloseIcon className="readify-icon" />
          </button>
        </div>

        <p className="lib-delete-modal__body">
          Are you sure you want to remove <strong>{book.title}</strong> from
          your library?
        </p>

        <div className="dash-modal__actions">
          <button
            type="button"
            className="dash-btn dash-btn--secondary"
            onClick={onCancel}
            disabled={isDeleting}
          >
            Cancel
          </button>
          <button
            type="button"
            className="dash-btn lib-btn-danger"
            onClick={() => onConfirm?.(book)}
            disabled={isDeleting}
          >
            {isDeleting ? 'Deleting...' : 'Delete Book'}
          </button>
        </div>
      </div>
    </div>
  )
}

export default DeleteConfirmation
