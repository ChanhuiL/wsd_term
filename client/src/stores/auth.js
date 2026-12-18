import { reactive } from 'vue'
import { authApi } from '../api/auth.js'

const tokenKey = 'library_token'
let loadUserPromise = null

export const authState = reactive({
  token: sessionStorage.getItem(tokenKey),
  user: null,
  initialized: false,
  loading: false
})

export function setSession(token, user) {
  sessionStorage.setItem(tokenKey, token)
  authState.token = token
  authState.user = user
}

export function logout() {
  sessionStorage.removeItem(tokenKey)
  authState.token = null
  authState.user = null
}

export function loadUser() {
  if (authState.initialized) return Promise.resolve(authState.user)
  if (loadUserPromise) return loadUserPromise

  loadUserPromise = (async () => {
    authState.loading = true
    try {
      if (authState.token) authState.user = (await authApi.me()).data.user
    } catch {
      logout()
    } finally {
      authState.loading = false
      authState.initialized = true
    }
    return authState.user
  })()

  return loadUserPromise.finally(() => {
    loadUserPromise = null
  })
}

export async function login(payload) {
  const data = (await authApi.login(payload)).data
  setSession(data.token, data.user)
  authState.initialized = true
  return data.user
}

export async function register(payload) {
  const data = (await authApi.register(payload)).data
  setSession(data.token, data.user)
  authState.initialized = true
  return data.user
}

window.addEventListener('auth-expired', logout)
