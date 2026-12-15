import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'

import { ProductThumb } from '../../components/ProductThumb'
import { Button } from '../../components/ui/Button'
import { Spinner } from '../../components/ui/Spinner'
import { formatMoney } from '../../lib/format'
import { publicApi } from '../../services/api'
import type { PublicProductDetail } from '../../types'

export function ProductDetailPage() {
  const { id } = useParams<{ id: string }>()
  const [product, setProduct] = useState<PublicProductDetail | null>(null)
  const [loading, setLoading] = useState(true)
  const [notFound, setNotFound] = useState(false)

  useEffect(() => {
    const productId = Number(id)
    if (!productId) {
      setNotFound(true)
      setLoading(false)
      return
    }
    let active = true
    setLoading(true)
    publicApi
      .product(productId)
      .then((data) => {
        if (active) setProduct(data)
      })
      .catch(() => {
        if (active) setNotFound(true)
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [id])

  if (loading) {
    return (
      <div className="wrap grid min-h-[50vh] place-items-center">
        <Spinner className="size-8" />
      </div>
    )
  }

  if (notFound || !product) {
    return (
      <div className="wrap py-20 text-center">
        <p className="eyebrow">No disponible</p>
        <h1 className="mt-2 text-xl font-extrabold">Este producto no está disponible</h1>
        <p className="mt-2 text-sm text-muted">
          Puede que se haya despublicado o que su categoría esté inactiva.
        </p>
        <Link to="/" className="mt-6 inline-block">
          <Button variant="primary">Volver al catálogo</Button>
        </Link>
      </div>
    )
  }

  return (
    <div className="wrap py-8">
      <Link to="/" className="text-[13px] text-muted underline">
        ← Volver al catálogo
      </Link>

      <div className="mt-5 grid gap-8 md:grid-cols-2">
        <ProductThumb
          src={product.image_url}
          alt={product.name}
          className="aspect-[4/3] rounded-card border border-line"
          iconClassName="size-16"
        />

        <div className="flex flex-col gap-3">
          <span className="eyebrow">{product.category_name}</span>
          <h1 className="text-2xl font-extrabold md:text-3xl">{product.name}</h1>
          {product.description && <p className="text-muted">{product.description}</p>}

          <p className="mt-1 flex items-baseline gap-2">
            <span className="text-sm text-muted">Desde</span>
            <strong className="text-2xl font-extrabold num">{formatMoney(product.min_price)}</strong>
          </p>

          <div className="mt-3">
            <h2 className="mb-2 text-sm font-bold">
              Presentaciones ({product.variants.length})
            </h2>
            <div className="overflow-hidden rounded-card border border-line bg-surface">
              {product.variants.map((variant) => (
                <div
                  key={variant.id}
                  className="flex items-center gap-3 border-b border-line px-4 py-3 last:border-b-0"
                >
                  <ProductThumb
                    src={variant.image_url}
                    alt={variant.name}
                    className="size-11 flex-none rounded-btn"
                    iconClassName="size-6"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold">{variant.name}</p>
                    <p className="text-xs text-muted num">Código: {variant.code}</p>
                  </div>
                  <strong className="text-sm font-extrabold num">
                    {formatMoney(variant.price)}
                  </strong>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
