// Müşteri API'si: gerçek backend'e bağlı.
//   listCustomers  → GET    /api/customers
//   getCustomer    → GET    /api/customers/{id}
//   createCustomer → POST   /api/customers          (Admin, Receptionist)
//   updateCustomer → PUT    /api/customers/{id}     (Admin, Receptionist)
//   deleteCustomer → DELETE /api/customers/{id}     (Admin; servis kaydı varsa 409)

import type { CreateCustomerRequest, CustomerResponse, UpdateCustomerRequest } from '../types'
import { apiFetch } from './http'
import { validateCustomer } from './validation'

// Formdaki fazladan boşluklar gönderilmeden temizlenir; boş e-posta null olur.
function toRequestBody(request: CreateCustomerRequest): CreateCustomerRequest {
  return {
    fullName: request.fullName.trim(),
    phoneNumber: request.phoneNumber.trim(),
    email: request.email?.trim() || null,
  }
}

export function listCustomers(): Promise<CustomerResponse[]> {
  return apiFetch<CustomerResponse[]>('/api/customers')
}

export function getCustomer(customerId: string): Promise<CustomerResponse> {
  return apiFetch<CustomerResponse>(`/api/customers/${customerId}`)
}

export async function createCustomer(request: CreateCustomerRequest): Promise<CustomerResponse> {
  // Aynı kurallar backend'de de var; burada kontrol etmek kullanıcıya anında geri bildirim verir.
  validateCustomer(request)
  return apiFetch<CustomerResponse>('/api/customers', { method: 'POST', body: toRequestBody(request) })
}

export async function updateCustomer(customerId: string, request: UpdateCustomerRequest): Promise<CustomerResponse> {
  validateCustomer(request)
  return apiFetch<CustomerResponse>(`/api/customers/${customerId}`, {
    method: 'PUT',
    body: toRequestBody(request),
  })
}

export function deleteCustomer(customerId: string): Promise<void> {
  return apiFetch<void>(`/api/customers/${customerId}`, { method: 'DELETE' })
}
