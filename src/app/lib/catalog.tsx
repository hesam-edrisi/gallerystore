import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'

import { seedProducts, type Product } from '../../data/products'
import { fetchProducts } from './api'

interface CatalogState {
  products: Product[]
  loading: boolean
  /** True when the list came from the backend database, false for the offline seed. */
  live: boolean
  refresh: () => Promise<void>
  bySlug: (slug: string) => Product | undefined
  featured: Product[]
  newArrivals: Product[]
}

const CatalogContext = createContext<CatalogState | null>(null)

export function CatalogProvider({ children }: { children: ReactNode }) {
  const [products, setProducts] = useState<Product[]>(seedProducts)
  const [live, setLive] = useState(false)
  const [loading, setLoading] = useState(true)

  const refresh = useCallback(async () => {
    try {
      const list = await fetchProducts()
      setProducts(list)
      setLive(true)
    } catch {
      // Keep the seed catalogue when the API is not reachable (static preview).
      setLive(false)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void refresh()
  }, [refresh])

  const value = useMemo<CatalogState>(
    () => ({
      products,
      loading,
      live,
      refresh,
      bySlug: (slug: string) => products.find((p) => p.slug === slug),
      featured: products.filter((p) => p.featured),
      newArrivals: products.slice(0, 4),
    }),
    [products, loading, live, refresh],
  )

  return <CatalogContext.Provider value={value}>{children}</CatalogContext.Provider>
}

export function useCatalog(): CatalogState {
  const ctx = useContext(CatalogContext)
  if (!ctx) throw new Error('useCatalog outside CatalogProvider')
  return ctx
}
