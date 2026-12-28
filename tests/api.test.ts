// Integration tests for the production backend (backend/api.php).
// They copy the backend to a temp folder, start PHP's built-in server and
// exercise the API over HTTP. Needs PHP 8 with pdo_sqlite on the machine
// (set PHP_BIN if `php` is not on PATH). Tests are skipped when PHP is absent.
import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { cpSync, existsSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const PHP = process.env.PHP_BIN || 'php'
const PORT = 8799
const BASE = `http://127.0.0.1:${PORT}`

function findPhp(): string | null {
  for (const candidate of [PHP, 'php']) {
    const probe = Bun.spawnSync([candidate, '-v'], { stdout: 'ignore', stderr: 'ignore' })
    if (probe.exitCode === 0) return candidate
  }
  return null
}

const php = findPhp()
const backendSrc = join(import.meta.dir, '..', 'backend')
let workDir = ''
let server: ReturnType<typeof Bun.spawn> | null = null

async function call(method: string, path: string, body?: unknown, token?: string) {
  const headers: Record<string, string> = {}
  if (body !== undefined) headers['content-type'] = 'application/json'
  if (token) headers.authorization = `Bearer ${token}`
  const response = await fetch(`${BASE}/api${path}`, { method, headers, body: body === undefined ? undefined : typeof body === 'string' ? body : JSON.stringify(body) })
  return { status: response.status, data: (await response.json().catch(() => null)) as any }
}

describe.skipIf(!php)('gallery backend (PHP + SQLite)', () => {
  beforeAll(async () => {
    workDir = mkdtempSync(join(tmpdir(), 'gallery-api-'))
    cpSync(backendSrc, workDir, {
      recursive: true,
      filter: (source) => !source.includes(`${join('backend', 'data')}`) || existsSync(source) === false || source.endsWith('.htaccess'),
    })
    rmSync(join(workDir, 'data', 'store.sqlite'), { force: true })
    server = Bun.spawn([php!, '-S', `127.0.0.1:${PORT}`, '-t', workDir, join(workDir, 'router.php')], { stdout: 'ignore', stderr: 'ignore' })
    for (let i = 0; i < 50; i++) {
      try {
        const res = await fetch(`${BASE}/api/health`)
        if (res.ok) return
      } catch {
        // server not ready yet
      }
      await Bun.sleep(100)
    }
    throw new Error('PHP server did not start')
  })

  afterAll(() => {
    server?.kill()
    if (workDir) rmSync(workDir, { recursive: true, force: true })
  })

  test('seed catalogue is served in Persian with prices and discounts', async () => {
    const { status, data } = await call('GET', '/products')
    expect(status).toBe(200)
    expect(data.products.length).toBe(11)
    const carafe = data.products.find((p: any) => p.slug === 'pour-over-carafe')
    expect(carafe.name).toBe('کاراف سرامیکی')
    expect(carafe.price).toBe(1850000)
    expect(carafe.discount).toBe(15)
    expect(carafe.details.length).toBeGreaterThan(0)
  })

  test('admin routes require a valid token', async () => {
    const created = await call('POST', '/products', { name: 'x', category: 'home', price: 1000, image: '/images/vase.jpg' })
    expect(created.status).toBe(401)
    const removed = await call('DELETE', '/products/pour-over-carafe')
    expect(removed.status).toBe(401)
    const badLogin = await call('POST', '/login', { password: 'wrong-password' })
    expect(badLogin.status).toBe(401)
    expect(badLogin.data.error).toBeString()
  })

  test('admin can add, discount, edit and delete a product', async () => {
    const login = await call('POST', '/login', { password: 'admin1234' })
    expect(login.status).toBe(200)
    const token: string = login.data.token

    const created = await call(
      'POST',
      '/products',
      { name: 'تابلو تست', slug: 'test-art', category: 'home', price: 1000000, discount: 25, image: '/images/vase.jpg', details: 'خط یک\nخط دو', featured: true },
      token,
    )
    expect(created.status).toBe(201)
    expect(created.data.product.slug).toBe('test-art')
    expect(created.data.product.price).toBe(1000000)
    expect(created.data.product.discount).toBe(25)
    expect(created.data.product.details).toEqual(['خط یک', 'خط دو'])

    const listed = await call('GET', '/products/test-art')
    expect(listed.status).toBe(200)
    expect(listed.data.product.featured).toBe(true)

    const updated = await call(
      'PUT',
      '/products/test-art',
      { name: 'تابلو تست ویرایش', category: 'home', price: 1200000, discount: 40, image: '/images/vase.jpg' },
      token,
    )
    expect(updated.status).toBe(200)
    expect(updated.data.product.price).toBe(1200000)
    expect(updated.data.product.discount).toBe(40)

    const removed = await call('DELETE', '/products/test-art', undefined, token)
    expect(removed.status).toBe(200)
    const missing = await call('GET', '/products/test-art')
    expect(missing.status).toBe(404)
  })

  test('invalid input is rejected with Persian JSON errors, never a server error', async () => {
    const token = (await call('POST', '/login', { password: 'admin1234' })).data.token
    const cases: unknown[] = [
      null,
      [],
      {},
      '{',
      { name: 'x', category: 'unknown', price: 1000, image: '/images/vase.jpg' },
      { name: 'x', category: 'home', price: -5, image: '/images/vase.jpg' },
      { name: 'x', category: 'home', price: 1000, discount: 99, image: '/images/vase.jpg' },
      { name: 'x', category: 'home', price: 1000, image: 'not-a-url' },
      { name: '', category: 'home', price: 1000, image: '/images/vase.jpg' },
    ]
    for (const body of cases) {
      const res = await call('POST', '/products', body, token)
      expect(res.status).toBeGreaterThanOrEqual(400)
      expect(res.status).toBeLessThan(500)
      expect(res.data.error).toBeString()
    }
    const missing = await call('GET', '/products/no-such-thing')
    expect(missing.status).toBe(404)
  })

  test('checkout accepts a valid order and rejects a malformed one', async () => {
    const ok = await call('POST', '/orders', { email: 'buyer@example.com', items: [{ id: 'linen-apron', quantity: 2 }] })
    expect(ok.status).toBe(200)
    expect(ok.data.reference).toMatch(/^YS-/)
    const bad = await call('POST', '/orders', { email: 'nope', items: [] })
    expect(bad.status).toBe(400)
    expect(bad.data.error).toBeString()
  })
})
