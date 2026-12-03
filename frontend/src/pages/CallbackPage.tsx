// /callback: FixTrack giriş sayfasından dönülen adres.
// Kütüphane adresteki code'u otomatik olarak token'a çevirir; bu sayfa sadece sonucu bekler
// ve kullanıcıyı girişten önce bulunduğu sayfaya götürür.

import { Navigate } from 'react-router-dom'
import { useAuth as useOidc } from 'react-oidc-context'
import { Button } from '../components/ui/Button'
import { PageLoader } from '../components/ui/Spinner'
import { useDocumentTitle } from '../hooks/useDocumentTitle'

export function CallbackPage() {
  useDocumentTitle('Giriş yapılıyor')
  const oidc = useOidc()

  if (oidc.error) {
    return (
      <div className="mx-auto max-w-md px-4 py-20 text-center">
        <h1 className="text-lg font-semibold">Giriş tamamlanamadı</h1>
        <p className="mt-2 text-sm text-muted">{oidc.error.message}</p>
        <Button className="mt-6" onClick={() => window.location.assign('/login')}>
          Giriş sayfasına dön
        </Button>
      </div>
    )
  }

  if (oidc.isLoading || !oidc.user) {
    return <PageLoader label="Giriş yapılıyor…" />
  }

  const returnTo = (oidc.user.state as { returnTo?: string } | undefined)?.returnTo ?? '/'
  return <Navigate to={returnTo} replace />
}
