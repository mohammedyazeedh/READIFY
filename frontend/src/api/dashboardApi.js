import { deduplicateApiErrors, getFriendlyApiError } from '../utils/apiError'
import {
  fetchLibrary,
  fetchLibraryStats,
  fetchReadingStatistics,
} from './libraryApi'

export async function fetchDashboardState(period = 'weekly') {
  const [readingRes, recentRes, statsRes, readingStatsRes] =
    await Promise.allSettled([
      fetchLibrary({
        status: 'READING',
        sortBy: 'RECENT',
        page: 1,
        pageSize: 4,
      }),
      fetchLibrary({
        sortBy: 'RECENT',
        page: 1,
        pageSize: 4,
      }),
      fetchLibraryStats(),
      fetchReadingStatistics(period),
    ])

  const coreErrors = [readingRes, recentRes, statsRes]
    .filter((res) => res.status === 'rejected')
    .map((res) => res.reason)

  const statsFailed = readingStatsRes.status === 'rejected'
  const allCoreFailed = coreErrors.length === 3

  let errorMessage = ''
  let statsError = ''

  if (coreErrors.length > 0) {
    errorMessage = deduplicateApiErrors(
      allCoreFailed && statsFailed
        ? [...coreErrors, readingStatsRes.reason]
        : coreErrors
    )
  } else if (statsFailed) {
    statsError = getFriendlyApiError(readingStatsRes.reason)
  }

  return {
    continueReading:
      readingRes.status === 'fulfilled'
        ? readingRes.value?.items || []
        : [],
    recentBooks:
      recentRes.status === 'fulfilled' ? recentRes.value?.items || [] : [],
    stats: statsRes.status === 'fulfilled' ? statsRes.value : null,
    readingStats:
      readingStatsRes.status === 'fulfilled' ? readingStatsRes.value : null,
    errorMessage,
    statsError,
  }
}
