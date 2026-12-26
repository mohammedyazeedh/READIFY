import { CloseIcon, SearchIcon } from '../Partials/Navbar/NavbarIcons'

function SearchBar({
  value,
  onChange,
  placeholder = 'Search by title or author...',
}) {
  return (
    <div className="lib-search" role="search">
      <SearchIcon className="lib-search__icon" />
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label="Search library by title or author"
        className="lib-search__input"
      />
      {value && (
        <button
          type="button"
          className="lib-search__clear"
          aria-label="Clear search query"
          onClick={() => onChange('')}
        >
          <CloseIcon className="dash-icon-sm" />
        </button>
      )}
    </div>
  )
}

export default SearchBar
