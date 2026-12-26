import apiClient from './apiClient'

export async function fetchReadingBooks(status = 'CURRENTLY_READING') {
  const params = status ? { status } : {}
  const response = await apiClient.get('/reading/', { params })
  return response.data?.data || []
}

export async function fetchBookReadingProgress(libraryId) {
  const response = await apiClient.get(`/reading/${libraryId}`)
  return response.data?.data || null
}

export async function updateReadingProgress(libraryId, currentPage) {
  const response = await apiClient.put(`/reading/${libraryId}/progress`, {
    current_page: Number(currentPage),
  })
  return response.data
}

export async function updateReadingStatus(libraryId, readingStatus) {
  const response = await apiClient.patch(`/reading/${libraryId}/status`, {
    reading_status: readingStatus,
  })
  return response.data
}

export async function fetchReadingStats() {
  const response = await apiClient.get('/reading/stats')
  return response.data?.data || {
    total_books: 0,
    currently_reading: 0,
    completed_books: 0,
    total_pages_read: 0,
    total_pages_remaining: 0,
    average_progress: 0,
  }
}
