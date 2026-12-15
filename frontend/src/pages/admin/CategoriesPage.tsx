import { useCallback, useEffect, useState } from 'react'

import { Button } from '../../components/ui/Button'
import { ConfirmDialog } from '../../components/ui/ConfirmDialog'
import { Drawer } from '../../components/ui/Drawer'
import { Field, Input, Textarea } from '../../components/ui/Field'
import { Pagination } from '../../components/ui/Pagination'
import { Spinner } from '../../components/ui/Spinner'
import { Td, Th } from '../../components/ui/Table'
import { PlusIcon } from '../../components/ui/icons'
import { useToast } from '../../context/useToast'
import { ApiError, categoriesApi } from '../../services/api'
import type { Category } from '../../types'

const PAGE_SIZE = 20

/** Mensaje de conflicto devuelto por la API (409) al no poder eliminar. */
function conflictMessage(err: unknown, fallback: string): string {
  if (err instanceof ApiError && typeof err.data === 'object' && err.data !== null) {
    const detail = (err.data as { detail?: unknown }).detail
    if (typeof detail === 'string') return detail
  }
  return fallback
}

export function CategoriesPage() {
  const { toast } = useToast()
  const [categories, setCategories] = useState<Category[]>([])
  const [count, setCount] = useState(0)
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [busyId, setBusyId] = useState<number | null>(null)

  const [selected, setSelected] = useState<Set<number>>(new Set())
  const [bulkBusy, setBulkBusy] = useState(false)

  const [drawerOpen, setDrawerOpen] = useState(false)
  const [editing, setEditing] = useState<Category | null>(null)
  const [confirmTarget, setConfirmTarget] = useState<Category | null>(null)
  const [bulkConfirmOpen, setBulkConfirmOpen] = useState(false)
  const [notice, setNotice] = useState<{ title: string; message: string } | null>(null)

  const load = useCallback(() => {
    setLoading(true)
    categoriesApi
      .list({ page })
      .then((data) => {
        setCategories(data.results)
        setCount(data.count)
        setError('')
      })
      .catch(() => setError('No se pudieron cargar las categorías.'))
      .finally(() => setLoading(false))
  }, [page])

  useEffect(() => {
    load()
  }, [load])

  useEffect(() => {
    setSelected(new Set())
  }, [page])

  const removeCategory = async (category: Category) => {
    setConfirmTarget(null)
    setBusyId(category.id)
    try {
      await categoriesApi.remove(category.id)
      toast('Categoría eliminada')
      load()
    } catch (err) {
      setNotice({
        title: 'No se pudo eliminar',
        message: conflictMessage(err, 'No se pudo eliminar la categoría.'),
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
      const result = await categoriesApi.bulkRemove(ids)
      if (result.blocked.length) {
        const lines = result.blocked.map((item) => `• «${item.name}»: ${item.reason}`)
        setNotice({
          title: 'Algunas categorías no se eliminaron',
          message: `Estas categorías tienen productos asociados y no pueden eliminarse:\n${lines.join('\n')}\n\nReasigna o elimina primero sus productos.`,
        })
      }
      if (result.deleted.length) {
        toast(`${result.deleted.length} categoría(s) eliminada(s)`)
      }
      setSelected(new Set())
      load()
    } catch (err) {
      toast(err instanceof Error ? err.message : 'No se pudieron eliminar las categorías.')
    } finally {
      setBulkBusy(false)
    }
  }

  const openNew = () => {
    setEditing(null)
    setDrawerOpen(true)
  }

  const allSelected = categories.length > 0 && categories.every((item) => selected.has(item.id))
  const toggleAll = () =>
    setSelected(allSelected ? new Set() : new Set(categories.map((item) => item.id)))
  const toggleOne = (id: number) =>
    setSelected((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })

  const blockedTarget = confirmTarget !== null && confirmTarget.products_count > 0

  return (
    <>
      <div className="mb-5 flex flex-wrap items-center gap-3">
        <h1 className="mr-auto text-2xl font-extrabold">Categorías</h1>
        <Button variant="primary" onClick={openNew}>
          <PlusIcon className="size-4" />
          Nueva categoría
        </Button>
      </div>

      {selected.size > 0 && (
        <div className="mb-3 flex flex-wrap items-center gap-3 rounded-card border border-line bg-surface px-4 py-2.5">
          <span className="text-[13px] font-semibold">{selected.size} seleccionada(s)</span>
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
            Eliminar seleccionadas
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
          <table className="w-full min-w-[640px] border-collapse">
            <thead>
              <tr>
                <th className="w-10 border-b border-line px-4 py-3">
                  <input
                    type="checkbox"
                    className="size-4 accent-primary"
                    aria-label="Seleccionar todas"
                    checked={allSelected}
                    disabled={categories.length === 0}
                    onChange={toggleAll}
                  />
                </th>
                <Th>Categoría</Th>
                <Th>Productos</Th>
                <Th className="text-right">Acciones</Th>
              </tr>
            </thead>
            <tbody>
              {categories.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-4 py-10 text-center text-muted">
                    No hay categorías. Crea la primera con «Nueva categoría».
                  </td>
                </tr>
              ) : (
                categories.map((category) => (
                  <tr key={category.id}>
                    <td className="border-b border-line px-4 py-3">
                      <input
                        type="checkbox"
                        className="size-4 accent-primary"
                        aria-label={`Seleccionar ${category.name}`}
                        checked={selected.has(category.id)}
                        onChange={() => toggleOne(category.id)}
                      />
                    </td>
                    <Td>
                      <b className="block font-semibold">{category.name}</b>
                      {category.description && (
                        <small className="text-muted">{category.description}</small>
                      )}
                    </Td>
                    <Td>
                      <span className="num">{category.products_count}</span>
                    </Td>
                    <Td>
                      <div className="flex justify-end gap-1.5">
                        <Button
                          size="sm"
                          onClick={() => {
                            setEditing(category)
                            setDrawerOpen(true)
                          }}
                        >
                          Editar
                        </Button>
                        <Button
                          size="sm"
                          variant="danger"
                          disabled={busyId === category.id}
                          onClick={() => setConfirmTarget(category)}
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

      <CategoryDrawer
        key={editing?.id ?? 'new'}
        open={drawerOpen}
        category={editing}
        onClose={() => setDrawerOpen(false)}
        onSaved={() => {
          load()
          setDrawerOpen(false)
        }}
      />

      <ConfirmDialog
        open={confirmTarget !== null}
        title={blockedTarget ? 'No se puede eliminar' : 'Eliminar categoría'}
        message={
          blockedTarget
            ? `«${confirmTarget?.name ?? ''}» tiene ${confirmTarget?.products_count ?? 0} producto(s) asociado(s). Reasígnalos o elimínalos primero para poder borrar la categoría.`
            : `¿Seguro que quieres eliminar «${confirmTarget?.name ?? ''}»? Ya no aparecerá en el panel del administrador.`
        }
        confirmLabel="Eliminar"
        danger
        dismissOnly={blockedTarget}
        onConfirm={() => confirmTarget && removeCategory(confirmTarget)}
        onCancel={() => setConfirmTarget(null)}
      />

      <ConfirmDialog
        open={bulkConfirmOpen}
        title="Eliminar categorías seleccionadas"
        message={`¿Seguro que quieres eliminar ${selected.size} categoría(s)? Ya no aparecerán en el panel del administrador.`}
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

interface CategoryDrawerProps {
  open: boolean
  category: Category | null
  onClose: () => void
  onSaved: () => void
}

function CategoryDrawer({ open, category, onClose, onSaved }: CategoryDrawerProps) {
  const { toast } = useToast()
  const [name, setName] = useState(category?.name ?? '')
  const [description, setDescription] = useState(category?.description ?? '')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  const handleSubmit = async () => {
    setError('')
    if (!name.trim()) {
      setError('Escribe el nombre de la categoría.')
      return
    }
    setSaving(true)
    try {
      if (category) {
        await categoriesApi.update(category.id, {
          name: name.trim(),
          description: description.trim(),
        })
        toast('Cambios guardados')
      } else {
        await categoriesApi.create({
          name: name.trim(),
          description: description.trim(),
        })
        toast('Categoría creada')
      }
      onSaved()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo guardar la categoría.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Drawer
      open={open}
      title={category ? 'Editar categoría' : 'Nueva categoría'}
      onClose={onClose}
      footer={
        <>
          <Button onClick={onClose} disabled={saving}>
            Cancelar
          </Button>
          <Button variant="primary" onClick={handleSubmit} disabled={saving}>
            {saving ? 'Guardando…' : 'Guardar'}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <Field label="Nombre" htmlFor="c-name">
          <Input
            id="c-name"
            value={name}
            maxLength={80}
            placeholder="Ej. Papelería"
            onChange={(event) => setName(event.target.value)}
          />
        </Field>

        <Field label="Descripción" htmlFor="c-desc">
          <Textarea
            id="c-desc"
            value={description}
            placeholder="Describe brevemente la categoría"
            onChange={(event) => setDescription(event.target.value)}
          />
        </Field>

        {error && <p className="text-[13px] text-danger">{error}</p>}
      </div>
    </Drawer>
  )
}
