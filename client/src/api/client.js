import axios from 'axios'

const tokenKey = 'library_token'
const client = axios.create({ baseURL: '/api', headers: { 'Content-Type': 'application/json' } })

client.interceptors.request.use((config) => {
  const token = sessionStorage.getItem(tokenKey)
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

client.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      sessionStorage.removeItem(tokenKey)
      window.dispatchEvent(new Event('auth-expired'))
    }
    return Promise.reject(error)
  }
)

export default client
