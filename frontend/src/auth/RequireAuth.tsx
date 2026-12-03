import { Navigate, Outlet, useLocation } from 'react-router-dom'
import type { Role } from '../types'
import { useAuth } from './AuthContext'
import { EmptyState } from '../components/ui/EmptyState'
import { PageLoader } from '../components/ui/Spinner'

// Giriş yapılmamışsa login sayfasına yönlendirir; dönüşte aynı sayfaya gelinir.
export function RequireAuth() {
  const { user, isLoading } = useAuth()
  const location = useLocation()

  // Sayfa yenilendiğinde kayıtlı oturum okunurken kullanıcı bir an "yok" görünür;
  // bu sırada login'e atılmasın.
  if (isLoading) {
    return <PageLoader label="Oturum kontrol ediliyor…" />
  }

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />
  }
  return <Outlet />
}

// Backend'deki [Authorize(Roles = "...")] kuralının ekran karşılığı.
// Asıl güvenlik backend'dedir; bu sadece kullanıcıyı gereksiz ekranlardan korur.
export function RequireRole({ roles }: { roles: Role[] }) {
  const { hasRole } = useAuth()
  if (!hasRole(...roles)) {
    return (
      <EmptyState
        icon="lock"
        title="Bu sayfaya erişim yetkiniz yok"
        description="Bu işlem sadece belirli roller tarafından yapılabilir."
      />
    )
  }
  return <Outlet />
}
