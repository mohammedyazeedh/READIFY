import apiClient from './apiClient'

export async function createNote({ book_id, title, content }) {
  const response = await apiClient.post('/notes/', {
    book_id: Number(book_id),
    title: String(title ?? '').trim(),
    content: String(content ?? '').trim(),
  })
  return response.data
}

export async function getAllNotes({
  search = '',
  bookId = '',
  sortBy = 'RECENT',
} = {}) {
  const params = {}
  if (search && search.trim()) params.search = search.trim()
  if (bookId && bookId !== 'ALL') params.book_id = Number(bookId)
  if (sortBy) params.sort_by = sortBy

  const response = await apiClient.get('/notes/', { params })
  return response.data?.data || []
}

export async function getBookNotes(bookId) {
  const response = await apiClient.get(`/notes/book/${bookId}`)
  return response.data?.data || []
}

export async function getNoteById(noteId) {
  const response = await apiClient.get(`/notes/${noteId}`)
  return response.data?.data || null
}

export async function updateNote(noteId, { title, content }) {
  const payload = {}
  if (title !== undefined) payload.title = String(title).trim()
  if (content !== undefined) payload.content = String(content).trim()

  const response = await apiClient.put(`/notes/${noteId}`, payload)
  return response.data
}

export async function deleteNote(noteId) {
  const response = await apiClient.delete(`/notes/${noteId}`)
  return response.data
}
