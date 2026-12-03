// Tüm API çağrılarının geçtiği tek nokta.
// Backend'deki merkezi hata yönetiminin (ApiExceptionHandler) frontend'deki karşılığı:
// - API adresini ekler, access token'ı Authorization header'ına koyar,
// - JSON gövdeyi hazırlar ve cevabı çözer,
// - başarısız cevabı (ProblemDetails) ApiError'a çevirir,
// - 401'de oturum yöneticisine haber verir (yeniden giriş).

import { User } from 'oidc-client-ts'
import { apiUrl, oidcConfig } from '../auth/oidcConfig'
import { ApiError } from './errors'

// oidc-client-ts kullanıcıyı sessionStorage'da bu anahtarla saklar.
const userStorageKey = `oidc.user:${oidcConfig.authority}:${oidcConfig.client_id}`

// apiFetch bir React bileşeni olmadığı için useAuth() kullanamaz;
// token'ı kütüphanenin sakladığı yerden okur.
function getAccessToken(): string | null {
  try {
    const stored = sessionStorage.getItem(userStorageKey)
    return stored ? User.fromStorageString(stored).access_token : null
  } catch {
    return null
  }
}

// 401 olduğunda ne yapılacağına oturum yöneticisi (OidcAuthProvider) karar verir.
// Bu katman React'i ve yönlendirmeyi bilmez; sadece "oturum düştü" der.
let unauthorizedHandler: (() => void) | null = null

export function setUnauthorizedHandler(handler: (() => void) | null) {
  unauthorizedHandler = handler
}

interface ProblemDetails {
  title?: string
  detail?: string
  errors?: Record<string, string[]>
  traceId?: string
}

interface ApiFetchOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'
  body?: unknown
  signal?: AbortSignal
}

export async function apiFetch<T>(path: string, options: ApiFetchOptions = {}): Promise<T> {
  const headers: Record<string, string> = { Accept: 'application/json' }

  const token = getAccessToken()
  if (token) headers.Authorization = `Bearer ${token}`

  if (options.body !== undefined) headers['Content-Type'] = 'application/json'

  let response: Response
  try {
    response = await fetch(`${apiUrl}${path}`, {
      method: options.method ?? 'GET',
      headers,
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
      signal: options.signal,
    })
  } catch (error) {
    // İstek bilerek iptal edildiyse (sayfadan çıkıldı) olduğu gibi bırak.
    if (error instanceof DOMException && error.name === 'AbortError') throw error
    // Sunucu kapalı, ağ yok veya CORS reddi: tarayıcı ayrıntı vermez.
    throw new ApiError(0, 'Sunucuya ulaşılamadı.')
  }

  if (response.status === 401) {
    unauthorizedHandler?.()
    throw new ApiError(401, 'Oturumunuzun süresi doldu.')
  }

  if (!response.ok) {
    throw await toApiError(response)
  }

  if (response.status === 204) {
    return undefined as T
  }

  return (await response.json()) as T
}

async function toApiError(response: Response): Promise<ApiError> {
  let problem: ProblemDetails | null = null
  try {
    problem = (await response.json()) as ProblemDetails
  } catch {
    // Gövde yok veya JSON değil.
  }

  return new ApiError(
    response.status,
    problem?.detail ?? problem?.title ?? response.statusText,
    problem?.errors ?? {},
    problem?.title,
    problem?.traceId,
  )
}
