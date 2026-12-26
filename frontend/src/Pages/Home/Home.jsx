import { useCallback, useEffect, useState } from 'react'
import { extractApiError } from '../../api/authApi'
import { fetchDashboardState } from '../../api/dashboardApi'
import { fetchReadingStatistics } from '../../api/libraryApi'
import AddBookModal from '../../components/AddBookModal'
import ContinueReading from '../../components/ContinueReading'
import {
  BookOpenIcon,
  CheckCircleIcon,
  LibraryBooksIcon,
  PlusIcon,
} from '../../components/DashboardIcons'
import DashboardSkeleton from '../../components/DashboardSkeleton'
import { BookmarkIcon } from '../../components/LibraryIcons'
import ReadingActivity from '../../components/ReadingActivity'
import RecentBooks from '../../components/RecentBooks'
import StatCard from '../../components/StatCard'
import { useAuth } from '../../context/useAuth'
import { AlertCircleIcon } from '../Login/LoginIcons'
import './Home.css'

function Home() {
  const [dashboard, setDashboard] = useState({
    continueReading: [],
    recentBooks: [],
    stats: null,
    readingStats: null,
    backendHealthy: false,
  })
  const [statsPeriod, setStatsPeriod] = useState('weekly')
  const [isStatsLoading, setIsStatsLoading] = useState(false)
  const [statsError, setStatsError] = useState('')
  const [isLoading, setIsLoading] = useState(true)
  const [apiError, setApiError] = useState('')
  const [statusNotice, setStatusNotice] = useState('')
  const [addBookOpen, setAddBookOpen] = useState(false)

  const { isAuthenticated: signedIn, user } = useAuth()

  const loadDashboard = useCallback(
    async (periodOverride) => {
      const targetPeriod = periodOverride || statsPeriod
      setIsLoading(true)
      setApiError('')
      setStatsError('')
      try {
        const state = await fetchDashboardState(targetPeriod)
        setDashboard(state)
        setApiError(state.errorMessage || '')
        setStatsError(state.statsError || '')
      } catch (error) {
        setApiError(extractApiError(error))
      } finally {
        setIsLoading(false)
      }
    },
    [statsPeriod]
  )

  useEffect(() => {
    let active = true
    fetchDashboardState('weekly')
      .then((state) => {
        if (!active) return
        setDashboard(state)
        setApiError(state.errorMessage || '')
        setStatsError(state.statsError || '')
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
  }, [])

  const handlePeriodChange = async (nextPeriod) => {
    setStatsPeriod(nextPeriod)
    if (!signedIn) return

    setIsStatsLoading(true)
    setStatsError('')
    try {
      const data = await fetchReadingStatistics(nextPeriod)
      setDashboard((prev) => ({
        ...prev,
        readingStats: data,
      }))
    } catch (error) {
      setStatsError(
        extractApiError(error, 'Failed to load reading statistics.')
      )
    } finally {
      setIsStatsLoading(false)
    }
  }

  if (isLoading) {
    return <DashboardSkeleton />
  }

  const { continueReading, recentBooks, stats, readingStats } = dashboard

  const totalBooks = stats?.total_books ?? 0
  const currentlyReading = stats?.currently_reading ?? 0
  const completedBooks = stats?.completed ?? 0
  const wantToReadBooks = stats?.want_to_read ?? 0
  const firstName = user?.name?.trim()?.split(/\s+/)[0] || ''

  return (
    <div className="home-dashboard">
      <header className="home-header">
        <div className="home-header__text">
          <h1 className="home-header__title">
            {firstName ? `Welcome back, ${firstName}` : 'My Reading Sanctuary'}
          </h1>
          <p className="home-header__subtitle">
            Your books, your progress, and quiet moments of reading.
          </p>
          <p className="home-header__count tabular-nums">
            Your Collection — {totalBooks}{' '}
            {totalBooks === 1 ? 'Book' : 'Books'}
          </p>
        </div>

        <button
          type="button"
          className="home-add-btn"
          onClick={() => setAddBookOpen(true)}
        >
          <PlusIcon className="dash-icon-sm" />
          <span>Add New Book</span>
        </button>
      </header>

      {apiError && (
        <div className="dash-banner dash-banner--error" role="alert">
          <AlertCircleIcon className="dash-banner__icon" />
          <div className="dash-banner__body">
            <span>{apiError}</span>
          </div>
          <button
            type="button"
            className="dash-btn dash-btn--secondary dash-btn--sm"
            onClick={() => loadDashboard(statsPeriod)}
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

      {/* 1. Four Summary Cards */}
      <section aria-label="Library summary cards">
        <div className="stats-grid home-stats-grid">
          <StatCard
            label="Total Books"
            value={totalBooks}
            subtext="Across all shelves"
            icon={<LibraryBooksIcon className="dash-icon-md" />}
            accentTone="apple-ink"
          />
          <StatCard
            label="Current Reading"
            value={currentlyReading}
            subtext="In progress"
            icon={<BookOpenIcon className="dash-icon-md" />}
            accentTone="apple-amber"
          />
          <StatCard
            label="Completed Books"
            value={completedBooks}
            subtext="Finished reading"
            icon={<CheckCircleIcon className="dash-icon-md" />}
            accentTone="apple-sage"
          />
          <StatCard
            label="Want to Read"
            value={wantToReadBooks}
            subtext="Reading wishlist"
            icon={<BookmarkIcon className="dash-icon-md" />}
            accentTone="apple-slate"
          />
        </div>
      </section>

      {/* Main Two-Column Editorial Dashboard Grid */}
      <div className="home-main-grid">
        <div className="home-main-primary">
          {/* 2. Continue Reading */}
          <ContinueReading books={continueReading} />

          {/* 4. Recently Added Books */}
          <RecentBooks
            books={recentBooks}
            signedIn={signedIn}
            onAddBook={() => setAddBookOpen(true)}
          />
        </div>

        <div className="home-main-sidebar">
          {/* 3. Reading Statistics */}
          <ReadingActivity
            period={statsPeriod}
            stats={readingStats}
            isLoading={isStatsLoading}
            errorMessage={statsError}
            signedIn={signedIn}
            onPeriodChange={handlePeriodChange}
            onRetry={() => handlePeriodChange(statsPeriod)}
          />
        </div>
      </div>

      <AddBookModal
        isOpen={addBookOpen}
        onClose={() => setAddBookOpen(false)}
        onSaved={(_saved, _isEdit, msg) => {
          setStatusNotice(msg || 'Book added to your library.')
          loadDashboard(statsPeriod)
        }}
      />
    </div>
  )
}

export default Home
