import { Check, ChevronDown, Loader2, LogOut, Moon, Pencil, Plus, Search, Sun, Trash2, Upload, X } from 'lucide-react'
import { useCallback, useEffect, useMemo, useState, type ComponentPropsWithoutRef, type FormEvent, type ReactNode } from 'react'

import { ApiError, createAdminApi, type AdminApi } from './admin-api'
import {
  badgeLabel,
  defaultBadges,
  defaultCategories,
  finalPrice,
  formatNumber,
  money,
  type Option,
  type Product,
  type ProductInput,
} from './admin-types'

const cx = (...parts: Array<string | false | null | undefined>) => parts.filter(Boolean).join(' ')

const THEME_KEY = 'gallery-admin-theme'

const normalizeText = (value: string) => value.toLowerCase().replace(/ي/g, 'ی').replace(/ك/g, 'ک').replace(/\u200c/g, ' ')

export interface AdminPanelProps {
  /** آدرس ریشه‌ی API؛ پیش‌فرض «/api» */
  apiBase?: string
  /** کلید ذخیره‌ی توکن مدیر در localStorage */
  tokenKey?: string
  /** عنوان بالای پنل */
  title?: string
  /** نشانی بازگشت به سایت */
  homeUrl?: string
  homeLabel?: string
  /** لیست دسته‌بندی‌ها؛ باید با مقادیر مجاز بک‌اند یکی باشد */
  categories?: Option[]
  /** لیست برچسب‌های روی تصویر */
  badges?: Option[]
  /** نمایش دکمه‌ی تم روشن/تاریک در هدر */
  showThemeToggle?: boolean
}

type Theme = 'light' | 'dark'

/**
 * پنل مدیریت: فرم ورود + لیست محصولات + فرم افزودن/ویرایش + حذف.
 * خودش محصولات را از API می‌گیرد و توکن را در localStorage نگه می‌دارد.
 */
export function AdminPanel({
  apiBase = '/api',
  tokenKey = 'gallery-admin-token',
  title = 'پنل مدیریت',
  homeUrl = '/',
  homeLabel = 'مشاهده‌ی فروشگاه',
  categories = defaultCategories,
  badges = defaultBadges,
  showThemeToggle = true,
}: AdminPanelProps) {
  const api = useMemo(() => createAdminApi({ apiBase, tokenKey }), [apiBase, tokenKey])
  const [authed, setAuthed] = useState<boolean | null>(null)
  const [theme, setTheme] = useState<Theme>(() => {
    const rootDark = typeof document !== 'undefined' && document.documentElement.classList.contains('dark')
    try {
      return rootDark || localStorage.getItem(THEME_KEY) === 'dark' ? 'dark' : 'light'
    } catch {
      return rootDark ? 'dark' : 'light'
    }
  })

  useEffect(() => {
    if (!showThemeToggle) return
    document.documentElement.classList.toggle('dark', theme === 'dark')
    try {
      localStorage.setItem(THEME_KEY, theme)
    } catch {
      // storage may be blocked; the class on <html> still works
    }
  }, [theme, showThemeToggle])

  useEffect(() => {
    let alive = true
    if (!api.getToken()) {
      setAuthed(false)
      return
    }
    api
      .checkSession()
      .then(() => {
        if (alive) setAuthed(true)
      })
      .catch(() => {
        api.setToken('')
        if (alive) setAuthed(false)
      })
    return () => {
      alive = false
    }
  }, [api])

  return (
    <div dir="rtl" className="admin-kit min-h-screen bg-ak-bg font-ak-sans text-ak-fg">
      <AdminHeader
        title={title}
        homeUrl={homeUrl}
        homeLabel={homeLabel}
        theme={theme}
        showThemeToggle={showThemeToggle}
        onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
        onLogout={
          authed
            ? () => {
                api.setToken('')
                setAuthed(false)
              }
            : undefined
        }
      />
      {authed === null ? (
        <div className="flex min-h-[50vh] items-center justify-center">
          <Loader2 className="size-6 animate-spin text-ak-muted" />
        </div>
      ) : authed ? (
        <Dashboard api={api} categories={categories} badges={badges} />
      ) : (
        <LoginForm api={api} onDone={() => setAuthed(true)} />
      )}
    </div>
  )
}

