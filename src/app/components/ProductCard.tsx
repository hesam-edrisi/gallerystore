import { motion } from 'motion/react'
import { useState } from 'react'
import { Link } from 'react-router'

import { badgeLabel, finalPrice, type Product } from '../../data/products'
import { formatNumber, money, useCart } from '../lib/cart'
import { cx } from '../lib/cx'
import { useI18n } from '../lib/i18n'

export function DiscountBadge({ discount, className }: { discount: number; className?: string }) {
  const { lang } = useI18n()
  if (!discount || discount <= 0) return null
  return (
    <span className={cx('round inline-flex items-center rounded-full bg-accent px-2.5 py-1 text-[12px] font-semibold leading-none text-on-accent shadow-soft', className)}>
      {lang === 'en' ? `${formatNumber(discount, lang)}% off` : `${formatNumber(discount, lang)}٪ تخفیف`}
    </span>
  )
}

export function Price({ product, className, size = 'md' }: { product: Pick<Product, 'price' | 'discount'>; className?: string; size?: 'md' | 'lg' }) {
  const { lang } = useI18n()
  const hasDiscount = product.discount > 0
  return (
    <div className={cx('flex flex-col gap-0.5 tabular-nums', className)}>
      <span className={cx(size === 'lg' ? 'text-[26px] font-semibold' : 'text-[15px]', hasDiscount && 'text-accent')}>{money(finalPrice(product), lang)}</span>
      {hasDiscount && <span className={cx('text-faint line-through', size === 'lg' ? 'text-[16px]' : 'text-[12.5px]')}>{money(product.price, lang)}</span>}
    </div>
  )
}

export function ProductCard({ product, index = 0, priority }: { product: Product; index?: number; priority?: boolean }) {
  const cart = useCart()
  const { c, lang } = useI18n()
  const [added, setAdded] = useState(false)

  function quickAdd(e: React.MouseEvent) {
    e.preventDefault()
    cart.add(product, product.options?.values[0])
    setAdded(true)
    window.setTimeout(() => setAdded(false), 1400)
  }

  return (
    <motion.article
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '0px 0px -6% 0px' }}
      transition={{ duration: 0.7, delay: (index % 4) * 0.07, ease: [0.22, 1, 0.36, 1] }}
      className="group"
    >
      <Link to={`/product/${product.slug}`} className="block">
        <div className="image-frame relative aspect-[3/4] rounded-image">
          <img
            src={product.image}
            alt={product.name}
            loading={priority ? 'eager' : 'lazy'}
            className="size-full object-cover transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.04]"
          />
          <div className="absolute inset-x-3 top-3 flex items-start justify-between gap-2">
            {product.badge ? (
              <span
                className={cx(
                  'rounded-[10px] px-2.5 py-1 text-[12px] font-medium backdrop-blur',
                  product.badge === 'Low stock' ? 'bg-accent-soft/95 text-accent' : 'bg-surface/90 text-fg',
                )}
              >
                {badgeLabel(product.badge, lang)}
              </span>
            ) : (
              <span />
            )}
            <DiscountBadge discount={product.discount} />
          </div>
          <button
            type="button"
            onClick={quickAdd}
            className={cx(
              'absolute inset-x-3 bottom-3 h-11 translate-y-2 rounded-[12px] bg-fg text-[14px] font-medium text-bg opacity-0 transition-[opacity,transform,background-color] duration-300 hover:bg-fg/90 group-hover:translate-y-0 group-hover:opacity-100 focus-visible:translate-y-0 focus-visible:opacity-100',
              added && 'bg-accent hover:bg-accent',
            )}
          >
            {added ? c.card.added : c.card.add}
          </button>
        </div>
        <div className="mt-3.5 flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="truncate text-[15px] font-medium">{product.name}</h3>
            <p className="mt-0.5 truncate text-[13px] text-muted">{product.short}</p>
          </div>
          <Price product={product} className="shrink-0 items-end" />
        </div>
      </Link>
    </motion.article>
  )
}
