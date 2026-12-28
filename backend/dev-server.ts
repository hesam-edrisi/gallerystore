// Local development mirror of backend/api.php, for machines without PHP.
// It serves the same API from the same SQLite database and the same files, so
// the storefront and the admin panel work during `bun run dev`.
// Production uses api.php; this file is not needed on the host.
import { Database } from 'bun:sqlite'
import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const ROOT = import.meta.dir
const PORT = Number(process.env.API_PORT ?? 8787)
const CATEGORIES = ['ceramics', 'textiles', 'lighting', 'kitchen', 'home']
const BADGES = ['', 'New', 'Bestseller', 'Low stock']
const MAX_BODY = 32768

type Row = Record<string, any>
type ProductInput = {
  name: string
  category: string
  price: number
  discount: number
  image: string
  badge: string
  short: string
  description: string
  details: string[]
  materials: string
  options: { name: string; values: string[] } | null
  featured: number
}

class ApiError extends Error {
  constructor(message: string, public status = 400) {
    super(message)
  }
}

const config = JSON.parse(readFileSync(join(ROOT, 'config.json'), 'utf8')) as { admin_password_hash: string; secret: string; token_days: number }

mkdirSync(join(ROOT, 'data'), { recursive: true })
mkdirSync(join(ROOT, 'uploads'), { recursive: true })
const db = new Database(join(ROOT, 'data', 'store.sqlite'))
db.exec('PRAGMA busy_timeout = 3000')
const hasTable = db.query("SELECT COUNT(*) AS n FROM sqlite_master WHERE type = 'table' AND name = 'products'").get() as { n: number }
if (hasTable.n === 0) {
  db.exec(readFileSync(join(ROOT, 'schema.sql'), 'utf8'))
  const seed = JSON.parse(readFileSync(join(ROOT, 'seed', 'products.json'), 'utf8')) as Row[]
  const insert = db.prepare(
    `INSERT OR IGNORE INTO products (slug, name, category, price, discount, image, badge, short, description, details, materials, options, featured)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  )
  for (const p of seed) {
    insert.run(
      p.slug, p.name, p.category, p.price, p.discount ?? 0, p.image, p.badge ?? '', p.short ?? '', p.description ?? '',
      JSON.stringify(p.details ?? []), p.materials ?? '', p.options ? JSON.stringify(p.options) : '', p.featured ? 1 : 0,
    )
  }
}

function productFromRow(row: Row) {
  return {
    slug: row.slug,
    name: row.name,
    category: row.category,
    price: Number(row.price),
    discount: Number(row.discount),
    image: row.image,
    badge: row.badge || null,
    short: row.short,
    description: row.description,
    details: JSON.parse(row.details || '[]'),
    materials: row.materials,
    options: row.options ? JSON.parse(row.options) : null,
    featured: Boolean(row.featured),
  }
}

const json = (data: unknown, status = 200) => Response.json(data, { status, headers: { 'Cache-Control': 'no-store' } })

function signToken() {
  const exp = Math.floor(Date.now() / 1000) + Math.max(1, config.token_days) * 86400
  const payload = Buffer.from(JSON.stringify({ exp })).toString('base64url')
  return `${payload}.${createHmac('sha256', config.secret).update(payload).digest('hex')}`
}

function requireAdmin(req: Request) {
  const header = req.headers.get('authorization') ?? (req.headers.get('x-admin-token') ? `Bearer ${req.headers.get('x-admin-token')}` : '')
  if (!header.toLowerCase().startsWith('bearer ')) throw new ApiError('برای انجام این کار باید وارد حساب مدیر شوید.', 401)
  const [payload, signature] = header.slice(7).trim().split('.')
  if (!payload || !signature) throw new ApiError('نشست مدیر معتبر نیست. دوباره وارد شوید.', 401)
  const expected = createHmac('sha256', config.secret).update(payload).digest('hex')
  const a = Buffer.from(signature)
  const b = Buffer.from(expected)
  if (a.length !== b.length || !timingSafeEqual(a, b)) throw new ApiError('نشست مدیر معتبر نیست. دوباره وارد شوید.', 401)
  const data = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8') || '{}') as { exp?: number }
  if ((data.exp ?? 0) < Math.floor(Date.now() / 1000)) throw new ApiError('نشست مدیر منقضی شده است. دوباره وارد شوید.', 401)
}

async function readJson(req: Request): Promise<Row> {
  const raw = await req.text()
  if (raw.length > MAX_BODY) throw new ApiError('درخواست بیش از حد بزرگ است.', 413)
  if (!raw.trim()) return {}
  try {
    const data = JSON.parse(raw)
    if (!data || typeof data !== 'object' || Array.isArray(data)) throw new Error('bad')
    return data as Row
  } catch {
    throw new ApiError('داده‌های ارسالی معتبر نیستند.', 400)
  }
}

function textField(input: Row, key: string, max: number, required = false): string {
  const raw = input[key] ?? ''
  if (typeof raw !== 'string') throw new ApiError(`مقدار فیلد «${key}» معتبر نیست.`, 400)
  const value = raw.trim()
  if (required && !value) throw new ApiError(`فیلد «${key}» را پر کنید.`, 400)
  if ([...value].length > max) throw new ApiError(`مقدار فیلد «${key}» طولانی است.`, 400)
  return value
}

function slugify(value: string) {
  return value.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')
}

function uniqueSlug(base: string, ignoreId = 0) {
  const root = base || `item-${randomBytes(3).toString('hex')}`
  let slug = root
  let n = 2
  while (db.query('SELECT id FROM products WHERE slug = ? AND id != ?').get(slug, ignoreId)) slug = `${root}-${n++}`
  return slug
}

function validateProduct(input: Row): ProductInput {
  const name = textField(input, 'name', 200, true)
  if (!/^\d+$/.test(String(input.price ?? ''))) throw new ApiError('قیمت باید یک عدد صحیح باشد.', 400)
  const price = Number(input.price)
  if (price < 0 || price > 999999999999) throw new ApiError('قیمت خارج از محدوده است.', 400)
  if (!/^\d+$/.test(String(input.discount ?? 0))) throw new ApiError('درصد تخفیف باید یک عدد صحیح باشد.', 400)
  const discount = Number(input.discount ?? 0)
  if (discount < 0 || discount > 95) throw new ApiError('درصد تخفیف باید بین ۰ تا ۹۵ باشد.', 400)
  const category = textField(input, 'category', 40, true)
  if (!CATEGORIES.includes(category)) throw new ApiError('دسته‌بندی انتخاب‌شده معتبر نیست.', 400)
  const image = textField(input, 'image', 500, true)
  if (!/^(\/|https?:\/\/)/.test(image)) throw new ApiError('نشانی تصویر باید با / یا http شروع شود.', 400)
  const badge = textField(input, 'badge', 40)
  if (!BADGES.includes(badge)) throw new ApiError('برچسب انتخاب‌شده معتبر نیست.', 400)
  const details: string[] = []
  const rawDetails = input.details
  const lines = Array.isArray(rawDetails) ? rawDetails : typeof rawDetails === 'string' ? rawDetails.split(/\r?\n/) : []
  if (rawDetails !== undefined && rawDetails !== null && !Array.isArray(rawDetails) && typeof rawDetails !== 'string') throw new ApiError('ویژگی‌ها معتبر نیستند.', 400)
  for (const line of lines) {
    if (typeof line !== 'string') throw new ApiError('ویژگی‌ها باید متن باشند.', 400)
    if (line.trim()) details.push(line.trim().slice(0, 300))
  }
  if (details.length > 30) throw new ApiError('تعداد ویژگی‌ها بیش از حد است.', 400)
  let options: ProductInput['options'] = null
  const rawOptions = input.options
  if (rawOptions !== undefined && rawOptions !== null && rawOptions !== '') {
    if (typeof rawOptions !== 'object' || !Array.isArray(rawOptions.values) || typeof rawOptions.name !== 'string') throw new ApiError('گزینه‌ها معتبر نیستند.', 400)
    const values = [...new Set((rawOptions.values as unknown[]).filter((v): v is string => typeof v === 'string' && v.trim() !== '').map((v) => v.trim().slice(0, 80)))]
    if (rawOptions.name.trim() && values.length) options = { name: rawOptions.name.trim().slice(0, 80), values: values.slice(0, 20) }
  }
  return {
    name, category, price, discount, image, badge,
    short: textField(input, 'short', 200),
    description: textField(input, 'description', 4000),
    details,
    materials: textField(input, 'materials', 2000),
    options,
    featured: input.featured ? 1 : 0,
  }
}

function saveProduct(fields: ProductInput, slug: string | null, id: number | null = null) {
  const options = fields.options ? JSON.stringify(fields.options) : ''
  const details = JSON.stringify(fields.details)
  let productId = id
  if (productId === null) {
    const result = db.prepare(
      `INSERT INTO products (slug, name, category, price, discount, image, badge, short, description, details, materials, options, featured)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ).run(slug, fields.name, fields.category, fields.price, fields.discount, fields.image, fields.badge, fields.short, fields.description, details, fields.materials, options, fields.featured)
    productId = Number(result.lastInsertRowid)
  } else {
    db.prepare(
      `UPDATE products SET name = ?, category = ?, price = ?, discount = ?, image = ?, badge = ?, short = ?, description = ?,
       details = ?, materials = ?, options = ?, featured = ? WHERE id = ?`,
    ).run(fields.name, fields.category, fields.price, fields.discount, fields.image, fields.badge, fields.short, fields.description, details, fields.materials, options, fields.featured, productId)
  }
  return productFromRow(db.query('SELECT * FROM products WHERE id = ?').get(productId) as Row)
}

