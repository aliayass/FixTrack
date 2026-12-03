import { Icon } from './Icon'

export function SearchInput({
  value,
  onChange,
  placeholder,
}: {
  value: string
  onChange: (value: string) => void
  placeholder: string
}) {
  return (
    <div className="relative w-full sm:max-w-xs">
      <Icon name="search" className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-subtle" />
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={placeholder}
        className="h-9 w-full rounded-[5px] border border-border-strong bg-surface pr-3 pl-9 text-sm placeholder:text-subtle focus:border-brand focus:ring-4 focus:ring-ring focus:outline-none"
      />
    </div>
  )
}
