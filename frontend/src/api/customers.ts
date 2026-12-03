// Müşteri API'si.
// ŞU AN: mock veri ile çalışır.
// ENTEGRASYONDA: her fonksiyonun içi fetch çağrısıyla değişecek, imzalar aynı kalacak.
//   listCustomers  → GET    /api/customers
//   getCustomer    → GET    /api/customers/{id}
//   createCustomer → POST   /api/customers          (Admin, Receptionist)
//   updateCustomer → PUT    /api/customers/{id}     (Admin, Receptionist)
//   deleteCustomer → DELETE /api/customers/{id}     (Admin)

import type { CreateCustomerRequest, CustomerResponse, UpdateCustomerRequest } from '../types'
import { customers, delay, newId, serviceOrders } from '../mocks/data'
import { ApiError } from './errors'
import { validateCustomer } from './validation'

export async function listCustomers(): Promise<CustomerResponse[]> {
  const sorted = [...customers].sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  return delay(structuredClone(sorted))
}

export async function getCustomer(customerId: string): Promise<CustomerResponse> {
  const customer = customers.find((c) => c.customerId === customerId)
  if (!customer) throw new ApiError(404, 'Müşteri bulunamadı.')
  return delay(structuredClone(customer))
}

export async function createCustomer(request: CreateCustomerRequest): Promise<CustomerResponse> {
  validateCustomer(request)
  const customer: CustomerResponse = {
    customerId: newId(),
    fullName: request.fullName.trim(),
    phoneNumber: request.phoneNumber.trim(),
    email: request.email?.trim() || null,
    createdAt: new Date().toISOString(),
  }
  customers.push(customer)
  return delay(structuredClone(customer))
}

export async function updateCustomer(customerId: string, request: UpdateCustomerRequest): Promise<CustomerResponse> {
  validateCustomer(request)
  const customer = customers.find((c) => c.customerId === customerId)
  if (!customer) throw new ApiError(404, 'Müşteri bulunamadı.')
  customer.fullName = request.fullName.trim()
  customer.phoneNumber = request.phoneNumber.trim()
  customer.email = request.email?.trim() || null
  return delay(structuredClone(customer))
}

export async function deleteCustomer(customerId: string): Promise<void> {
  const index = customers.findIndex((c) => c.customerId === customerId)
  if (index === -1) throw new ApiError(404, 'Müşteri bulunamadı.')
  // Veritabanında ServiceOrder → Customer ilişkisi DeleteBehavior.Restrict.
  // Backend bu durumda şu an 500 döner; burada anlaşılır bir hata gösteriyoruz.
  if (serviceOrders.some((o) => o.customerId === customerId)) {
    throw new ApiError(409, 'Bu müşteriye ait servis kayıtları olduğu için silinemez.')
  }
  customers.splice(index, 1)
  await delay(undefined)
}
