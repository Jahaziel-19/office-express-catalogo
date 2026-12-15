import { useCallback, useEffect, useState } from 'react'

import { ProductThumb } from '../../components/ProductThumb'
import { Button } from '../../components/ui/Button'
import { ConfirmDialog } from '../../components/ui/ConfirmDialog'
import { Select } from '../../components/ui/Field'
import { Pagination } from '../../components/ui/Pagination'
import { Spinner } from '../../components/ui/Spinner'
import { Switch } from '../../components/ui/Switch'
import { Td, Th } from '../../components/ui/Table'
import { PlusIcon, SearchIcon } from '../../components/ui/icons'
import { useToast } from '../../context/useToast'
import { useDebounce } from '../../hooks/useDebounce'
import { toFormData } from '../../lib/formData'
import { formatMoney } from '../../lib/format'
import { ApiError, productsApi, categoriesApi } from '../../services/api'
import type { Category, ProductListItem } from '../../types'
import { ProductDrawer } from './ProductDrawer'

const PAGE_SIZE = 20

/** Mensaje de conflicto devuelto por la API (409) al no poder eliminar. */
function conflictMessage(err: unknown, fallback: string): string {
  if (err instanceof ApiError && typeof err.data === 'object' && err.data !== null) {
    const detail = (err.data as { detail?: unknown }).detail
    if (typeof detail === 'string') return detail
  }
  return fallback
}

