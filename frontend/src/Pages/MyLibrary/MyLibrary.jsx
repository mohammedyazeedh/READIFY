import { useCallback, useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { extractApiError } from '../../api/authApi'
import { addToFavourites, removeFromFavourites } from '../../api/favouritesApi'
import {
  deleteLibraryItem,
  fetchLibrary,
  fetchLibraryStats,
} from '../../api/libraryApi'
import { deduplicateApiErrors } from '../../utils/apiError'
import AddBookModal from '../../components/AddBookModal'
import BookGrid from '../../components/BookGrid'
import {
  BookOpenIcon,
  CheckCircleIcon,
  LibraryBooksIcon,
  PlusIcon,
} from '../../components/DashboardIcons'
import DeleteConfirmation from '../../components/DeleteConfirmation'
import LibraryFilters from '../../components/LibraryFilters'
import { BookmarkIcon } from '../../components/LibraryIcons'
import LibraryPagination from '../../components/LibraryPagination'
import StatCard from '../../components/StatCard'
import { ALLOWED_GENRES } from '../../utils/bookValidation'
import { AlertCircleIcon } from '../Login/LoginIcons'
import '../Home/Home.css'
import './MyLibrary.css'

const PAGE_SIZE = 12
const VALID_STATUS_FILTERS = new Set([
  'ALL',
  'WANT_TO_READ',
  'READING',
  'COMPLETED',
  'ON_HOLD',
])

function MyLibrary() {
  const [searchParams, setSearchParams] = useSearchParams()
  const rawStatusParam = (searchParams.get('status') || 'ALL').toUpperCase()
  const statusFilter = VALID_STATUS_FILTERS.has(rawStatusParam)
    ? rawStatusParam
    : 'ALL'

  const [books, setBooks] = useState([])
  const [pagination, setPagination] = useState({
    current_page: 1,
    total_pages: 1,
    total_items: 0,
  })
  const [stats, setStats] = useState({
    total_books: 0,
    currently_reading: 0,
    completed: 0,
    want_to_read: 0,
  })
  const [isLoading, setIsLoading] = useState(true)
  const [apiError, setApiError] = useState('')
  const [statusNotice, setStatusNotice] = useState('')

  const [searchQuery, setSearchQuery] = useState('')
  const [genreFilter, setGenreFilter] = useState('ALL')
  const [authorFilter, setAuthorFilter] = useState('ALL')
  const [sortBy, setSortBy] = useState('RECENT')
  const [currentPage, setCurrentPage] = useState(1)

  const [modalOpen, setModalOpen] = useState(false)
  const [editingBook, setEditingBook] = useState(null)
  const [bookToDelete, setBookToDelete] = useState(null)
  const [isDeleting, setIsDeleting] = useState(false)

  const loadLibraryData = useCallback(async () => {
    setIsLoading(true)
    setApiError('')
    try {
      const [libraryRes, statsRes] = await Promise.allSettled([
        fetchLibrary({
          search: searchQuery,
          status: statusFilter,
          genre: genreFilter,
          author: authorFilter,
          sortBy,
          page: currentPage,
          pageSize: PAGE_SIZE,
        }),
        fetchLibraryStats(),
      ])

      const errors = []
      if (libraryRes.status === 'fulfilled') {
        const libraryData = libraryRes.value
        setBooks(libraryData.items || [])
        setPagination(
          libraryData.pagination || {
            current_page: 1,
            total_pages: 1,
            total_items: 0,
          }
        )
      } else {
        errors.push(libraryRes.reason)
      }

      if (statsRes.status === 'fulfilled') {
        setStats(statsRes.value)
      } else {
        errors.push(statsRes.reason)
      }

      if (errors.length > 0) {
        setApiError(deduplicateApiErrors(errors))
      }
    } catch (error) {
      setApiError(extractApiError(error))
    } finally {
      setIsLoading(false)
    }
  }, [searchQuery, statusFilter, genreFilter, authorFilter, sortBy, currentPage])

  useEffect(() => {
    let active = true
    Promise.allSettled([
      fetchLibrary({
        search: searchQuery,
        status: statusFilter,
        genre: genreFilter,
        author: authorFilter,
        sortBy,
        page: currentPage,
        pageSize: PAGE_SIZE,
      }),
      fetchLibraryStats(),
    ])
      .then(([libraryRes, statsRes]) => {
        if (!active) return
        const errors = []
        if (libraryRes.status === 'fulfilled') {
          const libraryData = libraryRes.value
          setBooks(libraryData.items || [])
          setPagination(
            libraryData.pagination || {
              current_page: 1,
              total_pages: 1,
              total_items: 0,
            }
          )
        } else {
          errors.push(libraryRes.reason)
        }

        if (statsRes.status === 'fulfilled') {
          setStats(statsRes.value)
        } else {
          errors.push(statsRes.reason)
        }

        setApiError(errors.length > 0 ? deduplicateApiErrors(errors) : '')
      })
      .catch((error) => {
        if (active) {
          setApiError(extractApiError(error))
        }
      })
      .finally(() => {
        if (active) {
          setIsLoading(false)
        }
      })

    return () => {
      active = false
    }
  }, [searchQuery, statusFilter, genreFilter, authorFilter, sortBy, currentPage])

  const genres = useMemo(() => {
    const seen = new Set()
    const unique = []
    for (const raw of [...ALLOWED_GENRES, ...books.map((b) => b.genre)]) {
      const cleaned = typeof raw === 'string' ? raw.trim() : ''
      if (!cleaned) continue
      const key = cleaned.toLowerCase()
      if (!seen.has(key)) {
        seen.add(key)
        unique.push(cleaned)
      }
    }
    return unique
  }, [books])

  const authors = useMemo(
    () =>
      Array.from(new Set(books.map((b) => b.author).filter(Boolean))).sort(
        (a, b) => a.localeCompare(b)
      ),
    [books]
  )

  const hasActiveFilters =
    Boolean(searchQuery.trim()) ||
    statusFilter !== 'ALL' ||
    genreFilter !== 'ALL' ||
    authorFilter !== 'ALL'

  const handleClearFilters = () => {
    setSearchQuery('')
    setGenreFilter('ALL')
    setAuthorFilter('ALL')
    setCurrentPage(1)
    if (searchParams.has('status')) {
      const nextParams = new URLSearchParams(searchParams)
      nextParams.delete('status')
      setSearchParams(nextParams, { replace: true })
    }
  }

  const handleToggleFavourite = async (book) => {
    setApiError('')
    try {
      if (book.is_favourite) {
        await removeFromFavourites(book.book_id)
        setStatusNotice(`Removed "${book.title}" from Favourites.`)
      } else {
        await addToFavourites(book.book_id)
        setStatusNotice(`Added "${book.title}" to Favourites.`)
      }
      setBooks((prev) =>
        prev.map((item) =>
          item.id === book.id
            ? { ...item, is_favourite: !book.is_favourite }
            : item
        )
      )
    } catch (error) {
      setApiError(
        extractApiError(error, 'Unable to update favourite status.')
      )
    }
  }

  const handleConfirmDelete = async (book) => {
    setIsDeleting(true)
    setApiError('')
    try {
      await deleteLibraryItem(book.id)
      setBookToDelete(null)
      setStatusNotice(`Removed "${book.title}" from your library.`)
      await loadLibraryData()
    } catch (error) {
      setApiError(extractApiError(error, 'Failed to remove book.'))
    } finally {
      setIsDeleting(false)
    }
  }

  return (
    <div className="library-page">
      <header className="lib-header">
        <div className="lib-header__text">
          <h1 className="lib-header__title">My Library</h1>
          <p className="lib-header__subtitle">
            Your personal collection, all in one place.
          </p>
          <p className="lib-header__count">
            Your Collection — {stats.total_books}{' '}
            {stats.total_books === 1 ? 'Book' : 'Books'}
          </p>
        </div>

        <button
          type="button"
          className="lib-add-btn"
          onClick={() => {
            setEditingBook(null)
            setModalOpen(true)
          }}
        >
          <PlusIcon className="dash-icon-sm" />
          <span>Add New Book</span>
        </button>
      </header>

      {apiError && (
        <div className="dash-banner dash-banner--error" role="alert">
          <AlertCircleIcon className="dash-banner__icon" />
          <div className="dash-banner__body">{apiError}</div>
          <button
            type="button"
            className="dash-btn dash-btn--secondary dash-btn--sm"
            onClick={loadLibraryData}
          >
            Retry
          </button>
        </div>
      )}

      {statusNotice && (
        <div className="dash-banner dash-banner--success" role="status">
          <CheckCircleIcon className="dash-banner__icon" />
          <div className="dash-banner__body">{statusNotice}</div>
          <button
            type="button"
            className="dash-btn dash-btn--secondary dash-btn--sm"
            onClick={() => setStatusNotice('')}
          >
            Dismiss
          </button>
        </div>
      )}

      <section aria-label="Library statistics">
        {isLoading ? (
          <div className="stats-grid">
            {Array.from({ length: 4 }).map((_, idx) => (
              <div key={idx} className="skeleton-card skeleton-stat" />
            ))}
          </div>
        ) : (
          <div className="stats-grid lib-stats-grid">
            <StatCard
              label="Total Books"
              value={stats.total_books}
              subtext="In your personal collection"
              icon={<LibraryBooksIcon className="dash-icon-md" />}
              accentTone="apple-ink"
            />
            <StatCard
              label="Currently Reading"
              value={stats.currently_reading}
              subtext="Active books in progress"
              icon={<BookOpenIcon className="dash-icon-md" />}
              accentTone="apple-amber"
            />
            <StatCard
              label="Completed"
              value={stats.completed}
              subtext="Finished titles tracked"
              icon={<CheckCircleIcon className="dash-icon-md" />}
              accentTone="apple-sage"
            />
            <StatCard
              label="Want to Read"
              value={stats.want_to_read}
              subtext="Saved to your reading list"
              icon={<BookmarkIcon className="dash-icon-md" />}
              accentTone="apple-slate"
            />
          </div>
        )}
      </section>

      <LibraryFilters
        searchQuery={searchQuery}
        onSearchChange={(val) => {
          setSearchQuery(val)
          setCurrentPage(1)
        }}
        status={statusFilter}
        onStatusChange={(val) => {
          const nextParams = new URLSearchParams(searchParams)
          if (!val || val === 'ALL') {
            nextParams.delete('status')
          } else {
            nextParams.set('status', val)
          }
          setSearchParams(nextParams, { replace: true })
          setCurrentPage(1)
        }}
        genre={genreFilter}
        onGenreChange={(val) => {
          setGenreFilter(val)
          setCurrentPage(1)
        }}
        author={authorFilter}
        onAuthorChange={(val) => {
          setAuthorFilter(val)
          setCurrentPage(1)
        }}
        sortBy={sortBy}
        onSortChange={(val) => {
          setSortBy(val)
          setCurrentPage(1)
        }}
        genres={genres}
        authors={authors}
      />

      <BookGrid
        books={books}
        hasActiveFilters={hasActiveFilters}
        hasError={Boolean(apiError)}
        isLoading={isLoading}
        onAddBook={() => {
          setEditingBook(null)
          setModalOpen(true)
        }}
        onClearFilters={handleClearFilters}
        onEditBook={(book) => {
          setEditingBook(book)
          setModalOpen(true)
        }}
        onToggleFavourite={handleToggleFavourite}
        onRequestDelete={(book) => setBookToDelete(book)}
      />

      <LibraryPagination
        currentPage={pagination.current_page}
        totalPages={pagination.total_pages}
        totalItems={pagination.total_items}
        onPageChange={(nextPage) => setCurrentPage(nextPage)}
      />

      <AddBookModal
        isOpen={modalOpen}
        initialBook={editingBook}
        onClose={() => {
          setModalOpen(false)
          setEditingBook(null)
        }}
        onSaved={(_saved, isEdit, msg) => {
          setStatusNotice(
            msg || (isEdit ? 'Book updated successfully.' : 'Book added to library.')
          )
          loadLibraryData()
        }}
      />

      <DeleteConfirmation
        book={bookToDelete}
        isDeleting={isDeleting}
        onCancel={() => setBookToDelete(null)}
        onConfirm={handleConfirmDelete}
      />
    </div>
  )
}

export default MyLibrary
