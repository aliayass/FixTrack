// Servis kaydı API'si.
// ŞU AN: mock veri ile çalışır.
// ENTEGRASYONDA: her fonksiyonun içi fetch çağrısıyla değişecek, imzalar aynı kalacak.
//
//   [VAR]     listServiceOrders    → GET   /api/serviceorders?status=Received
//   [VAR]     getServiceOrder      → GET   /api/serviceorders/{id}
//   [VAR]     createServiceOrder   → POST  /api/serviceorders              (Admin, Receptionist)
//   [VAR]     changeServiceStatus  → PATCH /api/serviceorders/{id}/status  (tüm roller; geçersiz geçiş 409)
//   [GELECEK] assignTechnician     → POST  /api/serviceorders/{id}/assignments  (Faz 1.4)
//   [GELECEK] listMyServiceOrders  → GET   /api/serviceorders/mine              (Faz 1.5)
//   [GELECEK] updateDiagnosis      → PUT   /api/serviceorders/{id}/diagnosis    (MVP 5)
//   [GELECEK] recordApproval       → PUT   /api/serviceorders/{id}/approval     (MVP 6)
//   [GELECEK] listServiceOrders(customerId) → GET /api/serviceorders?customerId=... (müşteri geçmişi)

import type {
  AssignTechnicianRequest,
  ChangeServiceStatusRequest,
  CreateServiceOrderRequest,
  RecordApprovalRequest,
  ServiceOrderListItemResponse,
  ServiceOrderResponse,
  ServiceStatus,
  UpdateDiagnosisRequest,
} from '../types'
import { customers, delay, newId, newServiceNumber, serviceOrders, staff, type StoredServiceOrder } from '../mocks/data'
import { getMockCurrentUser } from '../mocks/session'
import { allowedTransitions, statusMeta } from '../lib/status'
import { ApiError } from './errors'
import { validateServiceOrder } from './validation'

function staffName(userId: string): string {
  return staff.find((s) => s.userId === userId)?.fullName ?? 'Bilinmeyen'
}

function activeAssignment(order: StoredServiceOrder) {
  return order.assignments.find((a) => a.unassignedAt === null) ?? null
}

function toResponse(order: StoredServiceOrder): ServiceOrderResponse {
  const customer = customers.find((c) => c.customerId === order.customerId)
  const active = activeAssignment(order)
  return {
    ...structuredClone(order),
    customerFullName: customer?.fullName ?? '—',
    customerPhoneNumber: customer?.phoneNumber ?? '—',
    assignedTechnician: active
      ? { technicianId: active.technicianId, fullName: staffName(active.technicianId), assignedAt: active.assignedAt }
      : null,
    assignments: order.assignments.map((a) => ({ ...a, technicianFullName: staffName(a.technicianId) })),
  }
}

function toListItem(order: StoredServiceOrder): ServiceOrderListItemResponse {
  const full = toResponse(order)
  return {
    serviceOrderId: full.serviceOrderId,
    serviceNumber: full.serviceNumber,
    customerFullName: full.customerFullName,
    deviceType: full.deviceType,
    brand: full.brand,
    model: full.model,
    status: full.status,
    receivedAt: full.receivedAt,
    assignedTechnician: full.assignedTechnician,
  }
}

function findOrder(serviceOrderId: string): StoredServiceOrder {
  const order = serviceOrders.find((o) => o.serviceOrderId === serviceOrderId)
  if (!order) throw new ApiError(404, 'Servis kaydı bulunamadı.')
  return order
}

function requireUser(): string {
  const userId = getMockCurrentUser()
  if (!userId) throw new ApiError(401, 'Oturum bulunamadı.')
  return userId
}

function sorted(list: StoredServiceOrder[]) {
  return [...list].sort((a, b) => b.receivedAt.localeCompare(a.receivedAt))
}

export async function listServiceOrders(status?: ServiceStatus, customerId?: string): Promise<ServiceOrderListItemResponse[]> {
  const items = sorted(serviceOrders)
    .filter((o) => !status || o.status === status)
    .filter((o) => !customerId || o.customerId === customerId)
    .map(toListItem)
  return delay(items)
}

export async function listMyServiceOrders(): Promise<ServiceOrderListItemResponse[]> {
  const userId = requireUser()
  const items = sorted(serviceOrders)
    .filter((o) => activeAssignment(o)?.technicianId === userId)
    .map(toListItem)
  return delay(items)
}

export async function getServiceOrder(serviceOrderId: string): Promise<ServiceOrderResponse> {
  return delay(toResponse(findOrder(serviceOrderId)))
}

