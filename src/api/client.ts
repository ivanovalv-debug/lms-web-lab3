import axios from 'axios'

const TOKEN_KEY = 'lms-web-token'

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api'
})

export function getToken() {
  try {
    return localStorage.getItem(TOKEN_KEY)
  } catch {
    return null
  }
}

export function setToken(token: string) {
  try {
    localStorage.setItem(TOKEN_KEY, token)
  } catch {
    // Демонстрационный режим: если хранилище недоступно, токен живёт в памяти axios.
  }
}

export function clearToken() {
  try {
    localStorage.removeItem(TOKEN_KEY)
  } catch {
    // ignore
  }
}

api.interceptors.request.use((config) => {
  const token = getToken()
  if (token) {
    config.headers = config.headers || {}
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

export function apiErrorMessage(error: unknown, fallback = 'Что-то пошло не так. Попробуйте ещё раз.') {
  const candidate = error as { response?: { data?: { error?: string } }; message?: string }
  return candidate?.response?.data?.error || candidate?.message || fallback
}
