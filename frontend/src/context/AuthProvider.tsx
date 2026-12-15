import { useCallback, useEffect, useState, type ReactNode } from 'react'

import { authApi, clearToken, getToken, setToken } from '../services/api'
import type { User } from '../types'
import { AuthContext, type AuthContextValue } from './auth-context'

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!getToken()) {
      setLoading(false)
      return
    }
    let active = true
    authApi
      .me()
      .then((data) => {
        if (active) setUser(data)
      })
      .catch(() => {
        clearToken()
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  const login = useCallback(async (email: string, password: string) => {
    const { token, user: logged } = await authApi.login(email, password)
    setToken(token)
    setUser(logged)
  }, [])

  const logout = useCallback(async () => {
    try {
      await authApi.logout()
    } catch {
      // El token pudo expirar: se limpia igualmente en el cliente.
    }
    clearToken()
    setUser(null)
  }, [])

  const value: AuthContextValue = { user, loading, login, logout }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
