/** Cliente HTTP de la API de Office Express (Token de DRF). */

import type {
  BulkDeleteResult,
  Category,
  LoginResponse,
  Paginated,
  ProductDetail,
  ProductListItem,
  PublicCategory,
  PublicProductDetail,
  PublicProductListItem,
  User,
  Variant,
} from '../types'

const API_URL: string =
  (import.meta.env.VITE_API_URL as string | undefined) ?? 'http://localhost:8000/api'

const TOKEN_KEY = 'oe_token'

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY)
}

export function setToken(token: string): void {
  localStorage.setItem(TOKEN_KEY, token)
}

export function clearToken(): void {
  localStorage.removeItem(TOKEN_KEY)
}

/** Error de API con el estado HTTP y los datos de respuesta de DRF. */
export class ApiError extends Error {
  status: number
  data: unknown

  constructor(status: number, message: string, data: unknown) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.data = data
  }
}

export type QueryParams = Record<string, string | number | boolean | undefined | null>

function buildUrl(path: string, query?: QueryParams): string {
  const url = new URL(`${API_URL}${path}`)
  if (query) {
    for (const [key, value] of Object.entries(query)) {
      if (value === undefined || value === null || value === '') continue
      url.searchParams.set(key, String(value))
    }
  }
  return url.toString()
}

function extractMessage(data: unknown, status: number): string {
  if (typeof data === 'string' && data) return data
  if (data && typeof data === 'object') {
    const record = data as Record<string, unknown>
    if (typeof record.detail === 'string') return record.detail
    for (const value of Object.values(record)) {
      if (typeof value === 'string') return value
      if (Array.isArray(value) && typeof value[0] === 'string') return value[0]
    }
  }
  return `Error ${status}. Inténtalo de nuevo.`
}

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE'
  body?: unknown
  auth?: boolean
  query?: QueryParams
}

async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = 'GET', body, auth = true, query } = options

  const headers: Record<string, string> = { Accept: 'application/json' }
  const token = getToken()
  if (auth && token) headers.Authorization = `Token ${token}`

  let payload: BodyInit | undefined
  if (body instanceof FormData) {
    payload = body
  } else if (body !== undefined) {
    headers['Content-Type'] = 'application/json'
    payload = JSON.stringify(body)
  }

  let response: Response
  try {
    response = await fetch(buildUrl(path, query), { method, headers, body: payload })
  } catch {
    throw new ApiError(0, 'No se pudo conectar con el servidor.', null)
  }

  if (response.status === 204) return undefined as T

  const text = await response.text()
  let data: unknown = null
  if (text) {
    try {
      data = JSON.parse(text)
    } catch {
      data = text
    }
  }

  if (!response.ok) {
    throw new ApiError(response.status, extractMessage(data, response.status), data)
  }

  return data as T
}

/* ===== Autenticación ===== */

export const authApi = {
  login: (email: string, password: string) =>
    request<LoginResponse>('/auth/login/', {
      method: 'POST',
      auth: false,
      body: { email, password },
    }),
  logout: () => request<void>('/auth/logout/', { method: 'POST' }),
  me: () => request<User>('/auth/me/'),
}

/* ===== Administración: categorías ===== */

export const categoriesApi = {
  list: (query?: QueryParams) => request<Paginated<Category>>('/categories/', { query }),
  /** Lista completa sin paginar, para selectores del panel. */
  listAll: () => request<Category[]>('/categories/', { query: { all: true } }),
  get: (id: number) => request<Category>(`/categories/${id}/`),
  create: (body: Partial<Category>) =>
    request<Category>('/categories/', { method: 'POST', body }),
  update: (id: number, body: Partial<Category>) =>
    request<Category>(`/categories/${id}/`, { method: 'PATCH', body }),
  remove: (id: number) => request<void>(`/categories/${id}/`, { method: 'DELETE' }),
  bulkRemove: (ids: number[]) =>
    request<BulkDeleteResult>('/categories/bulk-delete/', { method: 'POST', body: { ids } }),
}

/* ===== Administración: productos ===== */

export const productsApi = {
  list: (query?: QueryParams) => request<Paginated<ProductListItem>>('/products/', { query }),
  get: (id: number) => request<ProductDetail>(`/products/${id}/`),
  create: (body: FormData) => request<ProductDetail>('/products/', { method: 'POST', body }),
  update: (id: number, body: FormData) =>
    request<ProductDetail>(`/products/${id}/`, { method: 'PATCH', body }),
  remove: (id: number) => request<void>(`/products/${id}/`, { method: 'DELETE' }),
  bulkRemove: (ids: number[]) =>
    request<BulkDeleteResult>('/products/bulk-delete/', { method: 'POST', body: { ids } }),
}

/* ===== Administración: variantes ===== */

export const variantsApi = {
  listByProduct: (productId: number) =>
    request<Variant[]>(`/products/${productId}/variants/`),
  create: (productId: number, body: FormData) =>
    request<Variant>(`/products/${productId}/variants/`, { method: 'POST', body }),
  update: (id: number, body: FormData) =>
    request<Variant>(`/variants/${id}/`, { method: 'PATCH', body }),
  remove: (id: number) => request<void>(`/variants/${id}/`, { method: 'DELETE' }),
}

/* ===== Catálogo público ===== */

export const publicApi = {
  categories: () => request<PublicCategory[]>('/public/categories/', { auth: false }),
  products: (query?: QueryParams) =>
    request<Paginated<PublicProductListItem>>('/public/products/', { auth: false, query }),
  product: (id: number) =>
    request<PublicProductDetail>(`/public/products/${id}/`, { auth: false }),
}
