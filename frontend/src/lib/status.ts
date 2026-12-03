import type { ApprovalDecision, Role, ServiceStatus } from '../types'

// Backend enum sırası (FixTrack.Domain/Enums/ServiceStatus.cs) ile aynı.
export const serviceStatuses: ServiceStatus[] = [
  'Received',
  'Diagnosed',
  'WaitingForApproval',
  'Repairing',
  'ReadyForPickup',
  'Delivered',
  'Canceled',
]

interface StatusMeta {
  label: string
  short: string
  description: string
  // Mühür: çerçeve + yazı rengi
  stamp: string
  // Sütun/çizgi için düz renk
  dot: string
}

export const statusMeta: Record<ServiceStatus, StatusMeta> = {
  Received: {
    label: 'Teslim alındı',
    short: 'Kabul',
    description: 'Cihaz servise kabul edildi',
    stamp: 'text-slate-600 border-slate-400 dark:text-slate-300 dark:border-slate-500',
    dot: 'bg-slate-500',
  },
  Diagnosed: {
    label: 'Arıza tespit edildi',
    short: 'Teşhis',
    description: 'Teknisyen inceledi',
    stamp: 'text-blue-700 border-blue-600/70 dark:text-blue-300 dark:border-blue-400/70',
    dot: 'bg-blue-600',
  },
  WaitingForApproval: {
    label: 'Onay bekliyor',
    short: 'Onay',
    description: 'Müşteri onayı bekleniyor',
    stamp: 'text-amber-700 border-amber-600/80 dark:text-amber-300 dark:border-amber-400/70',
    dot: 'bg-amber-500',
  },
  Repairing: {
    label: 'Tamirde',
    short: 'Onarım',
    description: 'Onarım sürüyor',
    stamp: 'text-brand border-brand/80',
    dot: 'bg-brand',
  },
  ReadyForPickup: {
    label: 'Teslime hazır',
    short: 'Hazır',
    description: 'Müşteri bekleniyor',
    stamp: 'text-emerald-700 border-emerald-600/80 dark:text-emerald-300 dark:border-emerald-400/70',
    dot: 'bg-emerald-600',
  },
  Delivered: {
    label: 'Teslim edildi',
    short: 'Teslim',
    description: 'Süreç tamamlandı',
    stamp: 'text-subtle border-border-strong',
    dot: 'bg-stone-400',
  },
  Canceled: {
    label: 'İptal edildi',
    short: 'İptal',
    description: 'İşlem yapılmadan kapatıldı',
    stamp: 'text-danger border-danger/70',
    dot: 'bg-danger',
  },
}

// Atölyede hâlâ işlem bekleyen kayıtlar.
export const openStatuses: ServiceStatus[] = ['Received', 'Diagnosed', 'WaitingForApproval', 'Repairing']

// Atölye panosundaki sütunlar (tezgâhtaki iş akışı).
export const boardStatuses: ServiceStatus[] = ['Received', 'Diagnosed', 'WaitingForApproval', 'Repairing', 'ReadyForPickup']

// Süreç çizgisi: iptal hariç normal akış.
export const processSteps: ServiceStatus[] = ['Received', 'Diagnosed', 'WaitingForApproval', 'Repairing', 'ReadyForPickup', 'Delivered']

export const roleLabels: Record<Role, string> = {
  Admin: 'Yönetici',
  Receptionist: 'Resepsiyon',
  Technician: 'Teknisyen',
}

// Bir cihaz atölyede bu kadar günden fazla kalırsa uyarı gösterilir.
export const agingThresholdDays = 7

// Backend ile birebir aynı geçiş kuralları (FixTrack.Domain/Entities/ServiceOrder.cs → AllowedTransitions).
// Arayüz sadece izinli adımları gösterir; son karar yine backend'dedir (geçersiz geçiş → 409).
export const allowedTransitions: Record<ServiceStatus, ServiceStatus[]> = {
  Received: ['Diagnosed', 'Canceled'],
  Diagnosed: ['WaitingForApproval', 'Repairing', 'Canceled'],
  WaitingForApproval: ['Repairing', 'Canceled'],
  Repairing: ['ReadyForPickup', 'Canceled'],
  ReadyForPickup: ['Delivered', 'Canceled'],
  Delivered: [],
  Canceled: [],
}

// Geçiş butonlarında kullanılan eylem dili.
export const transitionAction: Record<ServiceStatus, string> = {
  Received: 'Kabul et',
  Diagnosed: 'Teşhisi tamamla',
  WaitingForApproval: 'Müşteri onayına gönder',
  Repairing: 'Onarıma başla',
  ReadyForPickup: 'Onarımı bitir',
  Delivered: 'Müşteriye teslim et',
  Canceled: 'Servisi iptal et',
}

export const approvalMeta: Record<ApprovalDecision, { label: string; tone: string }> = {
  NotRequested: { label: 'Teklif verilmedi', tone: 'text-subtle border-border-strong' },
  NotRequired: { label: 'Onay gerekmiyor', tone: 'text-muted border-border-strong' },
  Pending: { label: 'Müşteri yanıtı bekleniyor', tone: 'text-amber-700 border-amber-600/80 dark:text-amber-300 dark:border-amber-400/70' },
  Approved: { label: 'Müşteri onayladı', tone: 'text-emerald-700 border-emerald-600/80 dark:text-emerald-300 dark:border-emerald-400/70' },
  Rejected: { label: 'Müşteri reddetti', tone: 'text-danger border-danger/70' },
}
