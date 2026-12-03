// Personel API'si: gerçek backend'e bağlı.
//   listStaff       → GET  /api/users                 (Admin, Receptionist)
//   listTechnicians → GET  /api/users?role=Technician (Admin, Receptionist) — yalnızca aktifler döndürülür
//   createStaff     → POST /api/users                 (Admin)
//   updateStaff     → PUT  /api/users/{id}            (Admin; kendi hesabını pasifleştiremez → 409)

import type { CreateStaffRequest, StaffResponse, UpdateStaffRequest } from '../types'
import { personName } from '../lib/format'
import { apiFetch } from './http'

// Ad soyadı tanımlanmamış eski hesaplarda yedek ad (bkz. personName).
// Yalnızca seçim listelerinde kullanılır; personel yönetiminde ad düzenlenebildiği için
// listStaff ham değeri döner (yedek metin forma girip gerçek ad olarak kaydedilmesin).
const withName = (member: StaffResponse): StaffResponse => ({ ...member, fullName: personName(member.fullName) })

export function listStaff(): Promise<StaffResponse[]> {
  return apiFetch<StaffResponse[]>('/api/users')
}

export async function listTechnicians(): Promise<StaffResponse[]> {
  const technicians = await apiFetch<StaffResponse[]>('/api/users?role=Technician')
  // Pasif teknisyene iş atanamaz (backend de reddeder); seçim listelerinde gösterilmez.
  return technicians.filter((t) => t.isActive).map(withName)
}

export function createStaff(request: CreateStaffRequest): Promise<StaffResponse> {
  return apiFetch<StaffResponse>('/api/users', {
    method: 'POST',
    body: {
      fullName: request.fullName.trim(),
      email: request.email.trim(),
      role: request.role,
      // Arayüzdeki "geçici şifre" backend'in password alanıdır.
      password: request.temporaryPassword,
    },
  })
}

export function updateStaff(userId: string, request: UpdateStaffRequest): Promise<StaffResponse> {
  return apiFetch<StaffResponse>(`/api/users/${userId}`, {
    method: 'PUT',
    body: { fullName: request.fullName.trim(), role: request.role, isActive: request.isActive },
  })
}
