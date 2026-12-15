import { cn } from '../lib/cn'
import { BoxIcon } from './ui/icons'

interface ProductThumbProps {
  src: string | null
  alt: string
  className?: string
  iconClassName?: string
}

/** Miniatura: muestra la imagen si existe; si no, un icono sobre el mosaico. */
export function ProductThumb({ src, alt, className, iconClassName }: ProductThumbProps) {
  return (
    <div className={cn('grid place-items-center overflow-hidden bg-tile text-primary', className)}>
      {src ? (
        <img src={src} alt={alt} className="size-full object-cover" loading="lazy" />
      ) : (
        <BoxIcon className={cn('size-14', iconClassName)} />
      )}
    </div>
  )
}
