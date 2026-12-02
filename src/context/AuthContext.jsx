import { createContext, useContext, useState, useEffect, useCallback } from 'react'
import { api } from '../services/api.js'

const AuthContext = createContext(null)

function cachedProfile() {
  try {
    return JSON.parse(localStorage.getItem('som_user') || 'null')
  } catch {
    return null
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [verifying, setVerifying] = useState(() => Boolean(localStorage.getItem('som_token')))

  const publish = useCallback((profile) => {
    if (profile) localStorage.setItem('som_user', JSON.stringify(profile))
    else localStorage.removeItem('som_user')
    setUser(profile)
  }, [])

  const logout = useCallback(() => {
    localStorage.removeItem('som_token')
    publish(null)
    setVerifying(false)
  }, [publish])

  const login = (profile, token) => {
    if (!profile?.id || !token) return
    publish({ ...profile, role: profile.role || 'student' })
    localStorage.setItem('som_token', token)
    setVerifying(false)
  }

  const updateUser = (updates) => {
    const current = cachedProfile()
    if (!user || !localStorage.getItem('som_token') || current?.id !== user.id) return
    const { id, email, role, ...preferences } = updates
    publish({ ...current, ...preferences, id: user.id, email: user.email, role: user.role })
  }

  useEffect(() => {
    let generation = 0
    async function restore() {
      const request = ++generation
      const token = localStorage.getItem('som_token')
      const current = () => request === generation && localStorage.getItem('som_token') === token
      if (!token) {
        logout()
        return
      }
      setVerifying(true)
      setUser(null)
      try {
        const data = await api.verifySession()
        if (!current()) return
        if (!data?.valid || !data.user?.id || !data.user.role) {
          logout()
          return
        }
        const cached = cachedProfile()
        const preferences = cached?.id === data.user.id ? cached : {}
        publish({ ...preferences, ...data.user })
      } catch {
        if (current()) logout()
      } finally {
        if (current()) setVerifying(false)
      }
    }
    const changed = (event) => {
      if (event.key === 'som_token' || event.key === null) restore()
    }
    window.addEventListener('storage', changed)
    window.addEventListener('som:force-logout', logout)
    restore()
    return () => {
      generation++
      window.removeEventListener('storage', changed)
      window.removeEventListener('som:force-logout', logout)
    }
  }, [logout, publish])

  return (
    <AuthContext.Provider value={{ user, login, logout, updateUser, verifying }}>
      {verifying ? <p role="status">Checking your sign-in…</p> : children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
