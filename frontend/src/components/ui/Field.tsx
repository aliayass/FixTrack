import type { InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from 'react'

const controlBase =
  'block w-full rounded-[5px] border bg-surface px-3 text-sm text-fg placeholder:text-subtle transition-colors focus:outline-none focus:ring-4 focus:ring-ring disabled:opacity-60'

const controlState = (invalid: boolean) =>
  invalid ? 'border-danger focus:border-danger' : 'border-border-strong focus:border-brand'

interface FieldProps {
  id: string
  label: string
  error?: string
  hint?: ReactNode
  required?: boolean
  counter?: { length: number; max: number }
  children: ReactNode
  className?: string
}

export function Field({ id, label, error, hint, required, counter, children, className = '' }: FieldProps) {
  return (
    <div className={className}>
      <div className="mb-1.5 flex items-baseline justify-between gap-2">
        <label htmlFor={id} className="text-[12px] font-semibold tracking-[0.06em] text-muted uppercase">
          {label}
          {required && <span className="ml-0.5 text-danger">*</span>}
        </label>
        {counter && (
          <span className={`text-xs tabular-nums ${counter.length > counter.max ? 'text-danger' : 'text-subtle'}`}>
            {counter.length}/{counter.max}
          </span>
        )}
      </div>
      {children}
      {error ? (
        <p id={`${id}-error`} className="mt-1.5 text-xs font-medium text-danger">
          {error}
        </p>
      ) : (
        hint && <p className="mt-1.5 text-xs text-subtle">{hint}</p>
      )}
    </div>
  )
}

interface ControlProps {
  invalid?: boolean
}

export function Input({ invalid = false, className = '', ...rest }: InputHTMLAttributes<HTMLInputElement> & ControlProps) {
  return (
    <input
      aria-invalid={invalid || undefined}
      aria-describedby={invalid && rest.id ? `${rest.id}-error` : undefined}
      className={`${controlBase} ${controlState(invalid)} h-10 ${className}`}
      {...rest}
    />
  )
}

export function Textarea({
  invalid = false,
  className = '',
  ...rest
}: TextareaHTMLAttributes<HTMLTextAreaElement> & ControlProps) {
  return (
    <textarea
      aria-invalid={invalid || undefined}
      aria-describedby={invalid && rest.id ? `${rest.id}-error` : undefined}
      className={`${controlBase} ${controlState(invalid)} min-h-24 py-2 ${className}`}
      {...rest}
    />
  )
}

export function Select({
  invalid = false,
  className = '',
  children,
  ...rest
}: SelectHTMLAttributes<HTMLSelectElement> & ControlProps) {
  return (
    <select
      aria-invalid={invalid || undefined}
      className={`${controlBase} ${controlState(invalid)} h-10 pr-8 ${className}`}
      {...rest}
    >
      {children}
    </select>
  )
}