export async function createServiceOrder(request: CreateServiceOrderRequest): Promise<ServiceOrderResponse> {
  validateServiceOrder(request)
  if (!customers.some((c) => c.customerId === request.customerId)) {
    throw new ApiError(404, 'Müşteri bulunamadı.')
  }
  const currentUserId = requireUser()

  const now = new Date().toISOString()
  const order: StoredServiceOrder = {
    serviceOrderId: newId(),
    serviceNumber: newServiceNumber(),
    customerId: request.customerId,
    deviceType: request.deviceType.trim(),
    brand: request.brand.trim(),
    model: request.model.trim(),
    serialNumber: request.serialNumber?.trim() || null,
    physicalCondition: request.physicalCondition.trim(),
    customerComplaint: request.customerComplaint.trim(),
    receivedAccessories: request.receivedAccessories?.trim() || null,
    status: 'Received',
    receivedAt: now,
    createdByUserId: currentUserId,
    statusHistories: [
      { previousStatus: null, newStatus: 'Received', changedByUserId: currentUserId, changedAt: now, note: 'Servis kaydı oluşturuldu.' },
    ],
    diagnosis: null,
    estimatedCost: null,
    approvalDecision: 'NotRequested',
    expectedCompletionAt: null,
    assignments: [],
  }
  serviceOrders.push(order)
  return delay(toResponse(order), 400)
}

export async function changeServiceStatus(serviceOrderId: string, request: ChangeServiceStatusRequest): Promise<ServiceOrderResponse> {
  const currentUserId = requireUser()
  const order = findOrder(serviceOrderId)
  if (request.note && request.note.length > 1000) {
    throw new ApiError(400, 'Gönderilen bilgilerde hatalar var.', { Note: ['Not en fazla 1000 karakter olabilir.'] })
  }
  // Backend: ServiceOrder.ChangeStatus → InvalidStatusTransitionException → 409 Conflict
  if (!allowedTransitions[order.status].includes(request.newStatus)) {
    throw new ApiError(
      409,
      `"${statusMeta[order.status].label}" durumundan "${statusMeta[request.newStatus].label}" durumuna geçilemez.`,
    )
  }
  order.statusHistories.push({
    previousStatus: order.status,
    newStatus: request.newStatus,
    changedByUserId: currentUserId,
    changedAt: new Date().toISOString(),
    note: request.note?.trim() || null,
  })
  order.status = request.newStatus
  return delay(toResponse(order), 350)
}

export async function assignTechnician(serviceOrderId: string, request: AssignTechnicianRequest): Promise<ServiceOrderResponse> {
  const currentUserId = requireUser()
  const order = findOrder(serviceOrderId)
  const technician = staff.find((s) => s.userId === request.technicianId && s.role === 'Technician' && s.isActive)
  if (!technician) throw new ApiError(404, 'Teknisyen bulunamadı.')
  if (order.status === 'Delivered' || order.status === 'Canceled') {
    throw new ApiError(409, 'Kapanmış servis kaydına teknisyen atanamaz.')
  }
  const now = new Date().toISOString()
  const active = activeAssignment(order)
  if (active?.technicianId === technician.userId) return delay(toResponse(order))
  // Tek aktif atama kuralı: önceki atama kapatılır, yenisi açılır.
  if (active) active.unassignedAt = now
  order.assignments.push({ technicianId: technician.userId, assignedByUserId: currentUserId, assignedAt: now, unassignedAt: null })
  return delay(toResponse(order), 350)
}

export async function updateDiagnosis(serviceOrderId: string, request: UpdateDiagnosisRequest): Promise<ServiceOrderResponse> {
  requireUser()
  const order = findOrder(serviceOrderId)
  const errors: Record<string, string[]> = {}
  if (!request.diagnosis.trim()) errors.Diagnosis = ['Arıza tespiti zorunludur.']
  if (request.diagnosis.length > 2000) errors.Diagnosis = ['Arıza tespiti en fazla 2000 karakter olabilir.']
  if (request.estimatedCost !== null && (Number.isNaN(request.estimatedCost) || request.estimatedCost < 0)) {
    errors.EstimatedCost = ['Geçerli bir tutar girin.']
  }
  if (Object.keys(errors).length) throw new ApiError(400, 'Gönderilen bilgilerde hatalar var.', errors)

  order.diagnosis = request.diagnosis.trim()
  order.estimatedCost = request.estimatedCost
  order.expectedCompletionAt = request.expectedCompletionAt
  if (order.approvalDecision !== 'Approved' && order.approvalDecision !== 'Rejected') {
    order.approvalDecision = request.approvalRequired ? 'Pending' : 'NotRequired'
  }
  return delay(toResponse(order), 350)
}

export async function recordApproval(serviceOrderId: string, request: RecordApprovalRequest): Promise<ServiceOrderResponse> {
  requireUser()
  const order = findOrder(serviceOrderId)
  if (order.approvalDecision !== 'Pending') {
    throw new ApiError(409, 'Bu kayıt için bekleyen bir müşteri onayı yok.')
  }
  order.approvalDecision = request.decision
  // Not: karar notu backend'de nerede saklanacağı henüz belli değil (MVP 6 tasarımı).
  return delay(toResponse(order), 350)
}
