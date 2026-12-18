import client from './client.js'

export const loansApi = {
  create: (bookId) => client.post('/loans', { bookId }),
  mine: () => client.get('/loans/me'),
  all: () => client.get('/loans'),
  approve: (id) => client.patch(`/loans/${id}/approve`),
  reject: (id) => client.patch(`/loans/${id}/reject`),
  cancel: (id) => client.patch(`/loans/${id}/cancel`),
  returnBook: (id) => client.patch(`/loans/${id}/return`)
}
