import apiClient from './apiClient'

export async function fetchLibrary({
  search = '',
  status = 'ALL',
  genre = 'ALL',
  author = 'ALL',
  sortBy = 'RECENT',
  page = 1,
  pageSize = 12,
} = {}) {
  const params = {
    sort_by: sortBy,
    page,
    page_size: pageSize,
  }
  if (search.trim()) params.search = search.trim()
  if (status && status !== 'ALL') params.status = status
  if (genre && genre !== 'ALL') params.genre = genre
  if (author && author !== 'ALL') params.author = author

  const response = await apiClient.get('/library/', { params })
  return response.data?.data || { items: [], pagination: { current_page: 1, total_pages: 1, total_items: 0 } }
}

export async function fetchLibraryStats() {
  const response = await apiClient.get('/library/stats')
  return response.data?.data || {
    total_books: 0,
    currently_reading: 0,
    completed: 0,
    want_to_read: 0,
    on_hold: 0,
    favourite_books: 0,
  }
}

export async function fetchLibraryItem(libraryId) {
  const response = await apiClient.get(`/library/${libraryId}`)
  return response.data?.data || null
}

export async function addBookToLibrary(payload) {
  const response = await apiClient.post('/library/add', payload)
  return response.data
}

export async function updateLibraryItem(libraryId, payload) {
  const response = await apiClient.put(`/library/${libraryId}`, payload)
  return response.data
}

export async function deleteLibraryItem(libraryId) {
  const response = await apiClient.delete(`/library/${libraryId}`)
  return response.data
}

export async function updateLibraryProgress(
  libraryId,
  { currentPage, readingStatus }
) {
  const response = await apiClient.patch(`/library/${libraryId}/progress`, {
    current_page: Number(currentPage),
    reading_status: readingStatus,
  })
  return response.data
}

export async function fetchReadingStatistics(period = 'weekly') {
  const response = await apiClient.get('/library/reading-statistics', {
    params: { period },
  })
  return (
    response.data?.data || {
      period,
      period_label: '',
      total_pages_read: 0,
      total_books_completed: 0,
      total_books_added: 0,
      series: [],
    }
  )
}
