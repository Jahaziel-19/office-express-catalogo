/** Tipos compartidos con la API de Office Express. */

export interface User {
  id: number
  username: string
  email: string
  first_name: string
  last_name: string
  name: string
  is_staff: boolean
  is_superuser: boolean
}

export interface LoginResponse {
  token: string
  user: User
}

export interface Paginated<T> {
  count: number
  next: string | null
  previous: string | null
  results: T[]
}

/* ===== Administración ===== */

export interface Category {
  id: number
  name: string
  description: string
  products_count: number
  created_at: string
  updated_at: string
}

export interface Variant {
  id: number
  product?: number
  code: string
  name: string
  price: string
  image?: string | null
  image_url: string | null
  is_active: boolean
  created_at?: string
  updated_at?: string
}

export interface ProductListItem {
  id: number
  name: string
  description: string
  image_url: string | null
  category: number
  category_name: string
  is_published: boolean
  min_price: string | null
  variants_count: number
  created_at: string
  updated_at: string
}

export interface ProductDetail extends ProductListItem {
  variants: Variant[]
}

/** Resultado de una eliminación masiva (algunos registros pueden quedar bloqueados). */
export interface BulkDeleteResult {
  deleted: number[]
  blocked: { id: number; name: string; count: number; reason: string }[]
}

/* ===== Catálogo público ===== */

export interface PublicCategory {
  id: number
  name: string
  description: string
}

export interface PublicVariant {
  id: number
  code: string
  name: string
  price: string
  image_url: string | null
}

export interface PublicProductListItem {
  id: number
  name: string
  description: string
  image_url: string | null
  category: number
  category_name: string
  min_price: string | null
}

export interface PublicProductDetail extends PublicProductListItem {
  variants: PublicVariant[]
}
