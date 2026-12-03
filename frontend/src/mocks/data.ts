// Sahte veri: backend'e bağlanana kadar ekranları doldurmak için.
// Entegrasyon tamamlanınca bu klasör tamamen silinebilir.

import type {
  ApprovalDecision,
  CustomerResponse,
  Role,
  ServiceOrderResponse,
  ServiceStatus,
  ServiceStatusHistoryResponse,
  StaffResponse,
} from '../types'

function daysAgo(days: number, hour = 10, minute = 0): string {
  const date = new Date()
  date.setDate(date.getDate() - days)
  date.setHours(hour, minute, 0, 0)
  // Sabah erken saatlerde "bugün 11:30" gelecekte kalmasın.
  const latest = Date.now() - 20 * 60 * 1000
  return new Date(Math.min(date.getTime(), latest)).toISOString()
}

let idCounter = 1000
export function newId(): string {
  idCounter += 1
  return `00000000-0000-4000-8000-${idCounter.toString().padStart(12, '0')}`
}

export function newServiceNumber(date = new Date()): string {
  const datePart = date.toISOString().slice(0, 10).replaceAll('-', '')
  const randomPart = Math.random().toString(16).slice(2, 8).toUpperCase().padEnd(6, '0')
  return `SRV-${datePart}-${randomPart}`
}

// --- Personel (Identity kullanıcıları) ---

const staffId = (n: number) => `6f1c2a10-0000-4000-8000-${n.toString().padStart(12, '0')}`

export const staff: StaffResponse[] = [
  { userId: staffId(1), fullName: 'Selin Kaya', email: 'admin@fixtrack.local', role: 'Admin', isActive: true, createdAt: daysAgo(120) },
  { userId: staffId(2), fullName: 'Mert Yılmaz', email: 'resepsiyon@fixtrack.local', role: 'Receptionist', isActive: true, createdAt: daysAgo(90) },
  { userId: staffId(3), fullName: 'Emre Aksoy', email: 'emre@fixtrack.local', role: 'Technician', isActive: true, createdAt: daysAgo(88) },
  { userId: staffId(4), fullName: 'Burcu Tan', email: 'burcu@fixtrack.local', role: 'Technician', isActive: true, createdAt: daysAgo(60) },
  { userId: staffId(5), fullName: 'Okan Demirci', email: 'okan@fixtrack.local', role: 'Technician', isActive: true, createdAt: daysAgo(30) },
  { userId: staffId(6), fullName: 'Derya Uslu', email: 'derya@fixtrack.local', role: 'Receptionist', isActive: false, createdAt: daysAgo(200) },
]

// Demo girişte her rol için kullanılacak hesap.
export const demoAccounts: Record<Role, StaffResponse> = {
  Admin: staff[0],
  Receptionist: staff[1],
  Technician: staff[2],
}

const [admin, receptionist, emre, burcu, okan] = staff

// --- Müşteriler ---

export const customers: CustomerResponse[] = [
  { customerId: newId(), fullName: 'Ahmet Yıldız', phoneNumber: '0532 418 22 90', email: 'ahmet.yildiz@example.com', createdAt: daysAgo(42) },
  { customerId: newId(), fullName: 'Zeynep Arslan', phoneNumber: '0541 702 13 45', email: 'zeynep.arslan@example.com', createdAt: daysAgo(35) },
  { customerId: newId(), fullName: 'Burak Şahin', phoneNumber: '0505 311 87 60', email: null, createdAt: daysAgo(28) },
  { customerId: newId(), fullName: 'Elif Çelik', phoneNumber: '0553 964 40 12', email: 'elif.celik@example.com', createdAt: daysAgo(21) },
  { customerId: newId(), fullName: 'Can Öztürk', phoneNumber: '0536 225 71 03', email: 'can.ozturk@example.com', createdAt: daysAgo(14) },
  { customerId: newId(), fullName: 'Deniz Koç', phoneNumber: '0544 580 66 19', email: null, createdAt: daysAgo(9) },
  { customerId: newId(), fullName: 'Fatma Aydın', phoneNumber: '0507 132 58 77', email: 'fatma.aydin@example.com', createdAt: daysAgo(5) },
  { customerId: newId(), fullName: 'Kerem Polat', phoneNumber: '0555 849 30 24', email: 'kerem.polat@example.com', createdAt: daysAgo(2) },
]

// --- Servis kayıtları ---

export interface StoredAssignment {
  technicianId: string
  assignedByUserId: string
  assignedAt: string
  unassignedAt: string | null
}

