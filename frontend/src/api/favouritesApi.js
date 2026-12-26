import apiClient from './apiClient'

export async function fetchFavourites(search = '') {
  const params = search.trim() ? { search: search.trim() } : {}
  const response = await apiClient.get('/favourites/', { params })
  return response.data?.data || []
}

export async function addToFavourites(bookId) {
  const response = await apiClient.post(`/favourites/${bookId}`)
  return response.data
}

export async function removeFromFavourites(bookId) {
  const response = await apiClient.delete(`/favourites/${bookId}`)
  return response.data
}

export async function checkFavouriteStatus(bookId) {
  const response = await apiClient.get(`/favourites/${bookId}/check`)
  return Boolean(response.data?.data?.is_favourite)
}
