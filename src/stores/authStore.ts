// src/stores/authStore.ts
import { reactive } from 'vue'
import { api, apiErrorMessage, clearToken, getToken, setToken } from '@/api/client'

export interface AuthUser {
  id?: string
  name: string
  email: string
  role?: 'student' | 'teacher' | 'admin'
  roles?: string[]
}

const STORAGE_KEY = 'lms-web-user'

let authInitPromise: Promise<void> | null = null

const loadUser = (): AuthUser | null => {
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    return saved ? (JSON.parse(saved) as AuthUser) : null
  } catch {
    return null
  }
}

const saveUser = (user: AuthUser | null) => {
  try {
    if (user) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(user))
    } else {
      localStorage.removeItem(STORAGE_KEY)
    }
  } catch {
    // Демонстрационный прототип: если хранилище недоступно, работаем в памяти.
  }
}

export const authStore = reactive({
  user: loadUser(),
  loading: false,
  initialized: false,

  get isAuthenticated(): boolean {
    return Boolean(this.user && getToken())
  },

  get roles(): string[] {
    if (Array.isArray(this.user?.roles) && this.user.roles.length) return this.user.roles
    return this.user?.role ? [this.user.role] : []
  },

  get isTeacher(): boolean {
    return this.roles.includes('teacher') || this.roles.includes('admin')
  },

  get isAdmin(): boolean {
    return this.roles.includes('admin')
  },

  get displayName(): string {
    return this.user?.name?.trim().split(/\s+/)[0] || 'Александра'
  },

  async init() {
    if (this.initialized) return
    if (authInitPromise) return authInitPromise

    authInitPromise = (async () => {
      if (!getToken()) {
        this.initialized = true
        return
      }

      try {
        const { data } = await api.get('/auth/me')
        this.user = {
          id: data.user.id,
          name: data.user.name,
          email: data.user.email,
          role: data.user.role,
          roles: data.user.roles
        }
        saveUser(this.user)
      } catch {
        this.logout()
      } finally {
        this.initialized = true
      }
    })()

    try {
      await authInitPromise
    } finally {
      authInitPromise = null
    }
  },

  updateUser(user: AuthUser) {
    this.user = user
    saveUser(this.user)
  },

  async login(email: string, password: string) {
    this.loading = true
    try {
      const { data } = await api.post('/auth/login', { email, password })
      setToken(data.token)
      this.user = {
        id: data.user.id,
        name: data.user.name,
        email: data.user.email,
        role: data.user.role,
        roles: data.user.roles
      }
      saveUser(this.user)
      return this.user
    } catch (error) {
      throw new Error(apiErrorMessage(error, 'Не удалось войти. Проверьте почту и пароль.'))
    } finally {
      this.loading = false
    }
  },

  async register({ name, email, password }: { name: string; email: string; password: string }) {
    this.loading = true
    try {
      const { data } = await api.post('/auth/register', { name, email, password })
      setToken(data.token)
      this.user = {
        id: data.user.id,
        name: data.user.name,
        email: data.user.email,
        role: data.user.role || 'student',
        roles: data.user.roles || ['student']
      }
      saveUser(this.user)
      return this.user
    } catch (error) {
      throw new Error(apiErrorMessage(error, 'Не удалось создать аккаунт.'))
    } finally {
      this.loading = false
    }
  },

  logout() {
    this.user = null
    clearToken()
    saveUser(null)
  }
})