async function handle(req: Request): Promise<Response> {
  const url = new URL(req.url)
  const method = req.method.toUpperCase()

  if (url.pathname.startsWith('/uploads/')) {
    const name = url.pathname.slice('/uploads/'.length)
    if (!/^[a-zA-Z0-9._-]+$/.test(name) || name.startsWith('.')) return new Response('Not found', { status: 404 })
    const file = Bun.file(join(ROOT, 'uploads', name))
    if (!(await file.exists())) return new Response('Not found', { status: 404 })
    return new Response(file)
  }

  if (!url.pathname.startsWith('/api/')) return json({ error: 'Not found.' }, 404)
  const path = '/' + url.pathname.slice('/api/'.length).replace(/\/+$/, '')

  if (path === '/health' && method === 'GET') return json({ ok: true })

  if (path === '/products' && method === 'GET') {
    const rows = db.query('SELECT * FROM products ORDER BY id ASC').all() as Row[]
    return json({ products: rows.map(productFromRow) })
  }

  if (path === '/products' && method === 'POST') {
    requireAdmin(req)
    const input = await readJson(req)
    const fields = validateProduct(input)
    const slug = uniqueSlug(slugify(textField(input, 'slug', 80)))
    return json({ product: saveProduct(fields, slug) }, 201)
  }

  const match = path.match(/^\/products\/([a-z0-9-]+)$/)
  if (match) {
    const row = db.query('SELECT * FROM products WHERE slug = ?').get(match[1]) as Row | null
    if (!row) throw new ApiError('محصول پیدا نشد.', 404)
    if (method === 'GET') return json({ product: productFromRow(row) })
    if (method === 'PUT' || method === 'PATCH') {
      requireAdmin(req)
      return json({ product: saveProduct(validateProduct(await readJson(req)), row.slug, Number(row.id)) })
    }
    if (method === 'DELETE') {
      requireAdmin(req)
      db.prepare('DELETE FROM products WHERE id = ?').run(Number(row.id))
      return json({ ok: true })
    }
  }

  if (path === '/login' && method === 'POST') {
    const input = await readJson(req)
    const password = typeof input.password === 'string' ? input.password : ''
    const ok = config.admin_password_hash ? await Bun.password.verify(password, config.admin_password_hash) : false
    if (!ok) {
      await Bun.sleep(300)
      throw new ApiError('رمز عبور اشتباه است.', 401)
    }
    return json({ token: signToken() })
  }

  if (path === '/me' && method === 'GET') {
    requireAdmin(req)
    return json({ ok: true })
  }

  if (path === '/upload' && method === 'POST') {
    requireAdmin(req)
    const form = await req.formData().catch(() => null)
    const file = form?.get('file')
    if (!(file instanceof File)) throw new ApiError('فایلی برای بارگذاری انتخاب نشده است.', 400)
    if (file.size > 5 * 1024 * 1024) throw new ApiError('حجم تصویر نباید بیشتر از ۵ مگابایت باشد.', 413)
    const ext = ({ 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/gif': 'gif' } as Record<string, string>)[file.type]
    if (!ext) throw new ApiError('فقط تصویر JPG، PNG، WebP یا GIF مجاز است.', 400)
    const name = `${randomBytes(8).toString('hex')}.${ext}`
    writeFileSync(join(ROOT, 'uploads', name), new Uint8Array(await file.arrayBuffer()))
    return json({ url: `/uploads/${name}` }, 201)
  }

  if (path === '/orders' && method === 'POST') {
    const input = await readJson(req)
    const email = input.email
    const items = input.items
    if (typeof email !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new ApiError('نشانی ایمیل معتبر وارد کنید.', 400)
    if (!Array.isArray(items) || items.length === 0 || items.length > 100) throw new ApiError('بین ۱ تا ۱۰۰ کالا به سبد خرید اضافه کنید.', 400)
    for (const item of items) {
      if (!item || typeof item !== 'object' || typeof (item as Row).id !== 'string' || !Number.isInteger((item as Row).quantity) || (item as Row).quantity < 1 || (item as Row).quantity > 99) {
        throw new ApiError('کالاهای سبد خرید را بررسی کنید.', 400)
      }
    }
    const reference = `YS-${Date.now().toString(36).toUpperCase().slice(-6)}`
    db.prepare('INSERT INTO orders (reference, email, items, total) VALUES (?, ?, ?, ?)').run(reference, email, JSON.stringify(items), 0)
    return json({ demo: true, reference })
  }

  if (path === '/newsletter' && method === 'POST') {
    const input = await readJson(req)
    if (typeof input.email !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.email)) throw new ApiError('نشانی ایمیل معتبر وارد کنید.', 400)
    db.prepare('INSERT OR IGNORE INTO newsletter (email) VALUES (?)').run(input.email)
    return json({ ok: true, demo: true })
  }

  return json({ error: 'Not found.' }, 404)
}

Bun.serve({
  hostname: '127.0.0.1',
  port: PORT,
  async fetch(req) {
    try {
      return await handle(req)
    } catch (error) {
      if (error instanceof ApiError) return json({ error: error.message }, error.status)
      console.error(error)
      return json({ error: 'خطای داخلی سرور.' }, 500)
    }
  },
})

console.log(`API dev server: http://127.0.0.1:${PORT}`)
if (!existsSync(join(ROOT, 'data', 'store.sqlite'))) console.log('Database will be created on first request.')
