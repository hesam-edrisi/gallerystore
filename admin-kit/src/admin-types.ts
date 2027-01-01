// Types and small helpers used by AdminPanel.
// If your backend has different fields, change Product / ProductInput here.

export interface Product {
  slug: string
  name: string
  price: number
  discount: number
  category: string
  image: string
  badge?: string | null
  short: string
  description: string
  details: string[]
  materials: string
  options?: { name: string; values: string[] } | null
  featured?: boolean
}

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

export interface Option {
  key: string
  label: string
}

/** دسته‌بندی‌های پیش‌فرض؛ با prop به نام categories عوض می‌شوند. */
export const defaultCategories: Option[] = [
  { key: 'ceramics', label: 'سرامیک و سفال' },
  { key: 'textiles', label: 'منسوجات' },
  { key: 'lighting', label: 'روشنایی' },
  { key: 'kitchen', label: 'آشپزخانه' },
  { key: 'home', label: 'دکور خانه' },
]

/** برچسب‌های پیش‌فرض روی تصویر؛ با prop به نام badges عوض می‌شوند. */
export const defaultBadges: Option[] = [
  { key: '', label: 'بدون برچسب' },
  { key: 'New', label: 'جدید' },
  { key: 'Bestseller', label: 'پرفروش' },
  { key: 'Low stock', label: 'موجودی کم' },
]

export const badgeLabel = (badge?: string | null) => defaultBadges.find((b) => b.key === badge)?.label ?? ''

/** قیمت بعد از تخفیف، گرد‌شده به تومان. */
export const finalPrice = (product: Pick<Product, 'price' | 'discount'>) =>
  product.discount > 0 ? Math.round((product.price * (100 - product.discount)) / 100) : product.price

const numberFormat = new Intl.NumberFormat('fa-IR')

export const formatNumber = (value: number) => numberFormat.format(Math.round(value))

export const money = (value: number) => `${formatNumber(value)} تومان`