// Entity'ye yakın saklanır; müşteri ve teknisyen adları okuma sırasında eklenir
// (backend'deki Include + mapping'e benzer şekilde).
export interface StoredServiceOrder
  extends Omit<
    ServiceOrderResponse,
    'customerFullName' | 'customerPhoneNumber' | 'assignedTechnician' | 'assignments' | 'diagnosis' | 'estimatedCost' | 'approvalDecision' | 'expectedCompletionAt'
  > {
  diagnosis: string | null
  estimatedCost: number | null
  approvalDecision: ApprovalDecision
  expectedCompletionAt: string | null
  assignments: StoredAssignment[]
}

interface SeedOrder {
  customer: number
  deviceType: string
  brand: string
  model: string
  serialNumber: string | null
  physicalCondition: string
  customerComplaint: string
  receivedAccessories: string | null
  receivedDaysAgo: number
  technician?: StaffResponse
  diagnosis?: string
  estimatedCost?: number
  approval?: ApprovalDecision
  expectedInDays?: number
  path: { status: ServiceStatus; after: number; by: StaffResponse; note: string | null }[]
}

const seed: SeedOrder[] = [
  {
    customer: 0, deviceType: 'Laptop', brand: 'Lenovo', model: 'ThinkPad T14 Gen 3', serialNumber: 'PF3K9X2A',
    physicalCondition: 'Kasa sağlam, sol menteşe hafif gevşek.', customerComplaint: 'Cihaz açılıyor ama ekran görüntü vermiyor.',
    receivedAccessories: 'Şarj adaptörü', receivedDaysAgo: 1, technician: burcu, path: [],
  },
  {
    customer: 1, deviceType: 'Telefon', brand: 'Apple', model: 'iPhone 13', serialNumber: 'F2LGH7Q1N0',
    physicalCondition: 'Arka cam çatlak, ekran çiziksiz.', customerComplaint: 'Batarya çok hızlı bitiyor, cihaz ısınıyor.',
    receivedAccessories: null, receivedDaysAgo: 3, technician: emre,
    diagnosis: 'Batarya sağlığı %71. Batarya değişimi gerekli; anakartta sorun yok.', estimatedCost: 2450, approval: 'NotRequested', expectedInDays: 2,
    path: [{ status: 'Diagnosed', after: 1, by: emre, note: 'Batarya sağlığı %71. Batarya değişimi öneriliyor.' }],
  },
  {
    customer: 2, deviceType: 'Tablet', brand: 'Samsung', model: 'Galaxy Tab S8', serialNumber: null,
    physicalCondition: 'Ekranda kırık yok, köşede ezik.', customerComplaint: 'Şarj soketi temassızlık yapıyor.',
    receivedAccessories: 'Kılıf, Kalem', receivedDaysAgo: 4, technician: emre,
    diagnosis: 'USB-C şarj soketi aşınmış. Soket kartı değişecek.', estimatedCost: 1800, approval: 'Pending', expectedInDays: 3,
    path: [
      { status: 'Diagnosed', after: 1, by: emre, note: 'Şarj soketi değişecek.' },
      { status: 'WaitingForApproval', after: 1, by: receptionist, note: 'Müşteriye fiyat bilgisi verildi, onay bekleniyor.' },
    ],
  },
  {
    customer: 3, deviceType: 'Laptop', brand: 'Apple', model: 'MacBook Air M1', serialNumber: 'C02DQ1XYQ6L4',
    physicalCondition: 'Üst kapakta çizikler mevcut.', customerComplaint: 'Klavyenin bazı tuşları çalışmıyor (sıvı teması).',
    receivedAccessories: 'Şarj adaptörü, Kutu', receivedDaysAgo: 6, technician: burcu,
    diagnosis: 'Sıvı teması klavye modülüne zarar vermiş. Klavye + üst kasa değişimi.', estimatedCost: 6900, approval: 'Approved', expectedInDays: 4,
    path: [
      { status: 'Diagnosed', after: 1, by: burcu, note: 'Klavye modülü değişimi gerekli.' },
      { status: 'WaitingForApproval', after: 0, by: receptionist, note: null },
      { status: 'Repairing', after: 1, by: burcu, note: 'Müşteri onay verdi, parça sipariş edildi.' },
    ],
  },
  {
    customer: 4, deviceType: 'Masaüstü', brand: 'Asus', model: 'ROG Strix G15', serialNumber: 'N3PCKD00214',
    physicalCondition: 'Kasa tozlu, yan panel çizik.', customerComplaint: 'Oyun sırasında cihaz kendiliğinden kapanıyor.',
    receivedAccessories: 'Güç kablosu', receivedDaysAgo: 8, technician: okan,
    diagnosis: 'İşlemci fanı arızalı, termal macun kurumuş. Fan değişimi + bakım.', estimatedCost: 950, approval: 'NotRequired', expectedInDays: -1,
    path: [
      { status: 'Diagnosed', after: 1, by: okan, note: 'Fan arızası ve kurumuş termal macun.' },
      { status: 'Repairing', after: 1, by: okan, note: 'Onay gerekmedi, garanti kapsamında.' },
    ],
  },
  {
    customer: 5, deviceType: 'Telefon', brand: 'Xiaomi', model: 'Redmi Note 12', serialNumber: null,
    physicalCondition: 'Ekran kırık.', customerComplaint: 'Ekran düşme sonrası kırıldı, dokunmatik çalışmıyor.',
    receivedAccessories: null, receivedDaysAgo: 10, technician: emre,
    diagnosis: 'Ekran paneli ve dokunmatik birlikte değişecek.', estimatedCost: 2100, approval: 'Approved',
    path: [
      { status: 'Diagnosed', after: 1, by: emre, note: 'Ekran paneli değişecek.' },
      { status: 'WaitingForApproval', after: 0, by: receptionist, note: null },
      { status: 'Repairing', after: 1, by: emre, note: null },
      { status: 'ReadyForPickup', after: 2, by: emre, note: 'Ekran değişti, testler tamam.' },
    ],
  },
  {
    customer: 6, deviceType: 'Yazıcı', brand: 'HP', model: 'LaserJet Pro M404', serialNumber: 'VNB3K12345',
    physicalCondition: 'Dış görünüm iyi.', customerComplaint: 'Kağıt sıkıştırıyor, çıktılarda çizgi var.',
    receivedAccessories: 'Toner', receivedDaysAgo: 12, technician: okan,
    diagnosis: 'Fuser ünitesi aşınmış.', estimatedCost: 1350, approval: 'NotRequired',
    path: [
      { status: 'Diagnosed', after: 1, by: okan, note: 'Fuser ünitesi aşınmış.' },
      { status: 'Repairing', after: 1, by: okan, note: null },
      { status: 'ReadyForPickup', after: 2, by: okan, note: null },
      { status: 'Delivered', after: 1, by: receptionist, note: 'Müşteriye teslim edildi, aksesuarlar iade edildi.' },
    ],
  },
  {
    customer: 7, deviceType: 'Laptop', brand: 'Dell', model: 'XPS 13 9310', serialNumber: '7GH2KL3',
    physicalCondition: 'Kasa sağlam.', customerComplaint: 'Wi-Fi bağlantısı sürekli kopuyor.',
    receivedAccessories: null, receivedDaysAgo: 2, path: [],
  },
  {
    customer: 0, deviceType: 'Telefon', brand: 'Samsung', model: 'Galaxy S21', serialNumber: 'R58R12ABCDE',
    physicalCondition: 'Ekran koruyucu çatlak.', customerComplaint: 'Kamera odaklama yapmıyor.',
    receivedAccessories: 'Kılıf', receivedDaysAgo: 15, technician: burcu,
    diagnosis: 'Ana kamera modülü arızalı.', estimatedCost: 3200, approval: 'Rejected',
    path: [
      { status: 'Diagnosed', after: 2, by: burcu, note: 'Kamera modülü arızalı.' },
      { status: 'WaitingForApproval', after: 0, by: receptionist, note: null },
      { status: 'Canceled', after: 3, by: receptionist, note: 'Müşteri fiyatı uygun bulmadı, cihaz iade edildi.' },
    ],
  },
  {
    customer: 3, deviceType: 'Akıllı saat', brand: 'Apple', model: 'Watch Series 7', serialNumber: null,
    physicalCondition: 'Kordon yok, kasa çiziksiz.', customerComplaint: 'Şarj olmuyor.',
    receivedAccessories: 'Şarj kablosu', receivedDaysAgo: 0, path: [],
  },
  {
    customer: 1, deviceType: 'Laptop', brand: 'HP', model: 'Pavilion 15', serialNumber: '5CD1234XYZ',
    physicalCondition: 'Menteşe kırık.', customerComplaint: 'Ekran kapağı kapanmıyor, menteşe kırık.',
    receivedAccessories: 'Şarj adaptörü', receivedDaysAgo: 5, technician: okan,
    diagnosis: 'İki menteşe ve ekran çerçevesi değişecek.', estimatedCost: 1650, approval: 'NotRequested', expectedInDays: 3,
    path: [{ status: 'Diagnosed', after: 1, by: okan, note: 'İki menteşe ve ekran çerçevesi değişecek.' }],
  },
  {
    customer: 4, deviceType: 'Oyun konsolu', brand: 'Sony', model: 'PlayStation 5', serialNumber: 'E01234567890',
    physicalCondition: 'Dış görünüm iyi.', customerComplaint: 'HDMI çıkışında görüntü yok.',
    receivedAccessories: 'Güç kablosu', receivedDaysAgo: 20, technician: emre,
    diagnosis: 'HDMI portu kırık.', estimatedCost: 1900, approval: 'Approved',
    path: [
      { status: 'Diagnosed', after: 2, by: emre, note: 'HDMI portu değişimi.' },
      { status: 'WaitingForApproval', after: 0, by: receptionist, note: null },
      { status: 'Repairing', after: 1, by: emre, note: null },
      { status: 'ReadyForPickup', after: 3, by: emre, note: null },
      { status: 'Delivered', after: 2, by: receptionist, note: null },
    ],
  },
]

