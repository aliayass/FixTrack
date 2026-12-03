import { Link } from 'react-router-dom'
import { buttonClass } from '../components/ui/buttonStyles'
import { EmptyState } from '../components/ui/EmptyState'

export function NotFoundPage() {
  return (
    <EmptyState
      icon="search"
      title="Sayfa bulunamadı"
      description="Aradığınız sayfa taşınmış veya hiç var olmamış olabilir."
      action={
        <Link to="/" className={buttonClass('secondary')}>
          Atölye panosuna dön
        </Link>
      }
    />
  )
}