function AdminHeader({
  title,
  homeUrl,
  homeLabel,
  theme,
  showThemeToggle,
  onToggleTheme,
  onLogout,
}: {
  title: string
  homeUrl: string
  homeLabel: string
  theme: Theme
  showThemeToggle: boolean
  onToggleTheme: () => void
  onLogout?: () => void
}) {
  return (
    <header className="sticky top-0 z-40 border-b border-ak-line bg-ak-bg/85 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-[1280px] items-center justify-between gap-3 px-5 sm:px-8 xl:h-[72px] xl:max-w-[1360px] xl:px-10 2xl:max-w-[1440px] 2xl:px-12">
        <span className="font-ak-display text-[24px] leading-none">{title}</span>
        <div className="flex items-center gap-1">
          <a
            href={homeUrl}
            className="hidden h-10 items-center rounded-ak-control px-3 text-[14px] text-ak-muted transition-colors hover:bg-ak-surface-2 hover:text-ak-fg sm:inline-flex"
          >
            {homeLabel}
          </a>
          {showThemeToggle && (
            <button
              type="button"
              aria-label={theme === 'dark' ? 'تم روشن' : 'تم تاریک'}
              title={theme === 'dark' ? 'تم روشن' : 'تم تاریک'}
              onClick={onToggleTheme}
              className="grid size-10 place-items-center rounded-ak-control transition-colors hover:bg-ak-surface-2"
            >
              {theme === 'dark' ? <Sun className="size-5" /> : <Moon className="size-5" />}
            </button>
          )}
          {onLogout && (
            <button
              type="button"
              onClick={onLogout}
              className="inline-flex h-10 items-center gap-1.5 rounded-ak-control px-3 text-[14px] text-ak-muted transition-colors hover:bg-ak-surface-2 hover:text-ak-fg"
            >
              <LogOut className="size-4" />
              خروج
            </button>
          )}
        </div>
      </div>
    </header>
  )
}