function buildHistory(order: SeedOrder, receivedAt: string): { status: ServiceStatus; histories: ServiceStatusHistoryResponse[] } {
  // Backend'deki gibi: ilk kayıt PreviousStatus=null, NewStatus=Received.
  const histories: ServiceStatusHistoryResponse[] = [
    { previousStatus: null, newStatus: 'Received', changedByUserId: receptionist.userId, changedAt: receivedAt, note: 'Servis kaydı oluşturuldu.' },
  ]
  let status: ServiceStatus = 'Received'
  let dayOffset = order.receivedDaysAgo
  let hour = 11
  for (const step of order.path) {
    dayOffset = Math.max(0, dayOffset - step.after)
    hour = step.after === 0 ? hour + 1 : 11
    histories.push({
      previousStatus: status,
      newStatus: step.status,
      changedByUserId: step.by.userId,
      changedAt: daysAgo(dayOffset, hour, 30),
      note: step.note,
    })
    status = step.status
  }
  return { status, histories }
}

function inDays(days: number): string {
  const date = new Date()
  date.setDate(date.getDate() + days)
  date.setHours(17, 0, 0, 0)
  return date.toISOString()
}

export const serviceOrders: StoredServiceOrder[] = seed.map((order) => {
  const receivedAt = daysAgo(order.receivedDaysAgo, 9, 15)
  const { status, histories } = buildHistory(order, receivedAt)
  return {
    serviceOrderId: newId(),
    serviceNumber: newServiceNumber(new Date(receivedAt)),
    customerId: customers[order.customer].customerId,
    deviceType: order.deviceType,
    brand: order.brand,
    model: order.model,
    serialNumber: order.serialNumber,
    physicalCondition: order.physicalCondition,
    customerComplaint: order.customerComplaint,
    receivedAccessories: order.receivedAccessories,
    status,
    receivedAt,
    createdByUserId: order.customer % 2 === 0 ? receptionist.userId : admin.userId,
    statusHistories: histories,
    diagnosis: order.diagnosis ?? null,
    estimatedCost: order.estimatedCost ?? null,
    approvalDecision: order.approval ?? 'NotRequested',
    expectedCompletionAt: order.expectedInDays !== undefined ? inDays(order.expectedInDays) : null,
    assignments: order.technician
      ? [{ technicianId: order.technician.userId, assignedByUserId: admin.userId, assignedAt: daysAgo(order.receivedDaysAgo, 10, 0), unassignedAt: null }]
      : [],
  }
})

// Bir atama değişikliği geçmişi örneği: Asus'u önce Emre almış, sonra Okan'a geçmiş.
serviceOrders[4].assignments.unshift({
  technicianId: emre.userId,
  assignedByUserId: admin.userId,
  assignedAt: daysAgo(8, 9, 40),
  unassignedAt: daysAgo(8, 10, 0),
})

// Gerçek API'de gecikme olur; yükleniyor durumlarını görebilmek için taklit ediyoruz.
export function delay<T>(value: T, ms = 250): Promise<T> {
  return new Promise((resolve) => setTimeout(() => resolve(value), ms))
}
