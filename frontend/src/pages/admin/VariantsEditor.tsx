import { useState, type ChangeEvent } from 'react'

import { ProductThumb } from '../../components/ProductThumb'
import { Button } from '../../components/ui/Button'
import { ConfirmDialog } from '../../components/ui/ConfirmDialog'
import { Field, Input } from '../../components/ui/Field'
import { Spinner } from '../../components/ui/Spinner'
import { Switch } from '../../components/ui/Switch'
import { TrashIcon } from '../../components/ui/icons'
import { toFormData } from '../../lib/formData'
import { formatMoney } from '../../lib/format'
import { variantsApi } from '../../services/api'
import type { Variant } from '../../types'

interface VariantDraft {
  code: string
  name: string
  price: string
  is_active: boolean
  image: File | null
}

const emptyDraft: VariantDraft = {
  code: '',
  name: '',
  price: '',
  is_active: true,
  image: null,
}

interface VariantsEditorProps {
  productId: number
  variants: Variant[]
  onChanged: () => void
}

/** Alta, edición y activación de presentaciones (variantes) de un producto. */
export function VariantsEditor({ productId, variants, onChanged }: VariantsEditorProps) {
  const [adding, setAdding] = useState(false)
  const [editingId, setEditingId] = useState<number | null>(null)
  const [error, setError] = useState('')
  const [busyId, setBusyId] = useState<number | null>(null)
  const [confirmDelete, setConfirmDelete] = useState<Variant | null>(null)

  const handleAdd = async (draft: VariantDraft) => {
    setError('')
    setBusyId(-1)
    try {
      await variantsApi.create(
        productId,
        toFormData({
          code: draft.code.trim(),
          name: draft.name.trim(),
          price: draft.price,
          is_active: draft.is_active,
          image: draft.image,
        }),
      )
      setAdding(false)
      onChanged()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo guardar la presentación.')
    } finally {
      setBusyId(null)
    }
  }

  const handleUpdate = async (id: number, draft: VariantDraft) => {
    setError('')
    setBusyId(id)
    try {
      await variantsApi.update(
        id,
        toFormData({
          code: draft.code.trim(),
          name: draft.name.trim(),
          price: draft.price,
          is_active: draft.is_active,
          image: draft.image,
        }),
      )
      setEditingId(null)
      onChanged()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo actualizar la presentación.')
    } finally {
      setBusyId(null)
    }
  }

  const toggleActive = async (variant: Variant) => {
    setBusyId(variant.id)
    try {
      await variantsApi.update(variant.id, toFormData({ is_active: !variant.is_active }))
      onChanged()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo cambiar el estado.')
    } finally {
      setBusyId(null)
    }
  }

  const removeVariant = async (variant: Variant) => {
    setConfirmDelete(null)
    setBusyId(variant.id)
    try {
      await variantsApi.remove(variant.id)
      onChanged()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo eliminar la presentación.')
    } finally {
      setBusyId(null)
    }
  }

  return (
    <section className="flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-bold">Presentaciones</h3>
        <Button size="sm" onClick={() => setAdding(true)} disabled={adding}>
          Agregar
        </Button>
      </div>

      {variants.length === 0 && !adding && (
        <p className="rounded-btn border border-dashed border-line px-3 py-4 text-center text-[13px] text-muted">
          Sin presentaciones. Agrega al menos una para poder publicar el producto.
        </p>
      )}

      <div className="flex flex-col gap-2">
        {variants.map((variant) =>
          editingId === variant.id ? (
            <VariantForm
              key={variant.id}
              initial={{
                code: variant.code,
                name: variant.name,
                price: variant.price,
                is_active: variant.is_active,
                image: null,
              }}
              submitLabel="Guardar"
              busy={busyId === variant.id}
              onCancel={() => setEditingId(null)}
              onSubmit={(draft) => handleUpdate(variant.id, draft)}
            />
          ) : (
            <div
              key={variant.id}
              className="flex items-center gap-3 rounded-btn border border-line px-3 py-2"
            >
              <ProductThumb
                src={variant.image_url}
                alt={variant.name}
                className="size-10 flex-none rounded-btn"
                iconClassName="size-5"
              />
              <div className="min-w-0 flex-1">
                <p className="truncate text-[13px] font-semibold">{variant.name}</p>
                <p className="text-xs text-muted num">
                  {variant.code} · {formatMoney(variant.price)}
                </p>
              </div>
              {busyId === variant.id ? (
                <Spinner className="size-4" />
              ) : (
                <Switch
                  checked={variant.is_active}
                  onChange={() => toggleActive(variant)}
                  label={`Activar ${variant.name}`}
                />
              )}
              <button
                type="button"
                className="rounded-btn border border-line px-2.5 py-1 text-[13px] font-semibold hover:border-primary"
                onClick={() => setEditingId(variant.id)}
              >
                Editar
              </button>
              <button
                type="button"
                className="rounded-btn border border-line px-2.5 py-1 text-[13px] font-semibold text-danger hover:border-danger"
                onClick={() => setConfirmDelete(variant)}
              >
                Eliminar
              </button>
            </div>
          ),
        )}
      </div>

      {adding && (
        <VariantForm
          initial={emptyDraft}
          submitLabel="Agregar"
          busy={busyId === -1}
          onCancel={() => setAdding(false)}
          onSubmit={handleAdd}
        />
      )}

      {error && <p className="text-[13px] text-danger">{error}</p>}

      <ConfirmDialog
        open={confirmDelete !== null}
        title="Eliminar presentación"
        message={`¿Seguro que quieres eliminar «${confirmDelete?.name ?? ''}»? Esta acción es definitiva.`}
        confirmLabel="Eliminar"
        danger
        onConfirm={() => confirmDelete && removeVariant(confirmDelete)}
        onCancel={() => setConfirmDelete(null)}
      />
    </section>
  )
}

