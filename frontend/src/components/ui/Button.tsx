import type { ButtonHTMLAttributes } from 'react'

import { cn } from '../../lib/cn'

type Variant = 'primary' | 'default' | 'danger' | 'inverse' | 'sun'

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant
  size?: 'md' | 'sm'
}

const variantClasses: Record<Variant, string> = {
  primary: 'bg-primary text-primary-ink border-primary hover:brightness-110',
  default: 'bg-surface text-ink border-line hover:border-primary',
  danger: 'bg-surface text-danger border-line hover:border-danger',
  inverse: 'bg-white/10 text-white border-white/40 hover:border-white hover:bg-white/20',
  sun: 'bg-accent text-[#0f1a3d] border-accent hover:brightness-105',
}

export function Button({
  variant = 'default',
  size = 'md',
  className,
  type = 'button',
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={cn(
        'inline-flex items-center justify-center gap-2 rounded-btn border font-semibold transition disabled:cursor-not-allowed disabled:opacity-50',
        size === 'sm' ? 'h-8 px-3 text-[13px]' : 'h-10 px-4 text-sm',
        variantClasses[variant],
        className,
      )}
      {...props}
    />
  )
}
