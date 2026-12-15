import type {
  InputHTMLAttributes,
  ReactNode,
  SelectHTMLAttributes,
  TextareaHTMLAttributes,
} from 'react'

import { cn } from '../../lib/cn'

const controlClasses =
  'w-full rounded-btn border border-line bg-bg text-ink transition placeholder:text-muted/70 focus:border-primary focus:outline-none'

interface FieldProps {
  label: string
  htmlFor?: string
  error?: string
  children: ReactNode
}

/** Etiqueta + control + mensaje de error, en columna. */
export function Field({ label, htmlFor, error, children }: FieldProps) {
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <label htmlFor={htmlFor} className="text-[13px] font-semibold">
        {label}
      </label>
      {children}
      {error && <p className="text-[13px] text-danger">{error}</p>}
    </div>
  )
}

export function Input({ className, ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return <input className={cn(controlClasses, 'h-[42px] px-3', className)} {...props} />
}

export function Textarea({ className, ...props }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={cn(controlClasses, 'min-h-[84px] px-3 py-2', className)} {...props} />
}

export function Select({ className, ...props }: SelectHTMLAttributes<HTMLSelectElement>) {
  return <select className={cn(controlClasses, 'h-[42px] px-3', className)} {...props} />
}
