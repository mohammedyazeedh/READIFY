import BookCard from './BookCard'
import EmptyLibrary from './EmptyLibrary'

function BookGrid({
  books = [],
  hasActiveFilters = false,
  hasError = false,
  isLoading = false,
  onAddBook,
  onClearFilters,
  onEditBook,
  onEditProgress,
  onToggleFavourite,
  onRequestDelete,
}) {
  if (isLoading) {
    return (
      <div className="book-grid" aria-busy="true" aria-label="Loading books">
        {Array.from({ length: 8 }).map((_, idx) => (
          <div key={idx} className="skeleton-card lib-skeleton-book" />
        ))}
      </div>
    )
  }

  if (hasError && books.length === 0) {
    return null
  }

  if (books.length === 0) {
    return (
      <EmptyLibrary
        isFilteredEmpty={hasActiveFilters}
        onAddBook={onAddBook}
        onClearFilters={onClearFilters}
      />
    )
  }

  return (
    <div className="book-grid">
      {books.map((book) => (
        <BookCard
          key={book.id}
          book={book}
          onEditBook={onEditBook}
          onEditProgress={onEditProgress}
          onToggleFavourite={onToggleFavourite}
          onRequestDelete={onRequestDelete}
        />
      ))}
    </div>
  )
}

export default BookGrid
