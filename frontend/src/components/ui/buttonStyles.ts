export type Variant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'ink'
export type Size = 'sm' | 'md'

const variants: Record<Variant, string> = {
  primary: 'bg-brand text-brand-fg hover:bg-brand-hover',
  ink: 'bg-fg text-canvas hover:opacity-90',
  secondary: 'bg-surface text-fg border border-border-strong hover:bg-surface-muted',
  ghost: 'text-muted hover:text-fg hover:bg-surface-muted',
  danger: 'bg-danger text-white hover:bg-danger-hover dark:text-canvas',
}

const sizes: Record<Size, string> = {
  sm: 'h-8 px-3 text-[13px] gap-1.5',
  md: 'h-10 px-4 text-sm gap-2',
}

export const buttonClass = (variant: Variant = 'primary', size: Size = 'md') =>
  `inline-flex items-center justify-center rounded-[5px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-45 ${variants[variant]} ${sizes[size]}`
