import { ChevronLeftIcon, ChevronRightIcon } from './LibraryIcons'

function LibraryPagination({
  currentPage,
  totalPages,
  totalItems,
  onPageChange,
}) {
  if (totalItems === 0 || totalPages <= 1) return null

  return (
    <nav className="lib-pagination" aria-label="Library pagination">
      <div className="lib-pagination__controls">
        <button
          type="button"
          className="lib-page-btn"
          onClick={() => onPageChange(currentPage - 1)}
          disabled={currentPage <= 1}
        >
          <ChevronLeftIcon className="lib-page-btn__icon" />
          <span>Previous</span>
        </button>

        <span className="lib-pagination__summary">
          Page <strong>{currentPage}</strong> of <strong>{totalPages}</strong> (
          {totalItems} {totalItems === 1 ? 'book' : 'books'})
        </span>

        <button
          type="button"
          className="lib-page-btn"
          onClick={() => onPageChange(currentPage + 1)}
          disabled={currentPage >= totalPages}
        >
          <span>Next</span>
          <ChevronRightIcon className="lib-page-btn__icon" />
        </button>
      </div>
    </nav>
  )
}

export default LibraryPagination
