// API hatalarını tek tipte toplar.
// Backend her hatayı ProblemDetails (RFC 7807) olarak döner:
//   { title, status, detail?, errors?: { FullName: ["..."] }, traceId }
// http.ts, başarısız her cevabı bu sınıfa çevirir.

export class ApiError extends Error {
  readonly status: number
  readonly errors: Record<string, string[]>
  // ProblemDetails "title": backend'deki sabit hata başlığı (Türkçe mesaja çevirmek için).
  readonly title?: string
  // Sunucu log'undaki kayıtla eşleştirmek için (500 hatalarında kullanıcıya gösterilir).
  readonly traceId?: string

  constructor(
    status: number,
    message: string,
    errors: Record<string, string[]> = {},
    title?: string,
    traceId?: string,
  ) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.errors = errors
    this.title = title
    this.traceId = traceId
  }
}

// Backend'in iş kuralı hatalarının başlıkları (ApiExceptionHandler, controller'lar) → Türkçe.
// Backend mesajları İngilizce; arayüz Türkçe olduğu için bilinen başlıklar burada çevrilir.
const knownTitles: Record<string, string> = {
  'Customer cannot be deleted.': 'Bu müşterinin servis kayıtları olduğu için silinemez.',
  'Customer not found.': 'Müşteri bulunamadı.',
  'Invalid status transition.': 'Bu durum değişikliğine izin verilmiyor.',
  'Invalid assignment.': 'Bu atama yapılamaz: servis kapanmış veya teknisyen zaten atanmış.',
  'Invalid technician.': 'Seçilen kişi aktif bir teknisyen değil.',
  'Access denied.': 'Bu servis kaydı size atanmamış.',
  'Cannot change own account.': 'Kendi hesabınızı pasifleştiremez veya kendi Admin rolünüzü kaldıramazsınız.',
}

export function errorMessage(error: unknown): string {
  if (!(error instanceof ApiError)) return 'Beklenmeyen bir hata oluştu.'

  if (error.title && knownTitles[error.title]) return knownTitles[error.title]

  if (error.status === 0) return 'Sunucuya ulaşılamadı. Sunucunun çalıştığını ve bağlantınızı kontrol edin.'
  if (error.status === 401) return 'Oturumunuzun süresi doldu. Lütfen tekrar giriş yapın.'
  if (error.status === 403) return 'Bu işlem için yetkiniz yok.'
  if (error.status >= 500) {
    return error.traceId
      ? `Beklenmeyen bir hata oluştu. (Hata kodu: ${error.traceId})`
      : 'Beklenmeyen bir hata oluştu.'
  }

  // Gerçek API'den gelen ama tabloda olmayan hatalar: duruma göre genel Türkçe mesaj.
  if (error.title) {
    if (error.status === 400) return 'Formda eksik veya hatalı alanlar var.'
    if (error.status === 404) return 'Kayıt bulunamadı.'
    if (error.status === 409) return 'Bu işlem kaydın şu anki durumuyla çelişiyor.'
  }

  // Mock katmanının ürettiği hatalar (zaten Türkçe).
  return error.message
}

// Backend alan adları PascalCase gelir (FullName); formdaki camelCase alana çevirir.
export function fieldErrors(error: unknown): Record<string, string> {
  if (!(error instanceof ApiError)) return {}
  const result: Record<string, string> = {}
  for (const [key, messages] of Object.entries(error.errors)) {
    const field = key.charAt(0).toLowerCase() + key.slice(1)
    result[field] = messages[0]
  }
  return result
}
