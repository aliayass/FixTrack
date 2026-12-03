import { createContext, useContext } from 'react'
import type { Role } from '../types'

// Uygulamanın geri kalanı yalnızca bu arayüzü bilir.
// OidcAuthProvider bu değerleri OIDC oturumundan (id_token: sub, name, email, role) üretir.
export interface CurrentUser {
  userId: string
  name: string
  email: string
  roles: Role[]
}

export interface AuthState {
  user: CurrentUser | null
  // Sayfa açılırken kayıtlı oturum okunuyor veya login dönüşü işleniyor.
  isLoading: boolean
  // FixTrack giriş sayfasına yönlendirir; girişten sonra returnTo adresine dönülür.
  login: (returnTo?: string) => Promise<void>
  logout: () => Promise<void>
  hasRole: (...roles: Role[]) => boolean
}

export const AuthContext = createContext<AuthState | null>(null)

export function useAuth(): AuthState {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth, AuthProvider içinde kullanılmalı.')
  return context
}
