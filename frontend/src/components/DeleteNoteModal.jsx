import { CloseIcon } from '../Partials/Navbar/NavbarIcons'
import { TrashIcon } from './LibraryIcons'

function DeleteNoteModal({ note, isDeleting = false, onCancel, onConfirm }) {
  if (!note) return null

  return (
    <div
      className="dash-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="delete-note-title"
      onClick={() => {
        if (!isDeleting) onCancel?.()
      }}
    >
      <div
        className="dash-modal lib-delete-modal"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="dash-modal__header">
          <div className="lib-delete-modal__title-wrap">
            <span className="lib-delete-modal__icon" aria-hidden="true">
              <TrashIcon className="dash-icon-md" />
            </span>
            <div>
              <h2 id="delete-note-title" className="dash-modal__title">
                Delete Note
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
          Are you sure you want to delete the note{' '}
          <strong>{note.title}</strong>?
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
            onClick={() => onConfirm?.(note)}
            disabled={isDeleting}
          >
            {isDeleting ? 'Deleting...' : 'Delete Note'}
          </button>
        </div>
      </div>
    </div>
  )
}

export default DeleteNoteModal
