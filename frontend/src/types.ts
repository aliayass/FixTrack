// Backend DTO'larının TypeScript karşılıkları.
// ASP.NET Core JSON'u camelCase döndürür; enum'lar JsonStringEnumConverter ile string gelir.
// Guid ve DateTime değerleri JSON'da string olarak gelir.
//
// İşaretler:
//   [VAR]     backend'de bugün mevcut olan alan/DTO
//   [GELECEK] MVP için tasarlandı, backend'de henüz yok → alanlar opsiyonel tutuldu,
//             böylece bugünkü API cevapları da bu tiplere uyar.

export type ServiceStatus =
  | 'Received'
  | 'Diagnosed'
  | 'WaitingForApproval'
  | 'Repairing'
  | 'ReadyForPickup'
  | 'Delivered'
  | 'Canceled'

// FixTrack.Domain/Enums/ApprovalDecision.cs [VAR - entity'de var, DTO'da henüz yok]
export type ApprovalDecision = 'NotRequested' | 'NotRequired' | 'Pending' | 'Approved' | 'Rejected'

export type Role = 'Admin' | 'Receptionist' | 'Technician'

// --- Customers [VAR] ---

export interface CustomerResponse {
  customerId: string
  fullName: string
  phoneNumber: string
  email: string | null
  createdAt: string
}

export interface CreateCustomerRequest {
  fullName: string
  phoneNumber: string
  email: string | null
}

export type UpdateCustomerRequest = CreateCustomerRequest

// --- Service orders ---

// [GELECEK - Faz 1.4] Aktif teknisyen özeti
export interface AssignedTechnician {
  technicianId: string
  fullName: string
  assignedAt: string
}

// [GELECEK - Faz 1.4] Atama geçmişi satırı (ServiceOrderAssignment entity'si)
export interface ServiceOrderAssignmentResponse {
  technicianId: string
  technicianFullName: string
  assignedByUserId: string
  assignedAt: string
  unassignedAt: string | null
}

export interface ServiceOrderListItemResponse {
  serviceOrderId: string
  serviceNumber: string
  customerFullName: string
  deviceType: string
  brand: string
  model: string
  status: ServiceStatus
  receivedAt: string
  assignedTechnician?: AssignedTechnician | null // [GELECEK]
}

export interface ServiceStatusHistoryResponse {
  previousStatus: ServiceStatus | null
  newStatus: ServiceStatus
  changedByUserId: string
  changedAt: string
  note: string | null
}

export interface ServiceOrderResponse {
  serviceOrderId: string
  serviceNumber: string
  customerId: string
  customerFullName: string
  customerPhoneNumber: string
  deviceType: string
  brand: string
  model: string
  serialNumber: string | null
  physicalCondition: string
  customerComplaint: string
  receivedAccessories: string | null
  status: ServiceStatus
  receivedAt: string
  createdByUserId: string
  statusHistories: ServiceStatusHistoryResponse[]

  // [GELECEK] Entity'de olan ama DTO'ya henüz eklenmemiş alanlar
  diagnosis?: string | null
  estimatedCost?: number | null
  approvalDecision?: ApprovalDecision
  expectedCompletionAt?: string | null
  // [GELECEK - Faz 1.4]
  assignedTechnician?: AssignedTechnician | null
  assignments?: ServiceOrderAssignmentResponse[]
}

export interface CreateServiceOrderRequest {
  customerId: string
  deviceType: string
  brand: string
  model: string
  serialNumber: string | null
  physicalCondition: string
  customerComplaint: string
  receivedAccessories: string | null
}

// [VAR - Faz 1.3] PATCH /api/serviceorders/{id}/status
export interface ChangeServiceStatusRequest {
  newStatus: ServiceStatus
  note: string | null
}

// [GELECEK - Faz 1.4] POST /api/serviceorders/{id}/assignments
export interface AssignTechnicianRequest {
  technicianId: string
}

// [GELECEK - MVP 5] PUT /api/serviceorders/{id}/diagnosis
export interface UpdateDiagnosisRequest {
  diagnosis: string
  estimatedCost: number | null
  expectedCompletionAt: string | null
  approvalRequired: boolean
}

// [GELECEK - MVP 6] PUT /api/serviceorders/{id}/approval
export interface RecordApprovalRequest {
  decision: 'Approved' | 'Rejected'
  note: string | null
}

// --- Users / staff [GELECEK - MVP 1] ---

export interface StaffResponse {
  userId: string
  fullName: string
  email: string
  role: Role
  isActive: boolean
  createdAt: string
}

export interface CreateStaffRequest {
  fullName: string
  email: string
  role: Role
  temporaryPassword: string
}

export interface UpdateStaffRequest {
  fullName: string
  role: Role
  isActive: boolean
}
