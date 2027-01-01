// Shared catalogue types and fallback seed data.
// The real catalogue lives in the backend database; the same seed file is used
// to fill the database on first run and as an offline fallback for the UI.

import seed from '../../backend/seed/products.json'

export type Category = 'ceramics' | 'textiles' | 'lighting' | 'kitchen' | 'home'
export type Badge = 'New' | 'Bestseller' | 'Low stock'
export type Lang = 'fa' | 'en'

export const categoryList: { key: Category; label: string; labelEn: string }[] = [
  { key: 'ceramics', label: 'سرامیک و سفال', labelEn: 'Ceramics' },
  { key: 'textiles', label: 'منسوجات', labelEn: 'Textiles' },
  { key: 'lighting', label: 'روشنایی', labelEn: 'Lighting' },
  { key: 'kitchen', label: 'آشپزخانه', labelEn: 'Kitchen' },
  { key: 'home', label: 'دکور خانه', labelEn: 'Home' },
]

export const categoryLabel = (key: string, lang: Lang = 'fa') =>
  (lang === 'en' ? categoryList.find((c) => c.key === key)?.labelEn : categoryList.find((c) => c.key === key)?.label) ?? key

export const badgeValues: Badge[] = ['New', 'Bestseller', 'Low stock']

const badgeLabels: Record<Badge, Record<Lang, string>> = {
  New: { fa: 'جدید', en: 'New' },
  Bestseller: { fa: 'پرفروش', en: 'Bestseller' },
  'Low stock': { fa: 'موجودی کم', en: 'Low stock' },
}

export const badgeLabel = (badge?: Badge | string | null, lang: Lang = 'fa') =>
  badge && badge in badgeLabels ? badgeLabels[badge as Badge][lang] : ''

export const categories: { key: Category; label: string; labelEn: string; image: string; blurb: string; blurbEn: string }[] = [
  { key: 'ceramics', label: 'سرامیک و سفال', labelEn: 'Ceramics', image: '/images/carafe.jpg', blurb: 'چرخ‌کاری و لعاب‌کاری با دست', blurbEn: 'Thrown and glazed by hand' },
  { key: 'textiles', label: 'منسوجات', labelEn: 'Textiles', image: '/images/throw.jpg', blurb: 'کتان و پنبه‌ی شسته', blurbEn: 'Washed linen and cotton' },
  { key: 'lighting', label: 'روشنایی', labelEn: 'Lighting', image: '/images/lamp.jpg', blurb: 'گرم، کم و آرام', blurbEn: 'Warm, low and quiet' },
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
