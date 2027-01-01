import type { Product } from '../../data/products'

const TOKEN_KEY = 'gallery-admin-token'

export class ApiError extends Error {
  constructor(message: string, public status = 0) {
    super(message)
  }
}

export const getToken = () => {
  try {
    return localStorage.getItem(TOKEN_KEY) ?? ''
  } catch {
    return ''
  }
}
export const setToken = (token: string) => {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token)
    else localStorage.removeItem(TOKEN_KEY)
  } catch {
    // storage may be blocked; the token just stays in memory for this page
  }
}

async function request<T>(method: string, path: string, body?: unknown, auth = false): Promise<T> {
  const headers: Record<string, string> = {}
  if (body !== undefined && !(body instanceof FormData)) headers['content-type'] = 'application/json'
  if (auth) headers.authorization = `Bearer ${getToken()}`
  let response: Response
  try {
    response = await fetch(`/api${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : body instanceof FormData ? body : JSON.stringify(body),
    })
  } catch {
    throw new ApiError('اتصال به سرور برقرار نشد. اتصال اینترنت و اجرای بک‌اند را بررسی کنید.')
  }
  const data = (await response.json().catch(() => null)) as (T & { error?: string }) | null
  if (!response.ok) throw new ApiError(data?.error ?? 'خطایی رخ داد. دوباره تلاش کنید.', response.status)
  return data as T
}

export const fetchProducts = () => request<{ products: Product[] }>('GET', '/products').then((r) => r.products)

export const login = (password: string) => request<{ token: string }>('POST', '/login', { password }).then((r) => r.token)

export const checkSession = () => request<{ ok: true }>('GET', '/me', undefined, true)

export interface ProductInput {
  slug?: string
  name: string
  category: string
  price: number
  discount: number
  image: string
  badge: string
  short: string
  description: string
  details: string
  materials: string
  options: { name: string; values: string[] } | null
  featured: boolean
}

export const createProduct = (input: ProductInput) => request<{ product: Product }>('POST', '/products', input, true).then((r) => r.product)

export const updateProduct = (slug: string, input: ProductInput) =>
  request<{ product: Product }>('PUT', `/products/${encodeURIComponent(slug)}`, input, true).then((r) => r.product)

export const deleteProduct = (slug: string) => request<{ ok: true }>('DELETE', `/products/${encodeURIComponent(slug)}`, undefined, true)

export async function uploadImage(file: File): Promise<string> {
  const form = new FormData()
  form.append('file', file)
  const result = await request<{ url: string }>('POST', '/upload', form, true)
  return result.url
}
