import { useEffect, useRef, useState, type ChangeEvent } from 'react'

import { ProductThumb } from '../../components/ProductThumb'
import { Button } from '../../components/ui/Button'
import { Drawer } from '../../components/ui/Drawer'
import { Field, Input, Select, Textarea } from '../../components/ui/Field'
import { Spinner } from '../../components/ui/Spinner'
import { Switch } from '../../components/ui/Switch'
import { useToast } from '../../context/useToast'
import { toFormData } from '../../lib/formData'
import { productsApi } from '../../services/api'
import type { Category, Variant } from '../../types'
import { VariantsEditor } from './VariantsEditor'

interface ProductDrawerProps {
  open: boolean
  productId: number | null
  categories: Category[]
  onClose: () => void
  onSaved: () => void
  onCreated: (id: number) => void
}

/** Cajón de alta y edición de productos (con sus presentaciones). */
export function ProductDrawer({
  open,
  productId,
  categories,
  onClose,
  onSaved,
  onCreated,
}: ProductDrawerProps) {
  const { toast } = useToast()

  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [categoryId, setCategoryId] = useState('')
  const [isPublished, setIsPublished] = useState(false)

  const [imageFile, setImageFile] = useState<File | null>(null)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const originalImageUrl = useRef<string | null>(null)
  const objectUrl = useRef<string | null>(null)

  const [variants, setVariants] = useState<Variant[]>([])
  const [reloadToken, setReloadToken] = useState(0)

  const isEditing = productId !== null

  useEffect(() => {
    if (!open) return
    if (productId === null) {
      setName('')
      setDescription('')
      setCategoryId('')
      setIsPublished(false)
      setImageFile(null)
      setPreviewUrl(null)
      setVariants([])
      setError('')
      return
    }

    let active = true
    setLoading(true)
    productsApi
      .get(productId)
      .then((product) => {
        if (!active) return
        setName(product.name)
        setDescription(product.description)
        setCategoryId(String(product.category))
        setIsPublished(product.is_published)
        setPreviewUrl(product.image_url)
        originalImageUrl.current = product.image_url
        setVariants(product.variants)
        setError('')
      })
      .catch(() => {
        if (active) setError('No se pudo cargar el producto.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [open, productId, reloadToken])

  useEffect(
    () => () => {
      if (objectUrl.current) URL.revokeObjectURL(objectUrl.current)
    },
    [],
  )

  const applyFile = (file: File | null) => {
    if (objectUrl.current) {
      URL.revokeObjectURL(objectUrl.current)
      objectUrl.current = null
    }
    if (file) {
      const url = URL.createObjectURL(file)
      objectUrl.current = url
      setPreviewUrl(url)
    } else {
      setPreviewUrl(originalImageUrl.current)
    }
    setImageFile(file)
  }

  const handleFile = (event: ChangeEvent<HTMLInputElement>) => {
    applyFile(event.target.files?.[0] ?? null)
  }

  const handleSubmit = async () => {
    setError('')
    if (!name.trim()) {
      setError('Escribe el nombre del producto.')
      return
    }
    if (!categoryId) {
      setError('Selecciona una categoría.')
      return
    }
    if (!isEditing && !imageFile) {
      setError('Selecciona una imagen para el producto.')
      return
    }

    setSaving(true)
    const payload = toFormData({
      name: name.trim(),
      description: description.trim(),
      category: categoryId,
      is_published: isPublished,
      image: imageFile,
    })

    try {
      if (isEditing && productId !== null) {
        await productsApi.update(productId, payload)
        toast('Cambios guardados')
        onSaved()
        onClose()
      } else {
        const created = await productsApi.create(payload)
        toast('Producto creado')
        onSaved()
        onCreated(created.id)
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo guardar el producto.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Drawer
      open={open}
      title={isEditing ? 'Editar producto' : 'Nuevo producto'}
      onClose={onClose}
      footer={
        <>
          <Button onClick={onClose} disabled={saving}>
            Cancelar
          </Button>
          <Button variant="primary" onClick={handleSubmit} disabled={saving || loading}>
            {saving ? 'Guardando…' : 'Guardar'}
          </Button>
        </>
      }
    >
      {loading ? (
        <div className="grid place-items-center py-16">
          <Spinner className="size-7" />
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          <Field label="Nombre" htmlFor="p-name">
            <Input
              id="p-name"
              value={name}
              maxLength={120}
              placeholder="Ej. Resma papel bond 75 g"
              onChange={(event) => setName(event.target.value)}
            />
          </Field>

          <Field label="Categoría" htmlFor="p-cat">
            <Select
              id="p-cat"
              value={categoryId}
              onChange={(event) => setCategoryId(event.target.value)}
            >
              <option value="">Selecciona una categoría…</option>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </Select>
          </Field>

          <Field label="Descripción corta" htmlFor="p-desc">
            <Textarea
              id="p-desc"
              value={description}
              maxLength={240}
              placeholder="Ej. Paquete 500 hojas"
              onChange={(event) => setDescription(event.target.value)}
            />
          </Field>

          <div className="flex flex-col gap-1.5">
            <span className="text-[13px] font-semibold">Imagen</span>
            <div className="flex flex-wrap items-center gap-3">
              <ProductThumb
                src={previewUrl}
                alt="Vista previa"
                className="size-[72px] flex-none rounded-btn"
                iconClassName="size-7"
              />
              <label className="rounded-btn border border-line bg-surface px-3 py-1.5 text-[13px] font-semibold hover:border-primary">
                {imageFile ? imageFile.name : 'Subir imagen'}
                <input type="file" accept="image/*" className="hidden" onChange={handleFile} />
              </label>
              {imageFile && (
                <button
                  type="button"
                  className="text-[13px] text-danger"
                  onClick={() => applyFile(null)}
                >
                  Quitar
                </button>
              )}
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Switch checked={isPublished} onChange={setIsPublished} label="Publicado en el catálogo" />
            <span className="text-[13px] text-muted">Visible en el catálogo público</span>
          </div>

          {error && <p className="text-[13px] text-danger">{error}</p>}

          {isEditing && productId !== null && (
            <div className="mt-2 border-t border-line pt-4">
              <VariantsEditor
                productId={productId}
                variants={variants}
                onChanged={() => setReloadToken((token) => token + 1)}
              />
            </div>
          )}
        </div>
      )}
    </Drawer>
  )
}
