import { createContext, useContext } from 'react'
import type { Role } from '../types'

// Uygulamanın geri kalanı yalnızca bu arayüzü bilir.
// Entegrasyonda MockAuthProvider yerine OIDC (react-oidc-context) tabanlı bir provider
// aynı değerleri sağlayacak: user bilgisi id_token'dan (sub, name, role) okunacak.
export interface CurrentUser {
  userId: string
  name: string
  email: string
  roles: Role[]
}

export interface AuthState {
  user: CurrentUser | null
  login: (role: Role) => Promise<void>
  logout: () => void
  hasRole: (...roles: Role[]) => boolean
}

export const AuthContext = createContext<AuthState | null>(null)

export function useAuth(): AuthState {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth, AuthProvider içinde kullanılmalı.')
  return context
}
