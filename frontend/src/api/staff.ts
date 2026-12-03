// Personel API'si. [GELECEK - MVP 1: "çalışan yetkilerini yönetir"]
// ŞU AN: mock veri ile çalışır. Backend'de henüz kullanıcı yönetimi endpoint'i yok.
//   listStaff       → GET  /api/users                 (Admin)
//   listTechnicians → GET  /api/users?role=Technician (Admin, Receptionist)
//   createStaff     → POST /api/users                 (Admin)
//   updateStaff     → PUT  /api/users/{id}            (Admin)

import type { CreateStaffRequest, StaffResponse, UpdateStaffRequest } from '../types'
import { delay, staff } from '../mocks/data'
import { ApiError } from './errors'

const emailPattern = /^[^\s@]+@[^\s@]+$/

export async function listStaff(): Promise<StaffResponse[]> {
  return delay(structuredClone(staff))
}

export async function listTechnicians(): Promise<StaffResponse[]> {
  return delay(structuredClone(staff.filter((s) => s.role === 'Technician' && s.isActive)))
}

export async function createStaff(request: CreateStaffRequest): Promise<StaffResponse> {
  const errors: Record<string, string[]> = {}
  if (!request.fullName.trim()) errors.FullName = ['Ad soyad zorunludur.']
  if (!emailPattern.test(request.email.trim())) errors.Email = ['Geçerli bir e-posta adresi girin.']
  else if (staff.some((s) => s.email.toLowerCase() === request.email.trim().toLowerCase())) {
    errors.Email = ['Bu e-posta ile kayıtlı bir personel var.']
  }
  // Backend parola politikası (Program.cs): en az 8 karakter, büyük harf, küçük harf, rakam.
  const p = request.temporaryPassword
  if (p.length < 8 || !/[A-Z]/.test(p) || !/[a-z]/.test(p) || !/\d/.test(p)) {
    errors.TemporaryPassword = ['En az 8 karakter; büyük harf, küçük harf ve rakam içermeli.']
  }
  if (Object.keys(errors).length) throw new ApiError(400, 'Gönderilen bilgilerde hatalar var.', errors)

  const created: StaffResponse = {
    userId: crypto.randomUUID(),
    fullName: request.fullName.trim(),
    email: request.email.trim(),
    role: request.role,
    isActive: true,
    createdAt: new Date().toISOString(),
  }
  staff.push(created)
  return delay(structuredClone(created), 400)
}

export async function updateStaff(userId: string, request: UpdateStaffRequest): Promise<StaffResponse> {
  const member = staff.find((s) => s.userId === userId)
  if (!member) throw new ApiError(404, 'Personel bulunamadı.')
  if (!request.fullName.trim()) {
    throw new ApiError(400, 'Gönderilen bilgilerde hatalar var.', { FullName: ['Ad soyad zorunludur.'] })
  }
  const activeAdmins = staff.filter((s) => s.role === 'Admin' && s.isActive && s.userId !== userId)
  if (member.role === 'Admin' && (request.role !== 'Admin' || !request.isActive) && activeAdmins.length === 0) {
    throw new ApiError(409, 'Sistemde en az bir aktif yönetici kalmalı.')
  }
  member.fullName = request.fullName.trim()
  member.role = request.role
  member.isActive = request.isActive
  return delay(structuredClone(member), 350)
}
