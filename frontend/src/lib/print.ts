// Hangi baskı şablonunun basılacağını <html data-print="..."> ile seçip tarayıcı yazdırma penceresini açar.
// CSS (index.css → @media print) seçili olmayan şablonu ve ekran arayüzünü gizler.
export type PrintKind = 'ticket' | 'tag'

export function printDocument(kind: PrintKind) {
  const root = document.documentElement
  root.setAttribute('data-print', kind)
  const cleanup = () => root.removeAttribute('data-print')
  window.addEventListener('afterprint', cleanup, { once: true })
  window.print()
}