export function ProductsPage() {
  const { toast } = useToast()

  const [categories, setCategories] = useState<Category[]>([])
  const [search, setSearch] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('')
  const [page, setPage] = useState(1)

  const [products, setProducts] = useState<ProductListItem[]>([])
  const [count, setCount] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [busyId, setBusyId] = useState<number | null>(null)

  const [selected, setSelected] = useState<Set<number>>(new Set())
  const [bulkBusy, setBulkBusy] = useState(false)

  const [drawerOpen, setDrawerOpen] = useState(false)
  const [editingId, setEditingId] = useState<number | null>(null)
  const [confirmTarget, setConfirmTarget] = useState<ProductListItem | null>(null)
  const [bulkConfirmOpen, setBulkConfirmOpen] = useState(false)
  const [notice, setNotice] = useState<{ title: string; message: string } | null>(null)

  const debouncedSearch = useDebounce(search)

  const loadCategories = useCallback(() => {
    categoriesApi.listAll().then(setCategories).catch(() => setCategories([]))
  }, [])

  const loadProducts = useCallback(() => {
    setLoading(true)
    productsApi
      .list({ search: debouncedSearch, category: categoryFilter || undefined, page })
      .then((data) => {
        setProducts(data.results)
        setCount(data.count)
        setError('')
      })
      .catch(() => setError('No se pudieron cargar los productos.'))
      .finally(() => setLoading(false))
  }, [debouncedSearch, categoryFilter, page])

  useEffect(() => {
    loadCategories()
  }, [loadCategories])

  useEffect(() => {
    setPage(1)
  }, [debouncedSearch, categoryFilter])

  useEffect(() => {
    setSelected(new Set())
  }, [debouncedSearch, categoryFilter, page])

  useEffect(() => {
    loadProducts()
  }, [loadProducts])

  const refresh = () => {
    loadProducts()
    loadCategories()
  }

  const togglePublished = async (product: ProductListItem) => {
    setBusyId(product.id)
    try {
      await productsApi.update(product.id, toFormData({ is_published: !product.is_published }))
      toast('Publicación actualizada')
      refresh()
    } catch (err) {
      toast(err instanceof Error ? err.message : 'No se pudo actualizar el producto.')
    } finally {
      setBusyId(null)
    }
  }

  const removeProduct = async (product: ProductListItem) => {
    setConfirmTarget(null)
    setBusyId(product.id)
    try {
      await productsApi.remove(product.id)
      toast('Producto eliminado')
      refresh()
    } catch (err) {
      setNotice({
        title: 'No se pudo eliminar',
        message: conflictMessage(err, 'No se pudo eliminar el producto.'),
      })
    } finally {
      setBusyId(null)
    }
  }

  const runBulkDelete = async () => {
    setBulkConfirmOpen(false)
    const ids = [...selected]
    if (!ids.length) return
    setBulkBusy(true)
    try {
      const result = await productsApi.bulkRemove(ids)
      if (result.blocked.length) {
        const lines = result.blocked.map((item) => `• «${item.name}»: ${item.reason}`)
        setNotice({
          title: 'Algunos productos no se eliminaron',
          message: `Estos productos tienen presentaciones y no pueden eliminarse:\n${lines.join('\n')}\n\nElimina primero sus presentaciones.`,
        })
      }
      if (result.deleted.length) {
        toast(`${result.deleted.length} producto(s) eliminado(s)`)
      }
      setSelected(new Set())
      refresh()
    } catch (err) {
      toast(err instanceof Error ? err.message : 'No se pudieron eliminar los productos.')
    } finally {
      setBulkBusy(false)
    }
  }

  const openNew = () => {
    setEditingId(null)
    setDrawerOpen(true)
  }

  const openEdit = (id: number) => {
    setEditingId(id)
    setDrawerOpen(true)
  }

  const allSelected = products.length > 0 && products.every((item) => selected.has(item.id))
  const toggleAll = () =>
    setSelected(allSelected ? new Set() : new Set(products.map((item) => item.id)))
  const toggleOne = (id: number) =>
    setSelected((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })

  const blockedTarget = confirmTarget !== null && confirmTarget.variants_count > 0

  return (
    <>
      <div className="mb-5 flex flex-wrap items-center gap-3">
        <h1 className="mr-auto text-2xl font-extrabold">Productos</h1>
        <label className="relative w-full sm:w-60">
          <SearchIcon className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted" />
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Buscar por nombre o código…"
            aria-label="Buscar productos"
            className="h-10 w-full rounded-btn border border-line bg-surface pr-3 pl-9 text-ink placeholder:text-muted/70 focus:border-primary focus:outline-none"
          />
        </label>
        <Select
          value={categoryFilter}
          onChange={(event) => setCategoryFilter(event.target.value)}
          aria-label="Filtrar por categoría"
          className="h-10 w-auto"
        >
          <option value="">Todas las categorías</option>
          {categories.map((category) => (
            <option key={category.id} value={category.id}>
              {category.name}
            </option>
          ))}
        </Select>
        <Button variant="primary" onClick={openNew}>
          <PlusIcon className="size-4" />
          Nuevo producto
        </Button>
      </div>

      {selected.size > 0 && (
        <div className="mb-3 flex flex-wrap items-center gap-3 rounded-card border border-line bg-surface px-4 py-2.5">
          <span className="text-[13px] font-semibold">{selected.size} seleccionado(s)</span>
          <button
            type="button"
            className="text-[13px] text-primary hover:underline"
            onClick={() => setSelected(new Set())}
          >
            Deseleccionar todo
          </button>
          <Button
            size="sm"
            variant="danger"
            className="ml-auto"
            disabled={bulkBusy}
            onClick={() => setBulkConfirmOpen(true)}
          >
            Eliminar seleccionados
          </Button>
        </div>
      )}

      {loading ? (
        <div className="grid min-h-[30vh] place-items-center">
          <Spinner className="size-8" />
        </div>
      ) : error ? (
        <div className="rounded-card border border-line bg-surface p-12 text-center text-muted">
          {error}
        </div>
      ) : (
        <div className="overflow-x-auto rounded-card border border-line bg-surface">
          <table className="w-full min-w-[780px] border-collapse">
            <thead>
              <tr>
                <th className="w-10 border-b border-line px-4 py-3">
                  <input
                    type="checkbox"
                    className="size-4 accent-primary"
                    aria-label="Seleccionar todos"
                    checked={allSelected}
                    disabled={products.length === 0}
                    onChange={toggleAll}
                  />
                </th>
                <Th>Producto</Th>
                <Th>Categoría</Th>
                <Th>Precio</Th>
                <Th>Publicado</Th>
                <Th className="text-right">Acciones</Th>
              </tr>
            </thead>
            <tbody>
              {products.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-muted">
                    No hay productos. Agrega el primero con «Nuevo producto».
                  </td>
                </tr>
              ) : (
                products.map((product) => (
                  <tr key={product.id}>
                    <td className="border-b border-line px-4 py-3">
                      <input
                        type="checkbox"
                        className="size-4 accent-primary"
                        aria-label={`Seleccionar ${product.name}`}
                        checked={selected.has(product.id)}
                        onChange={() => toggleOne(product.id)}
                      />
                    </td>
                    <Td>
                      <div className="flex min-w-[200px] items-center gap-3">
                        <ProductThumb
                          src={product.image_url}
                          alt={product.name}
                          className="size-11 flex-none rounded-btn"
                          iconClassName="size-6"
                        />
                        <div className="min-w-0">
                          <b className="block truncate font-semibold">{product.name}</b>
                          <small className="text-muted">
                            {product.variants_count}{' '}
                            {product.variants_count === 1 ? 'presentación' : 'presentaciones'}
                          </small>
                        </div>
                      </div>
                    </Td>
                    <Td>{product.category_name}</Td>
                    <Td>
                      <span className="num">{formatMoney(product.min_price)}</span>
                    </Td>
                    <Td>
                      {busyId === product.id ? (
                        <Spinner className="size-4" />
                      ) : (
                        <Switch
                          checked={product.is_published}
                          onChange={() => togglePublished(product)}
                          label={`Publicado: ${product.name}`}
                        />
                      )}
                    </Td>
                    <Td>
                      <div className="flex justify-end gap-1.5">
                        <Button size="sm" onClick={() => openEdit(product.id)}>
                          Editar
                        </Button>
                        <Button
                          size="sm"
                          variant="danger"
                          onClick={() => setConfirmTarget(product)}
                        >
                          Eliminar
                        </Button>
                      </div>
                    </Td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {!loading && !error && (
        <Pagination page={page} count={count} pageSize={PAGE_SIZE} onChange={setPage} />
      )}

      <ProductDrawer
        key={editingId ?? 'new'}
        open={drawerOpen}
        productId={editingId}
        categories={categories}
        onClose={() => setDrawerOpen(false)}
        onSaved={refresh}
        onCreated={(id) => {
          setEditingId(id)
          refresh()
        }}
      />

      <ConfirmDialog
        open={confirmTarget !== null}
        title={blockedTarget ? 'No se puede eliminar' : 'Eliminar producto'}
        message={
          blockedTarget
            ? `«${confirmTarget?.name ?? ''}» tiene ${confirmTarget?.variants_count ?? 0} presentación(es). Elimina primero sus presentaciones para poder borrar el producto.`
            : `¿Seguro que quieres eliminar «${confirmTarget?.name ?? ''}»? Ya no aparecerá en el panel del administrador.`
        }
        confirmLabel="Eliminar"
        danger
        dismissOnly={blockedTarget}
        onConfirm={() => confirmTarget && removeProduct(confirmTarget)}
        onCancel={() => setConfirmTarget(null)}
      />

      <ConfirmDialog
        open={bulkConfirmOpen}
        title="Eliminar productos seleccionados"
        message={`¿Seguro que quieres eliminar ${selected.size} producto(s)? Ya no aparecerán en el panel del administrador.`}
        confirmLabel="Eliminar"
        danger
        onConfirm={runBulkDelete}
        onCancel={() => setBulkConfirmOpen(false)}
      />

      <ConfirmDialog
        open={notice !== null}
        title={notice?.title ?? ''}
        message={notice?.message ?? ''}
        dismissOnly
        onConfirm={() => setNotice(null)}
        onCancel={() => setNotice(null)}
      />
    </>
  )
}
