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
  { value: '', label: 'بدون برچسب' },
  { value: 'New', label: 'جدید' },
  { value: 'Bestseller', label: 'پرفروش' },
  { value: 'Low stock', label: 'موجودی کم' },
].map((b) => ({ key: b.value, label: b.label }))

export const badgeLabel = (badge?: string | null) =>
  badge === 'New' ? 'جدید' : badge === 'Bestseller' ? 'پرفروش' : badge === 'Low stock' ? 'موجودی کم' : ''

/** قیمت بعد از تخفیف، گرد‌شده به تومان. */
export const finalPrice = (product: Pick<Product, 'price' | 'discount'>) =>
  product.discount > 0 ? Math.round((product.price * (100 - product.discount)) / 100) : product.price

const numberFormat = new Intl.NumberFormat('fa-IR')

export const formatNumber = (value: number) => numberFormat.format(Math.round(value))

export const money = (value: number) => `${formatNumber(value)} تومان`
