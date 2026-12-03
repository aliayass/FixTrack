// Gerçek oturum yönetimi: OIDC Authorization Code + PKCE (react-oidc-context / oidc-client-ts).
// Kütüphanenin oturumunu uygulamanın kendi AuthContext arayüzüne çevirir;
// sayfalar kütüphaneyi değil sadece useAuth()'u bilir.

import { useCallback, useEffect, useMemo, type ReactNode } from 'react'
import { AuthProvider as OidcProvider, useAuth as useOidc } from 'react-oidc-context'
import type { User } from 'oidc-client-ts'
import type { Role } from '../types'
import { setMockCurrentUser } from '../mocks/session'
import { setUnauthorizedHandler } from '../api/http'
import { AuthContext, type AuthState, type CurrentUser } from './AuthContext'
import { oidcConfig } from './oidcConfig'

const knownRoles: Role[] = ['Admin', 'Receptionist', 'Technician']

// Login dönüşünde adres çubuğundaki ?code=...&state=... parametrelerini temizler
// (code tek kullanımlıktır; sayfa yenilenince tekrar işlenmeye çalışılmasın).
function onSigninCallback() {
  window.history.replaceState({}, document.title, window.location.pathname)
}

// id_token claim'leri → uygulamanın kullanıcı modeli.
function toCurrentUser(user: User | null | undefined): CurrentUser | null {
  if (!user) return null

  const profile = user.profile
  const roleClaim = profile.role as string | string[] | undefined
  const roles = (Array.isArray(roleClaim) ? roleClaim : roleClaim ? [roleClaim] : []).filter(
    (role): role is Role => knownRoles.includes(role as Role),
  )

  return {
    userId: profile.sub,
    name: profile.name ?? profile.email ?? '',
    email: profile.email ?? '',
    roles,
  }
}

function AuthBridge({ children }: { children: ReactNode }) {
  const oidc = useOidc()
  const { signinRedirect, signoutRedirect } = oidc

  const user = useMemo(() => toCurrentUser(oidc.user), [oidc.user])

  // Geçiş dönemi: ekranlar henüz mock veriyle çalışıyor ve mock katmanı
  // "işlemi yapan kullanıcıyı" buradan okuyor. API bağlanınca kaldırılacak.
  useEffect(() => {
    setMockCurrentUser(user?.userId ?? null)
  }, [user])

  // API 401 dönerse (token iptal edilmiş, kullanıcı pasifleştirilmiş...) yeniden girişe gönder;
  // girişten sonra kullanıcı bulunduğu sayfaya döner.
  useEffect(() => {
    setUnauthorizedHandler(() => {
      void signinRedirect({
        state: { returnTo: window.location.pathname + window.location.search },
      })
    })
    return () => setUnauthorizedHandler(null)
  }, [signinRedirect])

  const login = useCallback(
    (returnTo?: string) => signinRedirect({ state: { returnTo: returnTo ?? '/' } }),
    [signinRedirect],
  )

  // API'deki cookie oturumunu da kapatmak için /connect/logout'a yönlendirir.
  const logout = useCallback(() => signoutRedirect(), [signoutRedirect])

  const value = useMemo<AuthState>(
    () => ({
      user,
      isLoading: oidc.isLoading,
      login,
      logout,
      hasRole: (...roles) => !!user && roles.some((r) => user.roles.includes(r)),
    }),
    [user, oidc.isLoading, login, logout],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function OidcAuthProvider({ children }: { children: ReactNode }) {
  return (
    <OidcProvider {...oidcConfig} onSigninCallback={onSigninCallback}>
      <AuthBridge>{children}</AuthBridge>
    </OidcProvider>
  )
}
