import { AnimatePresence, motion } from 'motion/react'
import { Globe, Menu, Moon, ShoppingBag, Sun, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router'

import { FREE_SHIPPING_AT } from '../../data/products'
import { money, useCart } from '../lib/cart'
import { cx } from '../lib/cx'
import { useI18n } from '../lib/i18n'
import { useTheme } from '../lib/theme'

export function Logo({ className }: { className?: string }) {
  const { c } = useI18n()
  return (
    <Link to="/" className={cx('inline-flex items-center gap-2', className)}>
      <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" aria-hidden>
        <path d="M9 4c0 4-3 5-3 10a6 6 0 0 0 12 0c0-5-3-6-3-10z" />
      </svg>
      <span className="font-display text-[24px] leading-none xl:text-[26px]">{c.brand}</span>
    </Link>
  )
}

export function ThemeToggle({ className }: { className?: string }) {
  const { theme, toggle } = useTheme()
  const { c } = useI18n()
  return (
    <button
      type="button"
      aria-label={theme === 'dark' ? c.nav.themeToLight : c.nav.themeToDark}
      title={theme === 'dark' ? c.nav.themeTitleLight : c.nav.themeTitleDark}
      onClick={toggle}
      className={cx('grid size-10 place-items-center rounded-control transition-colors hover:bg-surface-2', className)}
    >
      {theme === 'dark' ? <Sun className="size-5" /> : <Moon className="size-5" />}
    </button>
  )
}

/** Persian / English switch in the header. */
export function LanguageToggle({ className }: { className?: string }) {
  const { lang, toggle, c } = useI18n()
  return (
    <button
      type="button"
      aria-label={c.nav.langAria}
      title={c.nav.langAria}
      onClick={toggle}
      className={cx('inline-flex h-10 items-center gap-1.5 rounded-control px-2.5 text-[13px] font-medium text-fg transition-colors hover:bg-surface-2', className)}
    >
      <Globe className="size-4" />
      <span>{lang === 'fa' ? 'EN' : 'فا'}</span>
    </button>
  )
}

export function Nav() {
  const cart = useCart()
  const { c, lang } = useI18n()
  const [open, setOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const location = useLocation()

  useEffect(() => setOpen(false), [location])
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return (
    <>
      <div className="flex h-9 items-center justify-center bg-fg px-4 text-center text-[12.5px] text-bg">{c.nav.announcement(money(FREE_SHIPPING_AT, lang))}</div>
      <header className={cx('sticky top-0 z-40 transition-[background-color,box-shadow,border-color] duration-300', scrolled ? 'border-b border-line bg-bg/85 backdrop-blur-xl' : 'bg-bg')}>
        <div className="mx-auto grid h-16 max-w-[1280px] grid-cols-[1fr_auto_1fr] items-center px-5 sm:px-8 xl:h-[72px] xl:max-w-[1360px] xl:px-10 2xl:max-w-[1440px] 2xl:px-12">
          <nav className="hidden items-center gap-1 lg:flex xl:gap-1.5">
            {c.nav.links.map((l) => (
              <NavLink
                key={l.to}
                to={l.to}
                className={({ isActive }) =>
                  cx(
                    'inline-flex h-10 items-center rounded-[12px] px-3 text-[14px] transition-colors hover:bg-surface-2 xl:px-4 xl:text-[15px]',
                    isActive && l.to === location.pathname + location.search ? 'bg-surface-2 text-fg' : 'text-muted hover:text-fg',
                  )
                }
              >
                {l.label}
              </NavLink>
            ))}
          </nav>
          <button type="button" aria-label={c.nav.menu} onClick={() => setOpen(true)} className="grid size-10 place-items-center rounded-control lg:hidden">
            <Menu className="size-5" />
          </button>

          <Logo />

          <div className="flex items-center justify-end gap-0.5">
            <LanguageToggle />
            <ThemeToggle />
            <button
              type="button"
              aria-label={c.nav.bagAria(new Intl.NumberFormat(c.common.locale).format(cart.count))}
              onClick={() => cart.setOpen(true)}
              className="relative inline-flex h-10 items-center gap-2 rounded-control px-3 text-[14px] transition-colors hover:bg-surface-2"
            >
              <ShoppingBag className="size-5" />
              <span className="hidden sm:inline">{c.nav.bag}</span>
              <AnimatePresence>
                {cart.count > 0 && (
                  <motion.span
                    key={cart.count}
                    initial={{ scale: 0.6, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    exit={{ scale: 0.6, opacity: 0 }}
                    className="round grid min-w-5 place-items-center rounded-full bg-fg px-1.5 text-[11px] font-semibold tabular-nums text-bg"
                  >
                    {new Intl.NumberFormat(c.common.locale).format(cart.count)}
                  </motion.span>
                )}
              </AnimatePresence>
            </button>
          </div>
        </div>
      </header>

      <AnimatePresence>
        {open && (
          <motion.div className="fixed inset-0 z-50 bg-fg/30 lg:hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setOpen(false)}>
            <motion.nav
              initial={{ x: 24, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              exit={{ x: 24, opacity: 0 }}
              transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
              className="absolute inset-y-2 end-2 flex w-[300px] flex-col rounded-dialog bg-bg p-5 shadow-drawer"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between">
                <Logo />
                <button type="button" aria-label={c.nav.close} onClick={() => setOpen(false)} className="grid size-10 place-items-center rounded-control hover:bg-surface-2">
                  <X className="size-5" />
                </button>
              </div>
              <ul className="mt-8 flex flex-col gap-1">
                {c.nav.links.map((l) => (
                  <li key={l.to}>
                    <Link to={l.to} className="flex h-12 items-center rounded-control px-3 font-display text-[24px] hover:bg-surface-2">
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </motion.nav>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}
