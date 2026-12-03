// Servis numarasından türetilen DEKORATİF barkod.
// Gerçek bir barkod standardı değildir; fiş görünümü için deterministik çizgiler üretir.
export function Barcode({ value, className = 'h-9' }: { value: string; className?: string }) {
  const bars: { x: number; w: number }[] = []
  let x = 0
  for (const char of value) {
    const code = char.charCodeAt(0)
    for (let bit = 0; bit < 5; bit++) {
      const wide = (code >> bit) & 1
      const width = wide ? 2.4 : 1
      if (bit % 2 === 0) bars.push({ x, w: width })
      x += width + 1
    }
  }
  return (
    <svg viewBox={`0 0 ${x} 30`} preserveAspectRatio="none" className={className} aria-hidden="true">
      {bars.map((bar, i) => (
        <rect key={i} x={bar.x} y={0} width={bar.w} height={30} fill="currentColor" />
      ))}
    </svg>
  )
}
