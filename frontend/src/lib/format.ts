import { staff } from '../mocks/data'

const dateFormatter = new Intl.DateTimeFormat('tr-TR', { day: '2-digit', month: 'short', year: 'numeric' })
const dateTimeFormatter = new Intl.DateTimeFormat('tr-TR', {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
})
const relativeFormatter = new Intl.RelativeTimeFormat('tr-TR', { numeric: 'auto' })

export function formatDate(iso: string): string {
  return dateFormatter.format(new Date(iso))
}

export function formatDateTime(iso: string): string {
  return dateTimeFormatter.format(new Date(iso))
}

export function formatRelative(iso: string): string {
  const diffMs = new Date(iso).getTime() - Date.now()
  const minutes = Math.round(diffMs / 60000)
  if (Math.abs(minutes) < 60) return relativeFormatter.format(minutes, 'minute')
  const hours = Math.round(minutes / 60)
  if (Math.abs(hours) < 24) return relativeFormatter.format(hours, 'hour')
  return relativeFormatter.format(Math.round(hours / 24), 'day')
}

export function initials(fullName: string): string {
  return fullName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]!.toLocaleUpperCase('tr-TR'))
    .join('')
}

// API kullanıcı adını değil sadece id'yi döner (changedByUserId, createdByUserId).
// Mock'ta isim gösteriyoruz; gerçek API'de bir kullanıcı endpoint'i yoksa kısa id gösterilir.
export function userLabel(userId: string): string {
  return staff.find((u) => u.userId === userId)?.fullName ?? `Kullanıcı ${userId.slice(0, 8)}`
}

export function trSearch(value: string): string {
  return value.toLocaleLowerCase('tr-TR')
}

// Cihazın atölyede geçirdiği gün (teslim alındığı gün = 1. gün).
export function daysInShop(receivedAtIso: string, untilIso?: string): number {
  const start = new Date(receivedAtIso)
  const end = untilIso ? new Date(untilIso) : new Date()
  start.setHours(0, 0, 0, 0)
  end.setHours(0, 0, 0, 0)
  return Math.max(1, Math.round((end.getTime() - start.getTime()) / 86400000) + 1)
}

const longDateFormatter = new Intl.DateTimeFormat('tr-TR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
export function formatLongDate(date = new Date()): string {
  return longDateFormatter.format(date)
}

const shortStampFormatter = new Intl.DateTimeFormat('tr-TR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })
// Fiş üzerindeki gibi: 28.11.2026 09:15
export function formatStamp(iso: string): string {
  return shortStampFormatter.format(new Date(iso)).replace(',', '')
}

const currencyFormatter = new Intl.NumberFormat('tr-TR', { style: 'currency', currency: 'TRY', maximumFractionDigits: 0 })
export function formatMoney(value: number): string {
  return currencyFormatter.format(value)
}
