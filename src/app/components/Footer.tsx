import { ArrowLeft } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Link } from 'react-router'

import { Container, inputClass } from './ui'
import { Logo } from './Nav'

const columns = [
  {
    title: 'فروشگاه',
    links: [
      ['همه‌ی محصولات', '/shop'],
      ['سرامیک و سفال', '/shop?category=ceramics'],
      ['منسوجات', '/shop?category=textiles'],
      ['روشنایی', '/shop?category=lighting'],
      ['آشپزخانه', '/shop?category=kitchen'],
    ],
  },
  {
    title: 'راهنما',
    links: [
      ['ارسال سفارش', '/about'],
      ['بازگشت کالا', '/about'],
      ['راهنمای نگهداری', '/about'],
      ['تماس با ما', '/about'],
    ],
  },
  {
    title: 'گالری',
    links: [
      ['درباره ما', '/about'],
      ['مجله', '/about'],
      ['نمایندگان فروش', '/about'],
      ['همکاری عمده', '/about'],
    ],
  },
]

export function Footer() {
  const [email, setEmail] = useState('')
  const [state, setState] = useState<'idle' | 'sending' | 'done' | 'error'>('idle')

  async function submit(e: FormEvent) {
    e.preventDefault()
    setState('sending')
    try {
      const response = await fetch('/api/newsletter', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email }) })
      setState(response.ok ? 'done' : 'error')
    } catch {
      setState('error')
    }
  }

  return (
    <footer className="mt-24 border-t border-line">
      <Container className="py-16">
        <div className="grid gap-12 lg:grid-cols-[1.3fr_1fr]">
          <div className="max-w-md">
            <h2 className="font-display text-[28px] leading-[1.35]">نامه‌های گالری، ماهی یک بار</h2>
            <p className="mt-3 text-[15px] text-muted">این فرم آزمایشی است. نشانی‌ها ذخیره نمی‌شوند و ایمیلی فرستاده نمی‌شود.</p>
            {state === 'done' ? (
              <p className="mt-6 inline-flex h-12 items-center rounded-control bg-surface-2 px-5 text-[15px]">ثبت شد. هیچ اشتراکی ذخیره نشد.</p>
            ) : (
              <form onSubmit={submit} className="mt-6 flex gap-2">
                <label className="sr-only" htmlFor="newsletter">
                  ایمیل
                </label>
                <input id="newsletter" type="email" required dir="ltr" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@example.com" className={`${inputClass} text-left`} />
                <button type="submit" aria-label="عضویت" disabled={state === 'sending'} className="grid size-12 shrink-0 place-items-center rounded-control bg-fg text-bg transition-colors hover:bg-fg/90">
                  <ArrowLeft className="size-4" />
                </button>
              </form>
            )}
            {state === 'error' && <p className="mt-2 text-[13px] text-accent">ارسال نشد. ایمیل را بررسی کنید و دوباره تلاش کنید.</p>}
          </div>
          <div className="grid grid-cols-3 gap-6">
            {columns.map((col) => (
              <div key={col.title}>
                <p className="text-[13px] font-medium">{col.title}</p>
                <ul className="mt-4 flex flex-col gap-2.5">
                  {col.links.map(([label, to]) => (
                    <li key={label}>
                      <Link to={to} className="text-[14px] text-muted transition-colors hover:text-fg">
                        {label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
        <div className="mt-16 flex flex-col-reverse items-start justify-between gap-4 border-t border-line pt-6 sm:flex-row sm:items-center">
          <p className="text-[13px] text-faint">© {new Intl.DateTimeFormat('fa-IR', { year: 'numeric' }).format(new Date())} گالری. ساخته‌شده در دسته‌های کوچک.</p>
          <div className="flex items-center gap-4">
            <Link to="/admin" className="text-[13px] text-muted transition-colors hover:text-fg">
              ورود مدیر
            </Link>
            <Logo className="text-muted" />
          </div>
        </div>
      </Container>
    </footer>
  )
}
