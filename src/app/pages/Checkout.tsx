import { Check } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router'

import { finalPrice, FREE_SHIPPING_AT, SHIPPING_COST } from '../../data/products'
import { Button, ButtonLink, Container, inputClass } from '../components/ui'
import { money, useCart } from '../lib/cart'

function Field({ label, children, className }: { label: string; children: React.ReactNode; className?: string }) {
  return (
    <label className={className}>
      <span className="mb-1.5 block text-[13px] font-medium">{label}</span>
      {children}
    </label>
  )
}

export function Checkout() {
  const cart = useCart()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [state, setState] = useState<'idle' | 'sending' | 'error'>('idle')
  const [error, setError] = useState('')

  if (cart.items.length === 0) return <Navigate to="/shop" replace />

  const shipping = cart.subtotal >= FREE_SHIPPING_AT ? 0 : SHIPPING_COST
  const total = cart.subtotal + shipping

  async function submit(e: FormEvent) {
    e.preventDefault()
    setState('sending')
    try {
      const response = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ email, items: cart.items.map((i) => ({ id: i.slug, option: i.option, quantity: i.quantity })) }),
      })
      const body = (await response.json().catch(() => ({}))) as { reference?: string; error?: string }
      if (!response.ok || !body.reference) throw new Error(body.error ?? 'خطایی رخ داد. دوباره تلاش کنید.')
      const summary = { reference: body.reference, email, items: cart.items, total }
      cart.clear()
      navigate(`/order/${body.reference}`, { state: summary })
    } catch (err) {
      setState('error')
      setError(err instanceof Error ? err.message : 'خطایی رخ داد. دوباره تلاش کنید.')
    }
  }

  return (
    <Container className="pt-10 sm:pt-14">
      <h1 className="font-display text-[34px] sm:text-[46px]">تکمیل خرید</h1>
      <div className="mt-8 grid gap-12 lg:grid-cols-[1fr_420px] lg:gap-20">
        <form onSubmit={submit} className="flex flex-col gap-10">
          <section>
            <h2 className="text-[16px] font-medium">اطلاعات تماس</h2>
            <Field label="ایمیل" className="mt-4 block">
              <input type="email" required dir="ltr" className={`${inputClass} text-left`} value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
            </Field>
          </section>
          <p className="rounded-card border border-line bg-surface p-5 text-[14px] leading-relaxed text-muted">
            این پرداخت آزمایشی است. پولی دریافت نمی‌شود، سفارشی ثبت نمی‌شود و ایمیلی فرستاده نمی‌شود.
          </p>
          {state === 'error' && <p className="text-[14px] text-accent">{error}</p>}
          <Button type="submit" size="lg" loading={state === 'sending'} className="w-full sm:w-auto">
            تکمیل خرید آزمایشی
          </Button>
        </form>

        <aside className="lg:sticky lg:top-24 lg:self-start">
          <div className="rounded-card border border-line bg-surface p-6">
            <h2 className="text-[16px] font-medium">خلاصه‌ی سفارش</h2>
            <ul className="mt-4 divide-y divide-line">
              {cart.items.map((item) => (
                <li key={`${item.slug}-${item.option ?? ''}`} className="flex items-center gap-4 py-3">
                  <span className="image-frame relative size-16 shrink-0 rounded-[14px]">
                    <img src={item.product.image} alt="" className="size-full object-cover" />
                    <span className="round absolute -end-1.5 -top-1.5 grid min-w-5 place-items-center rounded-full bg-fg px-1.5 text-[11px] font-semibold tabular-nums text-bg">{new Intl.NumberFormat('fa-IR').format(item.quantity)}</span>
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[14px] font-medium">{item.product.name}</span>
                    {item.option && <span className="block text-[13px] text-muted">{item.option}</span>}
                  </span>
                  <span className="tabular-nums">{money(finalPrice(item.product) * item.quantity)}</span>
                </li>
              ))}
            </ul>
            <dl className="mt-4 flex flex-col gap-2 border-t border-line pt-4 text-[14.5px]">
              <div className="flex justify-between">
                <dt className="text-muted">جمع کالاها</dt>
                <dd className="tabular-nums">{money(cart.subtotal)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-muted">ارسال</dt>
                <dd className="tabular-nums">{shipping === 0 ? 'رایگان' : money(shipping)}</dd>
              </div>
              <div className="flex justify-between border-t border-line pt-3 text-[16px] font-medium">
                <dt>مجموع</dt>
                <dd className="tabular-nums">{money(total)}</dd>
              </div>
            </dl>
          </div>
        </aside>
      </div>
    </Container>
  )
}

export function OrderConfirmed() {
  const { state } = useLocation() as { state?: { reference: string; email: string; total: number } }
  return (
    <Container className="pt-16 sm:pt-24">
      <div className="mx-auto max-w-md text-center">
        <span className="round mx-auto grid size-14 place-items-center rounded-full bg-fg text-bg">
          <Check className="size-6" />
        </span>
        <h1 className="font-display mt-6 text-[32px] leading-[1.3] sm:text-[42px]">خرید آزمایشی کامل شد</h1>
        <p className="mt-4 text-[16px] leading-relaxed text-muted">
          {state ? (
            <>
              کد آزمایشی <span className="font-medium text-fg" dir="ltr">{state.reference}</span>. هیچ سفارشی ثبت نشد، پولی دریافت نشد و ایمیلی فرستاده نشد.
            </>
          ) : (
            'این یک رسید آزمایشی است. هیچ سفارشی ثبت نشد.'
          )}
        </p>
        <ButtonLink to="/shop" variant="secondary" className="mt-8">
          ادامه‌ی خرید
        </ButtonLink>
        <p className="mt-10 text-[13px] text-faint">
          سوالی دارید؟ <Link to="/about" className="underline underline-offset-4">به ما بنویسید</Link>
        </p>
      </div>
    </Container>
  )
}
