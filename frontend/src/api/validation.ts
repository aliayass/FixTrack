// Backend DTO'larındaki DataAnnotations kurallarının (Required, MaxLength, EmailAddress) aynısı.
// Formlar bu limitleri kullanır; mock API ise hatalı istekte backend gibi 400 döner.

import type { CreateCustomerRequest, CreateServiceOrderRequest } from '../types'
import { ApiError } from './errors'

export const customerLimits = { fullName: 150, phoneNumber: 20, email: 254 } as const

export const serviceOrderLimits = {
  deviceType: 50,
  brand: 80,
  model: 100,
  serialNumber: 100,
  physicalCondition: 500,
  customerComplaint: 1000,
  receivedAccessories: 500,
} as const

const emailPattern = /^[^\s@]+@[^\s@]+$/

type Errors = Record<string, string[]>

function required(errors: Errors, key: string, value: string | null | undefined, label: string) {
  if (!value || !value.trim()) errors[key] = [`${label} zorunludur.`]
}

function maxLength(errors: Errors, key: string, value: string | null | undefined, max: number, label: string) {
  if (value && value.length > max) errors[key] = [`${label} en fazla ${max} karakter olabilir.`]
}

function throwIfAny(errors: Errors) {
  if (Object.keys(errors).length > 0) {
    throw new ApiError(400, 'Gönderilen bilgilerde hatalar var.', errors)
  }
}

export function validateCustomer(request: CreateCustomerRequest) {
  const errors: Errors = {}
  required(errors, 'FullName', request.fullName, 'Ad soyad')
  maxLength(errors, 'FullName', request.fullName, customerLimits.fullName, 'Ad soyad')
  required(errors, 'PhoneNumber', request.phoneNumber, 'Telefon')
  maxLength(errors, 'PhoneNumber', request.phoneNumber, customerLimits.phoneNumber, 'Telefon')
  if (request.email && !emailPattern.test(request.email.trim())) {
    errors.Email = ['Geçerli bir e-posta adresi girin.']
  }
  maxLength(errors, 'Email', request.email, customerLimits.email, 'E-posta')
  throwIfAny(errors)
}

export function validateServiceOrder(request: CreateServiceOrderRequest) {
  const errors: Errors = {}
  if (!request.customerId) errors.CustomerId = ['Müşteri seçmelisiniz.']
  required(errors, 'DeviceType', request.deviceType, 'Cihaz türü')
  required(errors, 'Brand', request.brand, 'Marka')
  required(errors, 'Model', request.model, 'Model')
  required(errors, 'PhysicalCondition', request.physicalCondition, 'Fiziksel durum')
  required(errors, 'CustomerComplaint', request.customerComplaint, 'Müşteri şikayeti')
  maxLength(errors, 'DeviceType', request.deviceType, serviceOrderLimits.deviceType, 'Cihaz türü')
  maxLength(errors, 'Brand', request.brand, serviceOrderLimits.brand, 'Marka')
  maxLength(errors, 'Model', request.model, serviceOrderLimits.model, 'Model')
  maxLength(errors, 'SerialNumber', request.serialNumber, serviceOrderLimits.serialNumber, 'Seri numarası')
  maxLength(errors, 'PhysicalCondition', request.physicalCondition, serviceOrderLimits.physicalCondition, 'Fiziksel durum')
  maxLength(errors, 'CustomerComplaint', request.customerComplaint, serviceOrderLimits.customerComplaint, 'Müşteri şikayeti')
  maxLength(errors, 'ReceivedAccessories', request.receivedAccessories, serviceOrderLimits.receivedAccessories, 'Alınan aksesuarlar')
  throwIfAny(errors)
}
