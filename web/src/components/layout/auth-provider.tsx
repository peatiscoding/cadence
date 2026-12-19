'use client'

import { createContext, useContext, useEffect, useState, useCallback } from 'react'
import type { ICurrentSession } from '@/lib/authentication/interface'
import { impls } from '@/lib/impls'

interface AuthContextValue {
  user: ICurrentSession | null
  loading: boolean
  login: () => Promise<void>
  logout: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue>({
  user: null,
  loading: true,
  login: async () => {},
  logout: async () => {},
})

export function useAuth() {
  return useContext(AuthContext)
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<ICurrentSession | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const unsubscribe = impls.authProvider.onAuthStateChanged((session) => {
      setUser(session)
      setLoading(false)
    })
    return unsubscribe
  }, [])

  const login = useCallback(async () => {
    await impls.authProvider.login()
  }, [])

  const logout = useCallback(async () => {
    await impls.authProvider.logout()
    setUser(null)
  }, [])

  return (
    <AuthContext.Provider value={{ user, loading, login, logout }}>
      {children}
    </AuthContext.Provider>
  )
}
