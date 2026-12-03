import type { IconName } from '../components/ui/Icon'

// Kabul formunda hızlı seçim için yaygın cihaz türleri.
// Backend'de DeviceType serbest metin (max 50); burada sadece kolaylık sağlıyoruz.
export const deviceTypes: { value: string; icon: IconName }[] = [
  { value: 'Laptop', icon: 'laptop' },
  { value: 'Telefon', icon: 'smartphone' },
  { value: 'Tablet', icon: 'tablet' },
  { value: 'Masaüstü', icon: 'desktop' },
  { value: 'Yazıcı', icon: 'printer' },
  { value: 'Akıllı saat', icon: 'watch' },
  { value: 'Oyun konsolu', icon: 'gamepad' },
]

export function deviceIcon(deviceType: string): IconName {
  const key = deviceType.toLocaleLowerCase('tr-TR')
  return deviceTypes.find((d) => d.value.toLocaleLowerCase('tr-TR') === key)?.icon ?? 'device'
}

// Teslim alma anında sık yazılan fiziksel durum notları.
export const conditionPresets = [
  'Kasa sağlam',
  'Çizikler mevcut',
  'Ekran kırık',
  'Ekranda çizik',
  'Kasada ezik',
  'Menteşe gevşek',
  'Sıvı teması izi',
  'Eksik vida',
]

// Cihazla birlikte teslim alınabilecek aksesuarlar.
export const accessoryPresets = ['Şarj adaptörü', 'Şarj kablosu', 'Kılıf', 'Kalem', 'Kutu', 'Çanta', 'Hafıza kartı', 'SIM kart']
