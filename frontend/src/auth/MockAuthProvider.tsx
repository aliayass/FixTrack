// SAHTE oturum yönetimi: gerçek login yok, seçilen role göre örnek kullanıcıyla giriş yapılır.
// Entegrasyonda bu dosya OIDC Authorization Code + PKCE akışıyla değiştirilecek.

import { useCallback, useMemo, useState, type ReactNode } from 'react'
import type { Role } from '../types'
import { demoAccounts, staff } from '../mocks/data'
import { setMockCurrentUser } from '../mocks/session'
import { AuthContext, type AuthState, type CurrentUser } from './AuthContext'

const storageKey = 'fixtrack.mockUserId'

function userFromId(userId: string | null): CurrentUser | null {
  const member = staff.find((u) => u.userId === userId)
  if (!member) return null
  return { userId: member.userId, name: member.fullName, email: member.email, roles: [member.role] }
}

function readStoredUser(): CurrentUser | null {
  try {
    const user = userFromId(sessionStorage.getItem(storageKey))
    setMockCurrentUser(user?.userId ?? null)
    return user
  } catch {
    return null
  }
}

export function MockAuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<CurrentUser | null>(readStoredUser)

  const login = useCallback(async (role: Role) => {
    await new Promise((resolve) => setTimeout(resolve, 400))
    const mock = demoAccounts[role]
    const next = userFromId(mock.userId)
    setMockCurrentUser(mock.userId)
    try {
      sessionStorage.setItem(storageKey, mock.userId)
    } catch {
      // Depolama kapalıysa oturum sadece bellekte tutulur.
    }
    setUser(next)
  }, [])

  const logout = useCallback(() => {
    setMockCurrentUser(null)
    try {
      sessionStorage.removeItem(storageKey)
    } catch {
      // yok say
    }
    setUser(null)
  }, [])

  const value = useMemo<AuthState>(
    () => ({
      user,
      login,
      logout,
      hasRole: (...roles) => !!user && roles.some((r) => user.roles.includes(r)),
    }),
    [user, login, logout],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
