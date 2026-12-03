// Servis kaydı API'si: gerçek backend'e bağlı.
//   listServiceOrders    → GET   /api/serviceorders?status=&customerId=
//   listMyServiceOrders  → GET   /api/serviceorders/my                   (Technician)
//   getServiceOrder      → GET   /api/serviceorders/{id}
//   createServiceOrder   → POST  /api/serviceorders                      (Admin, Receptionist)
//   changeServiceStatus  → PATCH /api/serviceorders/{id}/status          (Teknisyen: yalnızca kendi işi; geçersiz geçiş 409)
//   assignTechnician     → POST  /api/serviceorders/{id}/assignments     (Admin, Receptionist)
//   [GELECEK] updateDiagnosis, recordApproval: backend'de henüz yok; arayüzde "Yakında".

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
import { personName } from '../lib/format'
import { ApiError } from './errors'
import { apiFetch } from './http'
import { validateServiceOrder } from './validation'

// Ad soyadı tanımlanmamış eski hesaplar boş ad döner; ekranlar boş görmesin diye
// yedek ad veri gelir gelmez burada uygulanır.
function withTechnicianName<T extends ServiceOrderListItemResponse | ServiceOrderResponse>(order: T): T {
  if (!order.assignedTechnician) return order
  return { ...order, assignedTechnician: { ...order.assignedTechnician, fullName: personName(order.assignedTechnician.fullName) } }
}

function withNames(order: ServiceOrderResponse): ServiceOrderResponse {
  return {
    ...withTechnicianName(order),
    createdByFullName: personName(order.createdByFullName),
    statusHistories: order.statusHistories.map((h) => ({ ...h, changedByFullName: personName(h.changedByFullName) })),
  }
}

async function detail(path: string, init?: Parameters<typeof apiFetch>[1]): Promise<ServiceOrderResponse> {
  return withNames(await apiFetch<ServiceOrderResponse>(path, init))
}

async function list(path: string): Promise<ServiceOrderListItemResponse[]> {
  return (await apiFetch<ServiceOrderListItemResponse[]>(path)).map(withTechnicianName)
}

export function listServiceOrders(status?: ServiceStatus, customerId?: string): Promise<ServiceOrderListItemResponse[]> {
  const query = new URLSearchParams()
  if (status) query.set('status', status)
  if (customerId) query.set('customerId', customerId)
  const suffix = query.size ? `?${query}` : ''
  return list(`/api/serviceorders${suffix}`)
}

export function listMyServiceOrders(): Promise<ServiceOrderListItemResponse[]> {
  return list('/api/serviceorders/my')
}

export function getServiceOrder(serviceOrderId: string): Promise<ServiceOrderResponse> {
  return detail(`/api/serviceorders/${serviceOrderId}`)
}

export async function createServiceOrder(request: CreateServiceOrderRequest): Promise<ServiceOrderResponse> {
  validateServiceOrder(request)
  return detail('/api/serviceorders', {
    method: 'POST',
    body: {
      customerId: request.customerId,
      deviceType: request.deviceType.trim(),
      brand: request.brand.trim(),
      model: request.model.trim(),
      serialNumber: request.serialNumber?.trim() || null,
      physicalCondition: request.physicalCondition.trim(),
      customerComplaint: request.customerComplaint.trim(),
      receivedAccessories: request.receivedAccessories?.trim() || null,
    },
  })
}

export function changeServiceStatus(serviceOrderId: string, request: ChangeServiceStatusRequest): Promise<ServiceOrderResponse> {
  return detail(`/api/serviceorders/${serviceOrderId}/status`, {
    method: 'PATCH',
    body: { newStatus: request.newStatus, note: request.note?.trim() || null },
  })
}

export function assignTechnician(serviceOrderId: string, request: AssignTechnicianRequest): Promise<ServiceOrderResponse> {
  return detail(`/api/serviceorders/${serviceOrderId}/assignments`, {
    method: 'POST',
    body: request,
  })
}

// Teşhis/teklif ve müşteri onayı backend'de henüz yok. Ekranlarda düğmeler kapalı ("Yakında");
// bu fonksiyonlar yalnızca tasarımın derlenmesi için duruyor.
const notReady = (): Promise<ServiceOrderResponse> => Promise.reject(new ApiError(400, 'Bu özellik henüz hazır değil.'))

export const updateDiagnosis: (serviceOrderId: string, request: UpdateDiagnosisRequest) => Promise<ServiceOrderResponse> =
  notReady

export const recordApproval: (serviceOrderId: string, request: RecordApprovalRequest) => Promise<ServiceOrderResponse> =
  notReady
