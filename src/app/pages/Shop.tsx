import { AnimatePresence, motion } from 'motion/react'
import { SlidersHorizontal, X } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router'

import { categoryLabel, categoryList, finalPrice } from '../../data/products'
import { ProductCard } from '../components/ProductCard'
import { Button, Container } from '../components/ui'
import { formatNumber } from '../lib/cart'
import { useCatalog } from '../lib/catalog'
import { cx } from '../lib/cx'
import { useI18n } from '../lib/i18n'

export function Shop() {
  const catalog = useCatalog()
  const products = catalog.products
  const { c, lang } = useI18n()
  const [params, setParams] = useSearchParams()
  const [mobileOpen, setMobileOpen] = useState(false)
  const category = params.get('category') ?? ''
  const price = params.get('price') ?? ''
  const sort = params.get('sort') ?? 'featured'

  function update(next: Record<string, string>) {
    const merged = new URLSearchParams(params)
    for (const [k, v] of Object.entries(next)) v ? merged.set(k, v) : merged.delete(k)
    setParams(merged, { replace: true })
  }

  const list = useMemo(() => {
    let items = products.filter((p) => !category || p.category === category)
    if (price) {
      const [min, max] = price.split('-').map((v) => (v === '' ? undefined : Number(v)))
      items = items.filter((p) => {
        const value = finalPrice(p)
        return (min === undefined || value >= min) && (max === undefined || value < max)
      })
    }
    if (sort === 'price-asc') items = [...items].sort((a, b) => finalPrice(a) - finalPrice(b))
    if (sort === 'price-desc') items = [...items].sort((a, b) => finalPrice(b) - finalPrice(a))
    if (sort === 'new') items = [...items].sort((a, b) => (b.badge === 'New' ? 1 : 0) - (a.badge === 'New' ? 1 : 0))
    if (sort === 'featured') items = [...items].sort((a, b) => (b.featured ? 1 : 0) - (a.featured ? 1 : 0))
    return items
  }, [products, category, price, sort])

  const title = category ? categoryLabel(category, lang) : c.shop.all
  const activeCount = (category ? 1 : 0) + (price ? 1 : 0)

  const filters = (
    <div className="flex flex-col gap-8">
      <FilterGroup label={c.shop.category}>
        {[{ key: '', label: c.shop.everything }, ...categoryList.map((cat) => ({ key: cat.key, label: lang === 'en' ? cat.labelEn : cat.label }))].map((cat) => (
          <FilterOption key={cat.key} active={category === cat.key} onClick={() => update({ category: cat.key })}>
            {cat.label}
            <span className="ms-auto text-[12.5px] tabular-nums text-faint">{formatNumber(cat.key ? products.filter((p) => p.category === cat.key).length : products.length, lang)}</span>
          </FilterOption>
        ))}
      </FilterGroup>
      <FilterGroup label={c.shop.price}>
        {c.shop.priceOptions.map((p) => (
          <FilterOption key={p.key} active={price === p.key} onClick={() => update({ price: p.key })}>
            {p.label}
          </FilterOption>
        ))}
      </FilterGroup>
    </div>
  )

  return (
    <Container className="pt-10 sm:pt-14 lg:pt-16">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[14px] text-muted">{c.shop.eyebrow}</p>
          <h1 className="font-display mt-2 text-[34px] sm:text-[46px] lg:text-[52px]">
            {title} <span className="text-[22px] font-normal text-faint">{formatNumber(list.length, lang)}</span>
          </h1>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="secondary" size="sm" className="lg:hidden" onClick={() => setMobileOpen(true)}>
            <SlidersHorizontal />
            {c.shop.filters}
            {activeCount > 0 && ` (${formatNumber(activeCount, lang)})`}
          </Button>
          <label className="relative">
            <span className="sr-only">{c.shop.sort}</span>
            <select value={sort} onChange={(e) => update({ sort: e.target.value })} className="h-10 appearance-none rounded-[12px] border border-line-strong bg-transparent ps-4 pe-9 text-[14px] focus:border-fg focus:outline-none">
              {c.shop.sortOptions.map((s) => (
                <option key={s.key} value={s.key}>
                  {s.label}
                </option>
              ))}
            </select>
            <svg className="pointer-events-none absolute end-3 top-1/2 size-4 -translate-y-1/2 text-muted" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="m6 9 6 6 6-6" />
            </svg>
          </label>
        </div>
      </div>

      <div className="mt-10 grid gap-10 lg:mt-12 lg:grid-cols-[220px_1fr] lg:gap-12 xl:grid-cols-[248px_1fr] xl:gap-16">
        <aside className="hidden lg:block">
          <div className="sticky top-28 rounded-card border border-line bg-surface/60 p-5">{filters}</div>
        </aside>
        <div>
          <motion.div layout className="grid grid-cols-2 gap-x-4 gap-y-10 lg:grid-cols-3 xl:gap-x-6 xl:gap-y-14">
            <AnimatePresence mode="popLayout">
              {list.map((p, i) => (
                <motion.div key={p.slug} layout initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.3 }}>
                  <ProductCard product={p} index={i} />
                </motion.div>
              ))}
            </AnimatePresence>
          </motion.div>
          {list.length === 0 && (
            <div className="py-24 text-center">
              <p className="font-display text-[28px]">{c.shop.empty}</p>
              <Button variant="secondary" className="mt-6" onClick={() => update({ category: '', price: '' })}>
                {c.shop.clear}
              </Button>
            </div>
          )}
        </div>
      </div>

      <AnimatePresence>
        {mobileOpen && (
          <motion.div className="fixed inset-0 z-50 bg-fg/30 lg:hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setMobileOpen(false)}>
            <motion.div
              initial={{ y: 40, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 40, opacity: 0 }}
              transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
              className="absolute inset-x-2 bottom-2 rounded-dialog bg-bg p-6 shadow-drawer"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between">
                <p className="font-display text-[24px]">{c.shop.filters}</p>
                <button type="button" aria-label={c.nav.close} onClick={() => setMobileOpen(false)} className="grid size-10 place-items-center rounded-control hover:bg-surface-2">
                  <X className="size-5" />
                </button>
              </div>
              <div className="mt-6">{filters}</div>
              <Button className="mt-8 w-full" onClick={() => setMobileOpen(false)}>
                {c.shop.show(formatNumber(list.length, lang))}
              </Button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </Container>
  )
}

function FilterGroup({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="text-[13px] font-medium">{label}</p>
      <ul className="mt-3 flex flex-col gap-0.5">{children}</ul>
    </div>
  )
}

function FilterOption({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <li>
      <button
        type="button"
        onClick={onClick}
        aria-pressed={active}
        className={cx('flex h-9 w-full items-center gap-2 rounded-[11px] px-2.5 text-start text-[14px] transition-colors', active ? 'bg-surface-2 text-fg' : 'text-muted hover:text-fg')}
      >
        {children}
      </button>
    </li>
  )
}
