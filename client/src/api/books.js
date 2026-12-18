import client from './client.js'

export const booksApi = {
  list: (includeInactive = false) => client.get('/books', { params: includeInactive ? { includeInactive: true } : {} }),
  detail: (id) => client.get(`/books/${id}`),
  create: (payload) => client.post('/books', payload),
  update: (id, payload) => client.patch(`/books/${id}`, payload),
  deactivate: (id) => client.delete(`/books/${id}`)
}