function LoginForm({ api, onDone }: { api: AdminApi; onDone: () => void }) {
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function submit(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError('')
    try {
      const token = await api.login(password)
      api.setToken(token)
      onDone()
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'ورود ممکن نشد.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <Container className="pt-16 sm:pt-24">
      <form onSubmit={submit} className="mx-auto flex max-w-sm flex-col gap-4 rounded-ak-card border border-ak-line bg-ak-surface p-7">
        <div>
          <h1 className="font-ak-display text-[28px]">ورود مدیر</h1>
          <p className="mt-2 text-[14px] text-ak-muted">برای افزودن، ویرایش و حذف محصولات وارد شوید.</p>
        </div>
        <label>
          <span className="mb-1.5 block text-[13px] font-medium">رمز عبور</span>
          <input
            type="password"
            required
            autoFocus
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className={inputClass}
            autoComplete="current-password"
          />
        </label>
        {error && <p className="text-[14px] text-ak-accent">{error}</p>}
        <Button type="submit" loading={busy} className="w-full">
          ورود
        </Button>
      </form>
    </Container>
  )
}

function Dashboard({ api, categories, badges }: { api: AdminApi; categories: Option[]; badges: Option[] }) {
  const [products, setProducts] = useState<Product[]>([])
  const [loading, setLoading] = useState(true)
  const [live, setLive] = useState(false)
  const [editing, setEditing] = useState<Product | 'new' | null>(null)
  const [deleting, setDeleting] = useState<string | null>(null)
  const [error, setError] = useState('')
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('')

  const refresh = useCallback(async () => {
    try {
      setProducts(await api.fetchProducts())
      setLive(true)
    } catch {
      setLive(false)
    } finally {
      setLoading(false)
    }
  }, [api])

  useEffect(() => {
    void refresh()
  }, [refresh])

  async function remove(product: Product) {
    if (!window.confirm(`محصول «${product.name}» حذف شود؟ این کار برگشت‌پذیر نیست.`)) return
    setDeleting(product.slug)
    setError('')
    try {
      await api.deleteProduct(product.slug)
      await refresh()
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'حذف محصول ممکن نشد.')
    } finally {
      setDeleting(null)
    }
  }

  const labelOf = (key: string) => categories.find((c) => c.key === key)?.label ?? key
  const discounted = products.filter((p) => p.discount > 0).length
  const q = normalizeText(query.trim())
  const inCategory = category ? products.filter((p) => p.category === category) : products
  const visible = q ? inCategory.filter((p) => [p.name, p.slug, labelOf(p.category)].some((t) => normalizeText(t).includes(q))) : inCategory
  const filtering = Boolean(q || category)

  return (
    <Container className="pt-8 pb-16 sm:pt-12">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[14px] text-ak-muted">مدیریت</p>
          <h1 className="font-ak-display mt-2 text-[32px] sm:text-[42px]">محصولات</h1>
          <p className="mt-2 text-[14px] text-ak-muted">
            {filtering
              ? `${formatNumber(visible.length)} از ${formatNumber(products.length)} محصول`
              : `${formatNumber(products.length)} محصول، ${formatNumber(discounted)} مورد دارای تخفیف`}
          </p>
        </div>
        <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row sm:items-center">
          <div className="relative w-full sm:w-44">
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              aria-label="فیلتر دسته‌بندی"
              className={cx(inputClass, 'w-full appearance-none pe-10')}
            >
              <option value="">همه دسته‌ها</option>
              {categories.map((c) => (
                <option key={c.key} value={c.key}>
                  {c.label}
                </option>
              ))}
            </select>
            <ChevronDown className="pointer-events-none absolute end-3 top-1/2 size-4 -translate-y-1/2 text-ak-muted" />
          </div>
          <div className="relative w-full sm:w-64 xl:w-80">
            <Search className="pointer-events-none absolute start-3.5 top-1/2 size-4 -translate-y-1/2 text-ak-faint" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="جستجوی محصول…"
              aria-label="جستجوی محصول"
              className={cx(inputClass, 'ps-10 pe-10 [&::-webkit-search-cancel-button]:hidden')}
            />
            {query && (
              <button
                type="button"
                aria-label="پاک کردن جستجو"
                title="پاک کردن جستجو"
                onClick={() => setQuery('')}
                className="absolute end-2 top-1/2 grid size-8 -translate-y-1/2 place-items-center rounded-[10px] text-ak-muted transition-colors hover:bg-ak-surface-2 hover:text-ak-fg"
              >
                <X className="size-4" />
              </button>
            )}
          </div>
          <Button onClick={() => setEditing('new')}>
            <Plus />
            افزودن محصول
          </Button>
        </div>
      </div>

      {!loading && !live && (
        <p className="mt-6 rounded-ak-card border border-ak-line bg-ak-surface p-4 text-[13.5px] leading-relaxed text-ak-muted">
          اتصال به بک‌اند برقرار نشد. آدرس API (prop به نام apiBase) و اجرای بک‌اند را بررسی کنید.
        </p>
      )}
      {error && <p className="mt-4 text-[14px] text-ak-accent">{error}</p>}

      <div className="mt-8 overflow-hidden rounded-ak-card border border-ak-line bg-ak-surface">
        {loading ? (
          <div className="flex items-center justify-center p-12">
            <Loader2 className="size-6 animate-spin text-ak-muted" />
          </div>
        ) : (
          <ul className="divide-y divide-ak-line">
            {visible.map((p) => (
              <li key={p.slug} className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:gap-5 sm:p-5">
                <div className="ak-image-frame size-[72px] shrink-0 rounded-[16px]">
                  <img src={p.image} alt="" className="size-full object-cover" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-[15px] font-medium">{p.name}</p>
                    {p.featured && <span className="rounded-[8px] bg-ak-surface-2 px-2 py-0.5 text-[11.5px] text-ak-muted">پرفروش</span>}
                    {p.badge && <span className="rounded-[8px] bg-ak-accent-soft px-2 py-0.5 text-[11.5px] text-ak-accent">{badgeLabel(p.badge)}</span>}
                  </div>
                  <p className="mt-1 truncate text-[13px] text-ak-muted">
                    {labelOf(p.category)} · <span dir="ltr">{p.slug}</span>
                  </p>
                </div>
                <div className="flex items-center justify-between gap-4 sm:justify-end">
                  <div className="text-start tabular-nums sm:text-end">
                    {p.discount > 0 ? (
                      <>
                        <p className="text-[15px] font-medium text-ak-accent">
                          {money(finalPrice(p))}{' '}
                          <span className="ms-1 rounded-[8px] bg-ak-accent px-1.5 py-0.5 text-[11px] font-semibold text-ak-on-accent">
                            {formatNumber(p.discount)}٪
                          </span>
                        </p>
                        <p className="text-[12.5px] text-ak-faint line-through">{money(p.price)}</p>
                      </>
                    ) : (
                      <p className="text-[15px]">{money(p.price)}</p>
                    )}
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      aria-label={`ویرایش ${p.name}`}
                      title="ویرایش"
                      onClick={() => setEditing(p)}
                      className="grid size-10 place-items-center rounded-ak-control text-ak-muted transition-colors hover:bg-ak-surface-2 hover:text-ak-fg"
                    >
                      <Pencil className="size-4" />
                    </button>
                    <button
                      type="button"
                      aria-label={`حذف ${p.name}`}
                      title="حذف"
                      disabled={deleting === p.slug}
                      onClick={() => remove(p)}
                      className="grid size-10 place-items-center rounded-ak-control text-ak-muted transition-colors hover:bg-ak-accent-soft hover:text-ak-accent disabled:opacity-50"
                    >
                      {deleting === p.slug ? <Loader2 className="size-4 animate-spin" /> : <Trash2 className="size-4" />}
                    </button>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
        {!loading && visible.length === 0 && (
          <p className="p-10 text-center text-[15px] text-ak-muted">
            {q ? 'محصولی با این جستجو پیدا نشد.' : category ? 'محصولی در این دسته پیدا نشد.' : 'هنوز محصولی ثبت نشده است.'}
          </p>
        )}
      </div>

      {editing && (
        <ProductForm
          api={api}
          product={editing === 'new' ? null : editing}
          categories={categories}
          badges={badges}
          onClose={() => setEditing(null)}
          onSaved={async () => {
            setEditing(null)
            await refresh()
          }}
        />
      )}
    </Container>
  )
}

function ProductForm({
  api,
  product,
  categories,
  badges,
  onClose,
  onSaved,
}: {
  api: AdminApi
  product: Product | null
  categories: Option[]
  badges: Option[]
  onClose: () => void
  onSaved: () => void
}) {
  const isNew = product === null
  const [name, setName] = useState(product?.name ?? '')
  const [slug, setSlug] = useState(product?.slug ?? '')
  const [category, setCategory] = useState<string>(product?.category ?? categories[0]?.key ?? '')
  const [price, setPrice] = useState(product ? String(product.price) : '')
  const [discount, setDiscount] = useState(product ? String(product.discount) : '0')
  const [image, setImage] = useState(product?.image ?? '')
  const [badge, setBadge] = useState<string>(product?.badge ?? '')
  const [short, setShort] = useState(product?.short ?? '')
  const [description, setDescription] = useState(product?.description ?? '')
  const [details, setDetails] = useState((product?.details ?? []).join('\n'))
  const [materials, setMaterials] = useState(product?.materials ?? '')
  const [optionName, setOptionName] = useState(product?.options?.name ?? '')
  const [optionValues, setOptionValues] = useState((product?.options?.values ?? []).join('، '))
  const [featured, setFeatured] = useState(Boolean(product?.featured))
  const [busy, setBusy] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [onClose])

  const priceNumber = Number(price.replace(/[^\d]/g, '')) || 0
  const discountNumber = Math.min(95, Math.max(0, Number(discount.replace(/[^\d]/g, '')) || 0))
  const previewFinal = finalPrice({ price: priceNumber, discount: discountNumber })

  async function onUpload(file: File | undefined) {
    if (!file) return
    setUploading(true)
    setError('')
    try {
      setImage(await api.uploadImage(file))
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'بارگذاری تصویر ممکن نشد.')
    } finally {
      setUploading(false)
    }
  }

  async function submit(e: FormEvent) {
    e.preventDefault()
    setError('')
    if (!price.trim() || !/^\d+$/.test(price.replace(/[,\s]/g, ''))) {
      setError('قیمت را به تومان و بدون اعشار وارد کنید.')
      return
    }
    if (!image.trim()) {
      setError('برای محصول یک تصویر انتخاب یا بارگذاری کنید.')
      return
    }
    const values = optionValues
      .split(/[,،]/)
      .map((v) => v.trim())
      .filter(Boolean)
    const input: ProductInput = {
      slug: slug.trim(),
      name: name.trim(),
      category,
      price: priceNumber,
      discount: discountNumber,
      image: image.trim(),
      badge,
      short: short.trim(),
      description: description.trim(),
      details,
      materials: materials.trim(),
      options: optionName.trim() && values.length ? { name: optionName.trim(), values } : null,
      featured,
    }
    setBusy(true)
    try {
      if (isNew) await api.createProduct(input)
      else await api.updateProduct(product.slug, input)
      onSaved()
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'ذخیره‌ی محصول ممکن نشد.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-ak-fg/40 p-3 backdrop-blur-[2px] sm:p-6" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <form onSubmit={submit} className="mx-auto my-4 w-full max-w-2xl rounded-ak-dialog bg-ak-bg p-5 shadow-ak-drawer sm:p-8">
        <div className="flex items-center justify-between gap-4">
          <h2 className="font-ak-display text-[26px]">{isNew ? 'افزودن محصول' : 'ویرایش محصول'}</h2>
          <button type="button" aria-label="بستن" onClick={onClose} className="grid size-10 place-items-center rounded-ak-control hover:bg-ak-surface-2">
            <X className="size-5" />
          </button>
        </div>

        <div className="mt-6 grid gap-5 sm:grid-cols-2">
          <Field label="نام محصول *" className="sm:col-span-2">
            <input required value={name} onChange={(e) => setName(e.target.value)} className={inputClass} placeholder="مثلاً گلدان سفالی" />
          </Field>

          <Field label="دسته‌بندی *">
            <select value={category} onChange={(e) => setCategory(e.target.value)} className={inputClass}>
              {categories.map((c) => (
                <option key={c.key} value={c.key}>
                  {c.label}
                </option>
              ))}
            </select>
          </Field>

          <Field label="برچسب روی تصویر">
            <select value={badge} onChange={(e) => setBadge(e.target.value)} className={inputClass}>
              {badges.map((b) => (
                <option key={b.key} value={b.key}>
                  {b.label}
                </option>
              ))}
            </select>
          </Field>

          <Field label="قیمت اصلی (تومان) *">
            <input
              required
              inputMode="numeric"
              dir="ltr"
              value={price}
              onChange={(e) => setPrice(e.target.value.replace(/[^\d]/g, ''))}
              className={cx(inputClass, 'text-left')}
              placeholder="1850000"
            />
          </Field>

          <Field label="درصد تخفیف (۰ تا ۹۵)">
            <input
              inputMode="numeric"
              dir="ltr"
              value={discount}
              onChange={(e) => setDiscount(e.target.value.replace(/[^\d]/g, ''))}
              className={cx(inputClass, 'text-left')}
              placeholder="0"
            />
          </Field>

          {priceNumber > 0 && (
            <p className="rounded-ak-control bg-ak-surface-2 px-4 py-3 text-[13.5px] sm:col-span-2">
              {discountNumber > 0 ? (
                <>
                  قیمت برای مشتری: <span className="font-semibold text-ak-accent">{money(previewFinal)}</span>{' '}
                  <s className="text-ak-faint">{money(priceNumber)}</s> — برچسب{' '}
                  <span className="font-medium">{formatNumber(discountNumber)}٪ تخفیف</span> روی تصویر نمایش داده می‌شود.
                </>
              ) : (
                <>
                  قیمت برای مشتری: <span className="font-semibold">{money(priceNumber)}</span> (بدون تخفیف)
                </>
              )}
            </p>
          )}

          <Field label="نشانی تصویر *" className="sm:col-span-2">
            <div className="flex flex-col gap-2 sm:flex-row">
              <input dir="ltr" value={image} onChange={(e) => setImage(e.target.value)} className={cx(inputClass, 'text-left')} placeholder="/images/… or https://…" />
              <label
                className={cx(
                  'inline-flex h-12 shrink-0 cursor-pointer items-center justify-center gap-2 rounded-ak-control border border-ak-line-strong px-4 text-[14px] transition-colors hover:border-ak-fg',
                  uploading && 'pointer-events-none opacity-60',
                )}
              >
                {uploading ? <Loader2 className="size-4 animate-spin" /> : <Upload className="size-4" />}
                {uploading ? 'در حال بارگذاری' : 'بارگذاری تصویر'}
                <input type="file" accept="image/jpeg,image/png,image/webp,image/gif" className="hidden" onChange={(e) => onUpload(e.target.files?.[0])} />
              </label>
            </div>
          </Field>
          {image && (
            <div className="ak-image-frame h-40 w-32 overflow-hidden rounded-[16px] sm:col-span-2">
              <img src={image} alt="پیش‌نمایش" className="size-full object-cover" />
            </div>
          )}

          <Field label="نشانی یکتا (اختیاری، انگلیسی)" className="sm:col-span-2">
            <input
              dir="ltr"
              value={slug}
              onChange={(e) => setSlug(e.target.value)}
              disabled={!isNew}
              className={cx(inputClass, 'text-left disabled:opacity-60')}
              placeholder="handmade-vase"
            />
            {!isNew && <span className="mt-1 block text-[12px] text-ak-faint">نشانی یکتا پس از ساخت قابل تغییر نیست.</span>}
          </Field>

          <Field label="معرفی کوتاه" className="sm:col-span-2">
            <input value={short} onChange={(e) => setShort(e.target.value)} className={inputClass} placeholder="یک جمله‌ی کوتاه زیر نام محصول" />
          </Field>

          <Field label="توضیحات" className="sm:col-span-2">
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={4}
              className={cx(textareaClass, 'text-[15px]')}
              placeholder="درباره‌ی این اثر بنویسید…"
            />
          </Field>

          <Field label="ویژگی‌ها (هر خط یک مورد)">
            <textarea
              value={details}
              onChange={(e) => setDetails(e.target.value)}
              rows={4}
              className={cx(textareaClass, 'text-[14px]')}
              placeholder={'ارتفاع ۳۴ سانتی‌متر\nبا دست تمیز کنید'}
            />
          </Field>

          <Field label="جنس و نگهداری">
            <textarea
              value={materials}
              onChange={(e) => setMaterials(e.target.value)}
              rows={4}
              className={cx(textareaClass, 'text-[14px]')}
              placeholder="مثلاً سرامیک سنگی با لعاب مات…"
            />
          </Field>

          <Field label="نام گزینه (اختیاری)">
            <input value={optionName} onChange={(e) => setOptionName(e.target.value)} className={inputClass} placeholder="مثلاً رنگ" />
          </Field>
          <Field label="مقادیر گزینه (با ویرگول جدا کنید)">
            <input value={optionValues} onChange={(e) => setOptionValues(e.target.value)} className={inputClass} placeholder="جوی، ذغالی، مریم‌گلی" />
          </Field>

          <label className="flex items-center gap-2.5 text-[14px] sm:col-span-2">
            <input type="checkbox" checked={featured} onChange={(e) => setFeatured(e.target.checked)} className="size-4 accent-[var(--color-ak-accent)]" />
            نمایش در بخش «پرفروش‌ها»ی صفحه‌ی اصلی
          </label>
        </div>

        {error && <p className="mt-4 text-[14px] text-ak-accent">{error}</p>}

        <div className="mt-7 flex flex-col-reverse gap-3 border-t border-ak-line pt-5 sm:flex-row sm:justify-end">
          <Button variant="secondary" onClick={onClose}>
            انصراف
          </Button>
          <Button type="submit" loading={busy}>
            <Check />
            {isNew ? 'ثبت محصول' : 'ذخیره‌ی تغییرات'}
          </Button>
        </div>
      </form>
    </div>
  )
}

function Field({ label, children, className }: { label: string; children: ReactNode; className?: string }) {
  return (
    <label className={className}>
      <span className="mb-1.5 block text-[13px] font-medium">{label}</span>
      {children}
    </label>
  )
}

function Container({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <div className={cx('mx-auto w-full max-w-[1280px] px-5 pb-16 sm:px-8 xl:max-w-[1360px] xl:px-10 2xl:max-w-[1440px] 2xl:px-12', className)}>{children}</div>
  )
}

const inputClass =
  'h-12 w-full min-w-0 rounded-ak-control border border-ak-line-strong bg-ak-surface px-4 text-[15px] text-ak-fg placeholder:text-ak-faint transition-colors focus:border-ak-fg focus:outline-none'

const textareaClass =
  'w-full rounded-ak-control border border-ak-line-strong bg-ak-surface px-4 py-3 leading-relaxed text-ak-fg placeholder:text-ak-faint transition-colors focus:border-ak-fg focus:outline-none'

const buttonBase =
  'inline-flex h-12 shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-ak-control px-6 text-[15px] font-medium transition-[background-color,color,transform,border-color] duration-200 active:scale-[0.985] disabled:pointer-events-none disabled:opacity-50 [&_svg]:size-4 [&_svg]:shrink-0'

const buttonVariants = {
  primary: 'bg-ak-fg text-ak-bg hover:bg-ak-fg/90',
  secondary: 'border border-ak-line-strong bg-transparent text-ak-fg hover:border-ak-fg',
} as const

function Button({
  variant = 'primary',
  className,
  children,
  loading,
  ...rest
}: { variant?: keyof typeof buttonVariants; className?: string; children: ReactNode; loading?: boolean } & ComponentPropsWithoutRef<'button'>) {
  return (
    <button type="button" className={cx(buttonBase, buttonVariants[variant], className)} disabled={loading || rest.disabled} {...rest}>
      {loading ? <Loader2 className="animate-spin" /> : children}
    </button>
  )
}
