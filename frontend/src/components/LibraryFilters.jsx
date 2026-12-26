import SearchBar from './SearchBar'

const STATUS_OPTIONS = [
  { value: 'ALL', label: 'All Books' },
  { value: 'WANT_TO_READ', label: 'Want to Read' },
  { value: 'READING', label: 'Currently Reading' },
  { value: 'COMPLETED', label: 'Completed' },
  { value: 'ON_HOLD', label: 'On Hold' },
]

const SORT_OPTIONS = [
  { value: 'RECENT', label: 'Recently Added' },
  { value: 'OLDEST', label: 'Oldest' },
  { value: 'TITLE_ASC', label: 'A–Z (By Name)' },
  { value: 'TITLE_DESC', label: 'Z–A (By Name)' },
]

function LibraryFilters({
  searchQuery,
  onSearchChange,
  status,
  onStatusChange,
  genre,
  onGenreChange,
  author,
  onAuthorChange,
  sortBy,
  onSortChange,
  genres = [],
  authors = [],
}) {
  const uniqueGenres = []
  const seenGenres = new Set()
  for (const item of genres) {
    const cleaned = typeof item === 'string' ? item.trim() : ''
    if (!cleaned) continue
    const key = cleaned.toLowerCase()
    if (!seenGenres.has(key)) {
      seenGenres.add(key)
      uniqueGenres.push(cleaned)
    }
  }

  return (
    <section className="lib-toolbar" aria-label="Search and filter books">
      <div className="lib-toolbar__top">
        <SearchBar value={searchQuery} onChange={onSearchChange} />

        <div className="lib-select-group">
          <label className="lib-select-wrap">
            <span className="lib-select-label">Genre</span>
            <span className="lib-select-pill">
              <select
                value={genre}
                onChange={(e) => onGenreChange(e.target.value)}
                className="lib-select"
                aria-label="Filter by genre"
              >
                <option value="ALL">All Genres</option>
                {uniqueGenres.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </span>
          </label>

          <label className="lib-select-wrap">
            <span className="lib-select-label">Author</span>
            <span className="lib-select-pill">
              <select
                value={author}
                onChange={(e) => onAuthorChange(e.target.value)}
                className="lib-select"
                aria-label="Filter by author"
              >
                <option value="ALL">All Authors</option>
                {authors.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </span>
          </label>

          <label className="lib-select-wrap">
            <span className="lib-select-label">Sort</span>
            <span className="lib-select-pill">
              <select
                value={sortBy}
                onChange={(e) => onSortChange(e.target.value)}
                className="lib-select"
                aria-label="Sort books"
              >
                {SORT_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </span>
          </label>
        </div>
      </div>

      <div className="lib-toolbar__bottom">
        <div
          className="lib-status-tabs"
          role="tablist"
          aria-label="Filter by reading status"
        >
          {STATUS_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              type="button"
              role="tab"
              aria-selected={status === opt.value}
              className={`lib-status-tab${
                status === opt.value ? ' is-active' : ''
              }`}
              onClick={() => onStatusChange(opt.value)}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>
    </section>
  )
}

export default LibraryFilters