interface VariantFormProps {
  initial: VariantDraft
  submitLabel: string
  busy: boolean
  onSubmit: (draft: VariantDraft) => void
  onCancel: () => void
}

function VariantForm({ initial, submitLabel, busy, onSubmit, onCancel }: VariantFormProps) {
  const [draft, setDraft] = useState<VariantDraft>(initial)
  const [error, setError] = useState('')

  const handleFile = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    setDraft((prev) => ({ ...prev, image: file ?? null }))
  }

  const handleSubmit = () => {
    if (!draft.code.trim()) {
      setError('El código es obligatorio.')
      return
    }
    if (!draft.name.trim()) {
      setError('La presentación es obligatoria.')
      return
    }
    if (!draft.price || Number(draft.price) <= 0) {
      setError('El precio debe ser mayor que cero.')
      return
    }
    setError('')
    onSubmit(draft)
  }

  return (
    <div className="flex flex-col gap-3 rounded-btn border border-primary-soft bg-primary-soft/40 p-3">
      <div className="grid grid-cols-2 gap-3">
        <Field label="Código" htmlFor="v-code">
          <Input
            id="v-code"
            value={draft.code}
            maxLength={40}
            placeholder="Ej. A5-80"
            onChange={(event) => setDraft((prev) => ({ ...prev, code: event.target.value }))}
          />
        </Field>
        <Field label="Precio (MXN)" htmlFor="v-price">
          <Input
            id="v-price"
            type="number"
            min="0"
            step="0.01"
            inputMode="decimal"
            placeholder="0.00"
            value={draft.price}
            onChange={(event) => setDraft((prev) => ({ ...prev, price: event.target.value }))}
          />
        </Field>
      </div>
      <Field label="Presentación" htmlFor="v-name">
        <Input
          id="v-name"
          value={draft.name}
          maxLength={120}
          placeholder="Ej. Cuaderno 80 hojas"
          onChange={(event) => setDraft((prev) => ({ ...prev, name: event.target.value }))}
        />
      </Field>
      <div className="flex items-center gap-3">
        <label className="rounded-btn border border-line bg-surface px-3 py-1.5 text-[13px] font-semibold hover:border-primary">
          {draft.image ? draft.image.name : 'Imagen (opcional)'}
          <input type="file" accept="image/*" className="hidden" onChange={handleFile} />
        </label>
        {draft.image && (
          <button
            type="button"
            className="text-[13px] text-danger"
            onClick={() => setDraft((prev) => ({ ...prev, image: null }))}
          >
            <TrashIcon className="inline size-4" /> Quitar
          </button>
        )}
        <div className="ml-auto flex items-center gap-2">
          <span className="text-[13px] text-muted">Activa</span>
          <Switch
            checked={draft.is_active}
            onChange={(value) => setDraft((prev) => ({ ...prev, is_active: value }))}
            label="Presentación activa"
          />
        </div>
      </div>

      {error && <p className="text-[13px] text-danger">{error}</p>}

      <div className="flex justify-end gap-2">
        <Button size="sm" onClick={onCancel} disabled={busy}>
          Cancelar
        </Button>
        <Button size="sm" variant="primary" onClick={handleSubmit} disabled={busy}>
          {busy ? 'Guardando…' : submitLabel}
        </Button>
      </div>
    </div>
  )
}
