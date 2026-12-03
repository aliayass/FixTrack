// API hatalarını tek tipte toplar.
// Backend [ApiController] validasyon hatalarında ValidationProblemDetails döner:
// { title, status, errors: { FullName: ["..."], ... } }
// Entegrasyonda fetch cevabı !response.ok ise bu sınıf fırlatılacak.

export class ApiError extends Error {
  readonly status: number
  readonly errors: Record<string, string[]>

  constructor(status: number, message: string, errors: Record<string, string[]> = {}) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.errors = errors
  }
}

export function errorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.status === 401) return 'Oturumunuzun süresi doldu. Lütfen tekrar giriş yapın.'
    if (error.status === 403) return 'Bu işlem için yetkiniz yok.'
    return error.message
  }
  return 'Beklenmeyen bir hata oluştu.'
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
