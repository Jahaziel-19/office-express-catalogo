import { Link } from 'react-router-dom'

import { cn } from '../lib/cn'

interface BrandProps {
  to?: string
  className?: string
  tone?: 'default' | 'onDark'
}

/** Marca de Office Express (logotipo apilado de colores + nombre). */
export function Brand({ to = '/', className, tone = 'default' }: BrandProps) {
  return (
    <Link
      to={to}
      aria-label="Office Express, inicio"
      className={cn(
        'inline-flex items-center gap-2.5 text-lg font-extrabold tracking-tight no-underline',
        tone === 'onDark' ? 'text-white' : 'text-ink',
        className,
      )}
    >
      <svg viewBox="0 0 28 28" className="size-[26px]" aria-hidden>
        <path d="M3 17l11 5 11-5v2.5L14 25 3 19.5z" fill="#8BC53F" />
        <path d="M3 12l11 5 11-5v2.5L14 20 3 14.5z" fill="#FFC61A" />
        <path d="M3 7l11 5 11-5L14 2z" fill="#27B5E8" />
      </svg>
      Office Express
    </Link>
  )
}
