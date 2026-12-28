// Shared catalogue types and fallback seed data.
// The real catalogue lives in the backend database; the same seed file is used
// to fill the database on first run and as an offline fallback for the UI.

import seed from '../../backend/seed/products.json'

export type Category = 'ceramics' | 'textiles' | 'lighting' | 'kitchen' | 'home'
export type Badge = 'New' | 'Bestseller' | 'Low stock'

export const categoryList: { key: Category; label: string }[] = [
  { key: 'ceramics', label: 'سرامیک و سفال' },
  { key: 'textiles', label: 'منسوجات' },
  { key: 'lighting', label: 'روشنایی' },
  { key: 'kitchen', label: 'آشپزخانه' },
  { key: 'home', label: 'دکور خانه' },
]

export const categoryLabel = (key: string) => categoryList.find((c) => c.key === key)?.label ?? key

export const badgeLabel = (badge?: Badge | string | null) =>
  badge === 'New' ? 'جدید' : badge === 'Bestseller' ? 'پرفروش' : badge === 'Low stock' ? 'موجودی کم' : ''

export const categories: { key: Category; label: string; image: string; blurb: string }[] = [
  { key: 'ceramics', label: 'سرامیک و سفال', image: '/images/carafe.jpg', blurb: 'چرخ‌کاری و لعاب‌کاری با دست' },
  { key: 'textiles', label: 'منسوجات', image: '/images/throw.jpg', blurb: 'کتان و پنبه‌ی شسته' },
  { key: 'lighting', label: 'روشنایی', image: '/images/lamp.jpg', blurb: 'گرم، کم و آرام' },
]

export interface Product {
  slug: string
  name: string
  price: number
  discount: number
  category: Category
  image: string
  badge?: Badge | null
  short: string
  description: string
  details: string[]
  materials: string
  options?: { name: string; values: string[] } | null
  featured?: boolean
}

/** Price after discount, rounded to a whole Toman. */
export const finalPrice = (product: Pick<Product, 'price' | 'discount'>) =>
  product.discount > 0 ? Math.round((product.price * (100 - product.discount)) / 100) : product.price

export const seedProducts: Product[] = seed as unknown as Product[]

export const FREE_SHIPPING_AT = 5000000
export const SHIPPING_COST = 350000
