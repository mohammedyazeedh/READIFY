function EmptyLibraryIllustration() {
  return (
    <svg
      className="lib-empty__art"
      viewBox="0 0 220 140"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <rect
        x="18"
        y="22"
        width="184"
        height="96"
        rx="16"
        fill="#EEF2FF"
        stroke="#C7D2FE"
        strokeWidth="1.2"
      />
      <rect x="44" y="42" width="22" height="58" rx="5" fill="#0F172A" />
      <rect x="72" y="50" width="20" height="50" rx="5" fill="#4F46E5" />
      <rect x="98" y="38" width="24" height="62" rx="5" fill="#334155" />
      <rect x="128" y="52" width="18" height="48" rx="5" fill="#818CF8" />
      <path
        d="M152 46L170 42C172.8 41.4 175.6 43.2 176.2 46L186 92L164 97L152 46Z"
        fill="#475569"
      />
      <rect x="34" y="102" width="156" height="6" rx="3" fill="#CBD5E1" />
    </svg>
  )
}

function EmptyLibrary({ isFilteredEmpty = false, onAddBook, onClearFilters }) {
  if (isFilteredEmpty) {
    return (
      <div className="lib-empty" role="status">
        <EmptyLibraryIllustration />
        <h2 className="lib-empty__title">No Matching Books</h2>
        <p className="lib-empty__desc">
          No books found for the selected filters.
        </p>
        <button
          type="button"
          className="dash-btn dash-btn--secondary"
          onClick={onClearFilters}
        >
          Clear Filters
        </button>
      </div>
    )
  }

  return (
    <div className="lib-empty" role="status">
      <EmptyLibraryIllustration />
      <h2 className="lib-empty__title">Your Library is Waiting!</h2>
      <p className="lib-empty__desc">
        Start building your personal book collection. Add your first book and
        begin your reading journey.
      </p>
      <button
        type="button"
        className="dash-btn dash-btn--primary"
        onClick={onAddBook}
      >
        Add Your First Book
      </button>
    </div>
  )
}

export default EmptyLibrary
