// Small API client for AdminPanel. Every request goes to `${apiBase}${path}`,
// and the admin token is read from localStorage under `tokenKey`.

import type { Product, ProductInput } from './admin-types'

export class ApiError extends Error {
  constructor(
    message: string,
    public status = 0,
  ) {
    super(message)
  }
}

export interface AdminApiOptions {
  /** Root URL of the API, for example '/api' or 'https://example.com/api'. */
  apiBase?: string
  /** localStorage key that keeps the admin token. */
  tokenKey?: string
}

export function createAdminApi({ apiBase = '/api', tokenKey = 'gallery-admin-token' }: AdminApiOptions = {}) {
  const base = apiBase.replace(/\/+$/, '')

  const getToken = () => {
    try {
      return localStorage.getItem(tokenKey) ?? ''
    } catch {
      return ''
    }
  }

  const setToken = (token: string) => {
    try {
      if (token) localStorage.setItem(tokenKey, token)
      else localStorage.removeItem(tokenKey)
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
      response = await fetch(`${base}${path}`, {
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

  return {
    getToken,
    setToken,
    login: (password: string) => request<{ token: string }>('POST', '/login', { password }).then((r) => r.token),
    checkSession: () => request<{ ok: true }>('GET', '/me', undefined, true),
    fetchProducts: () => request<{ products: Product[] }>('GET', '/products').then((r) => r.products),
    createProduct: (input: ProductInput) => request<{ product: Product }>('POST', '/products', input, true).then((r) => r.product),
    updateProduct: (slug: string, input: ProductInput) =>
      request<{ product: Product }>('PUT', `/products/${encodeURIComponent(slug)}`, input, true).then((r) => r.product),
    deleteProduct: (slug: string) => request<{ ok: true }>('DELETE', `/products/${encodeURIComponent(slug)}`, undefined, true),
    uploadImage: async (file: File) => {
      const form = new FormData()
      form.append('file', file)
      const result = await request<{ url: string }>('POST', '/upload', form, true)
      return result.url
    },
  }
}

export type AdminApi = ReturnType<typeof createAdminApi>
