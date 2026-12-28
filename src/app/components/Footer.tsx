import { ArrowLeft } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Link } from 'react-router'

import { useI18n } from '../lib/i18n'
import { Container, inputClass } from './ui'
import { Logo } from './Nav'

export function Footer() {
  const { c, lang } = useI18n()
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

  const year = lang === 'fa' ? new Intl.DateTimeFormat('fa-IR', { year: 'numeric' }).format(new Date()) : String(new Date().getFullYear())

  return (
    <footer className="mt-24 border-t border-line lg:mt-32">
      <Container className="py-16 lg:py-20">
        <div className="grid gap-12 lg:grid-cols-[1.3fr_1fr] lg:gap-16">
          <div className="max-w-md lg:max-w-lg">
            <h2 className="font-display text-[28px] leading-[1.35] lg:text-[32px]">{c.footer.heading}</h2>
            <p className="mt-3 text-[15px] text-muted">{c.footer.text}</p>
            {state === 'done' ? (
              <p className="mt-6 inline-flex h-12 items-center rounded-control bg-surface-2 px-5 text-[15px]">{c.footer.done}</p>
            ) : (
              <form onSubmit={submit} className="mt-6 flex gap-2">
                <label className="sr-only" htmlFor="newsletter">
                  {c.footer.email}
                </label>
                <input id="newsletter" type="email" required dir="ltr" value={email} onChange={(e) => setEmail(e.target.value)} placeholder={c.footer.placeholder} className={`${inputClass} text-left`} />
                <button type="submit" aria-label={c.footer.subscribe} disabled={state === 'sending'} className="grid size-12 shrink-0 place-items-center rounded-control bg-fg text-bg transition-colors hover:bg-fg/90">
                  <ArrowLeft className="size-4 rotate-180 rtl:rotate-0" />
                </button>
              </form>
            )}
            {state === 'error' && <p className="mt-2 text-[13px] text-accent">{c.footer.error}</p>}
          </div>
          <div className="grid grid-cols-3 gap-6 lg:gap-10">
            {c.footer.columns.map((col) => (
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
          <p className="text-[13px] text-faint">{c.footer.copyright(year)}</p>
          <div className="flex items-center gap-4">
            <Link to="/admin" className="text-[13px] text-muted transition-colors hover:text-fg">
              {c.footer.admin}
            </Link>
            <Logo className="text-muted" />
          </div>
        </div>
      </Container>
    </footer>
  )
}
