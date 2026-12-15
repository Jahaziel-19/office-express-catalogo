import { Button } from './Button'

interface PaginationProps {
  page: number
  count: number
  pageSize: number
  onChange: (page: number) => void
}

/** Navegación de páginas para listados paginados de DRF. */
export function Pagination({ page, count, pageSize, onChange }: PaginationProps) {
  const totalPages = Math.max(1, Math.ceil(count / pageSize))
  if (totalPages <= 1) return null

  return (
    <div className="flex items-center justify-center gap-3 pt-6">
      <Button size="sm" disabled={page <= 1} onClick={() => onChange(page - 1)}>
        Anterior
      </Button>
      <span className="text-[13px] text-muted num">
        Página {page} de {totalPages}
      </span>
      <Button size="sm" disabled={page >= totalPages} onClick={() => onChange(page + 1)}>
        Siguiente
      </Button>
    </div>
  )
}
