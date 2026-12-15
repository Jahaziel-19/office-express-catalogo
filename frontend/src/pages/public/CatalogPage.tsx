import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'

import { HeroCarousel } from '../../components/HeroCarousel'
import { ProductThumb } from '../../components/ProductThumb'
import { Button } from '../../components/ui/Button'
import { Pagination } from '../../components/ui/Pagination'
import { SearchIcon } from '../../components/ui/icons'
import { Spinner } from '../../components/ui/Spinner'
import { useDebounce } from '../../hooks/useDebounce'
import { cn } from '../../lib/cn'
import { formatMoney } from '../../lib/format'
import { publicApi } from '../../services/api'
import type { PublicCategory, PublicProductListItem } from '../../types'

const PAGE_SIZE = 20

export function CatalogPage() {
  const [categories, setCategories] = useState<PublicCategory[]>([])
  const [categoryId, setCategoryId] = useState<number | null>(null)
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)

  const [products, setProducts] = useState<PublicProductListItem[]>([])
  const [count, setCount] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const debouncedSearch = useDebounce(search)

  useEffect(() => {
    publicApi.categories().then(setCategories).catch(() => setCategories([]))
  }, [])

  useEffect(() => {
    setPage(1)
  }, [debouncedSearch, categoryId])

  useEffect(() => {
    let active = true
    setLoading(true)
    publicApi
      .products({ search: debouncedSearch, category: categoryId ?? undefined, page })
      .then((data) => {
        if (!active) return
        setProducts(data.results)
        setCount(data.count)
        setError('')
      })
      .catch(() => {
        if (active) setError('No se pudo cargar el catálogo. Revisa que el servidor esté activo.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [debouncedSearch, categoryId, page])

  const selectCategoryByName = useCallback(
    (name: string) => {
      const match = categories.find((category) => category.name === name)
      setCategoryId(match ? match.id : null)
      document.getElementById('productos')?.scrollIntoView({ behavior: 'smooth' })
    },
    [categories],
  )

  return (
    <div className="wrap pt-7 pb-14">
      <HeroCarousel onSelectCategory={selectCategoryByName} />

      <section id="productos" className="pt-12">
        <label className="relative block max-w-md">
          <SearchIcon className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted" />
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Buscar por nombre o código…"
            aria-label="Buscar productos"
            autoComplete="off"
            className="h-10 w-full rounded-pill border border-line bg-surface pr-4 pl-9 text-ink placeholder:text-muted/70 focus:border-primary focus:outline-none"
          />
        </label>

        <div className="mt-5 flex flex-wrap items-center gap-2">
          <Chip active={categoryId === null} onClick={() => setCategoryId(null)}>
            Todos
          </Chip>
          {categories.map((category) => (
            <Chip
              key={category.id}
              active={categoryId === category.id}
              onClick={() => setCategoryId(category.id)}
            >
              {category.name}
            </Chip>
          ))}
          <span className="w-full text-[13px] text-muted num md:ml-auto md:w-auto">
            {count} {count === 1 ? 'producto' : 'productos'}
          </span>
        </div>

        <div className="mt-6">
          {loading ? (
            <div className="grid min-h-[30vh] place-items-center">
              <Spinner className="size-8" />
            </div>
          ) : error ? (
            <div className="rounded-card border border-line bg-surface p-12 text-center text-muted">
              {error}
            </div>
          ) : products.length === 0 ? (
            <div className="rounded-card border border-line bg-surface p-12 text-center text-muted">
              <p>No hay productos con ese filtro.</p>
              <Button
                size="sm"
                className="mt-3"
                onClick={() => {
                  setSearch('')
                  setCategoryId(null)
                }}
              >
                Ver todos
              </Button>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3 md:grid-cols-[repeat(auto-fill,minmax(210px,1fr))] md:gap-5">
              {products.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}
        </div>

        {!loading && !error && (
          <Pagination page={page} count={count} pageSize={PAGE_SIZE} onChange={setPage} />
        )}
      </section>
    </div>
  )
}

function Chip({
  active,
  onClick,
  children,
}: {
  active: boolean
  onClick: () => void
  children: string
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        'h-[34px] rounded-full border px-3.5 text-[13px] font-semibold transition',
        active
          ? 'border-primary bg-primary text-primary-ink'
          : 'border-line bg-surface hover:border-primary',
      )}
    >
      {children}
    </button>
  )
}

function ProductCard({ product }: { product: PublicProductListItem }) {
  return (
    <article className="flex min-w-0 flex-col overflow-hidden rounded-card border border-line bg-surface">
      <Link to={`/producto/${product.id}`} className="block">
        <ProductThumb
          src={product.image_url}
          alt={product.name}
          className="aspect-[4/3]"
          iconClassName="size-12"
        />
      </Link>
      <div className="flex flex-1 flex-col gap-0.5 p-3 md:p-4">
        <span className="eyebrow">{product.category_name}</span>
        <h3 className="text-sm font-bold md:text-base">
          <Link to={`/producto/${product.id}`} className="text-ink no-underline hover:text-primary">
            {product.name}
          </Link>
        </h3>
        {product.description && (
          <span className="text-[13px] text-muted">{product.description}</span>
        )}
        <div className="mt-auto flex items-baseline justify-between gap-2 pt-3.5">
          <strong className="text-[17px] font-extrabold num md:text-xl">
            {formatMoney(product.min_price)}
          </strong>
          <span className="text-right text-xs text-muted">Desde</span>
        </div>
      </div>
    </article>
  )
}
