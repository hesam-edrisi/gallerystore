import { motion } from 'motion/react'
import { ArrowLeft, Leaf, RefreshCcw, Truck } from 'lucide-react'
import { Link } from 'react-router'

import { categories, finalPrice, FREE_SHIPPING_AT } from '../../data/products'
import { ProductCard } from '../components/ProductCard'
import { ButtonLink, Container, Reveal, SectionTitle } from '../components/ui'
import { money } from '../lib/cart'
import { useCatalog } from '../lib/catalog'
import { useI18n } from '../lib/i18n'

const ease = [0.22, 1, 0.36, 1] as const
const forwardArrow = 'rotate-180 rtl:rotate-0'

export function Home() {
  const catalog = useCatalog()
  const { c, lang } = useI18n()
  const hero = catalog.bySlug('pour-over-carafe') ?? catalog.featured[0] ?? catalog.products[0]
  const promises = c.home.promises(money(FREE_SHIPPING_AT, lang))
  const promiseIcons = [Truck, RefreshCcw, Leaf]

  return (
    <>
      {/* Hero */}
      <section className="pt-10 sm:pt-16 lg:pt-20 2xl:pt-24">
        <Container>
          <div className="grid items-center gap-10 lg:grid-cols-[1.02fr_0.98fr] lg:gap-14 xl:gap-20 2xl:gap-24">
            <div className="pb-4 lg:pb-8">
              <motion.p initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, ease }} className="text-[14px] text-muted">
                {c.home.eyebrow}
              </motion.p>
              <h1 className="font-display mt-4 text-[46px] leading-[1.25] sm:text-[64px] lg:text-[74px] lg:leading-[1.2] xl:text-[84px] 2xl:text-[94px]">
                {[c.home.line1, c.home.line2].map((line, i) => (
                  <span key={i} className="block overflow-hidden pb-[0.18em] -mb-[0.18em]">
                    <motion.span className="block" initial={{ y: '100%' }} animate={{ y: 0 }} transition={{ duration: 0.9, delay: 0.1 + i * 0.12, ease }}>
                      {i === 1 ? (
                        <>
                          {line}
                          <em className="not-italic text-accent">{c.home.accent}</em>
                        </>
                      ) : (
                        line
                      )}
                    </motion.span>
                  </span>
                ))}
              </h1>
              <motion.p initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, delay: 0.45, ease }} className="mt-6 max-w-md text-[17px] leading-relaxed text-muted lg:max-w-lg lg:text-[18px]">
                {c.home.intro}
              </motion.p>
              <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, delay: 0.55, ease }} className="mt-8 flex flex-col gap-3 sm:flex-row lg:mt-10 lg:gap-4">
                <ButtonLink to="/shop" size="lg" className="w-full sm:w-auto">
                  {c.home.shopCta}
                  <ArrowLeft className={forwardArrow} />
                </ButtonLink>
                <ButtonLink to="/about" size="lg" variant="secondary" className="w-full sm:w-auto">
                  {c.home.studioCta}
                </ButtonLink>
              </motion.div>
              <motion.dl
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.7, delay: 0.65, ease }}
                className="mt-12 hidden max-w-lg grid-cols-3 gap-6 border-t border-line pt-7 lg:grid"
              >
                {c.about.stats.map(([label, value]) => (
                  <div key={label}>
                    <dt className="text-[13px] text-muted">{label}</dt>
                    <dd className="font-display mt-1.5 text-[30px] leading-none tabular-nums">{value}</dd>
                  </div>
                ))}
              </motion.dl>
            </div>
            <motion.div
              initial={{ opacity: 0, scale: 0.97, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              transition={{ duration: 1.1, delay: 0.2, ease }}
              className="image-frame relative aspect-[4/3] rounded-[32px] lg:aspect-[6/7] lg:rounded-[36px]"
            >
              <img src="/images/hero.jpg" alt={c.home.heroAlt} className="size-full object-cover" fetchPriority="high" />
              {hero && (
                <Link
                  to={`/product/${hero.slug}`}
                  className="absolute bottom-4 start-4 flex items-center gap-3 rounded-[16px] bg-surface/90 py-2 ps-2 pe-4 text-[13px] shadow-soft backdrop-blur transition-colors hover:bg-surface lg:bottom-6 lg:start-6 lg:gap-3.5 lg:rounded-[20px] lg:py-3 lg:ps-3 lg:pe-5 lg:text-[14px]"
                >
                  <span className="image-frame size-10 rounded-[12px] lg:size-12 lg:rounded-[14px]">
                    <img src={hero.image} alt="" className="size-full object-cover" />
                  </span>
                  <span>
                    <span className="block font-medium">{hero.name}</span>
                    <span className="flex items-center gap-2 text-muted">
                      {money(finalPrice(hero), lang)}
                      {hero.discount > 0 && <s className="text-faint">{money(hero.price, lang)}</s>}
                    </span>
                  </span>
                  <ArrowLeft className={`size-4 text-muted ${forwardArrow}`} />
                </Link>
              )}
            </motion.div>
          </div>
        </Container>
      </section>

      {/* New arrivals */}
      <section className="pt-24 sm:pt-32">
        <Container>
          <Reveal>
            <SectionTitle
              eyebrow={c.home.newEyebrow}
              title={c.home.newTitle}
              action={
                <Link to="/shop" className="hidden items-center gap-1.5 text-[14px] text-muted transition-colors hover:text-fg sm:inline-flex">
                  {c.home.viewAll}
                  <ArrowLeft className={`size-4 ${forwardArrow}`} />
                </Link>
              }
            />
          </Reveal>
          <div className="mt-10 grid grid-cols-2 gap-x-4 gap-y-10 lg:mt-12 lg:grid-cols-4 lg:gap-x-6 lg:gap-y-14 xl:gap-x-8">
            {catalog.newArrivals.map((p, i) => (
              <ProductCard key={p.slug} product={p} index={i} priority={i < 2} />
            ))}
          </div>
        </Container>
      </section>

      {/* Categories */}
      <section className="pt-24 sm:pt-32">
        <Container>
          <div className="grid gap-4 md:grid-cols-3 lg:gap-6 xl:gap-8">
            {categories.map((cat, i) => {
              const label = lang === 'en' ? cat.labelEn : cat.label
              const blurb = lang === 'en' ? cat.blurbEn : cat.blurb
              return (
                <Reveal key={cat.key} delay={i * 0.08} className={i === 1 ? 'lg:mt-12' : undefined}>
                  <Link to={`/shop?category=${cat.key}`} className="group image-frame relative block aspect-[4/5] rounded-image lg:aspect-square">
                    <img src={cat.image} alt={label} className="size-full object-cover transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.04]" />
                    <div className="absolute inset-x-4 bottom-4 flex items-end justify-between gap-3 rounded-[18px] bg-surface/90 p-4 backdrop-blur lg:inset-x-5 lg:bottom-5 lg:rounded-[20px] lg:p-5">
                      <div>
                        <p className="font-display text-[24px] leading-none lg:text-[28px]">{label}</p>
                        <p className="mt-1.5 text-[13px] text-muted lg:text-[14px]">{blurb}</p>
                      </div>
                      <span className="grid size-10 shrink-0 place-items-center rounded-[12px] bg-fg text-bg transition-transform group-hover:-translate-x-0.5 rtl:group-hover:-translate-x-0.5 ltr:group-hover:translate-x-0.5 lg:size-11 lg:rounded-[14px]">
                        <ArrowLeft className={`size-4 ${forwardArrow}`} />
                      </span>
                    </div>
                  </Link>
                </Reveal>
              )
            })}
          </div>
        </Container>
      </section>

      {/* Editorial */}
      <section className="pt-24 sm:pt-32">
        <Container>
          <div className="grid items-center gap-10 rounded-[32px] bg-surface-2/60 p-5 sm:p-8 lg:grid-cols-2 lg:gap-16 lg:p-12 xl:gap-20 xl:p-16">
            <Reveal className="image-frame aspect-[4/3] rounded-image lg:aspect-[5/4]">
              <img src="/images/lookbook.jpg" alt={c.home.editorialAlt} className="size-full object-cover" loading="lazy" />
            </Reveal>
            <Reveal delay={0.1} className="lg:ps-6 xl:ps-10">
              <p className="text-[14px] text-muted">{c.home.editorialEyebrow}</p>
              <h2 className="font-display mt-3 text-balance text-[32px] leading-[1.35] sm:text-[42px] xl:text-[46px]">{c.home.editorialTitle}</h2>
              <p className="mt-5 text-pretty text-[16px] leading-relaxed text-muted">{c.home.editorialBody}</p>
              <ButtonLink to="/about" variant="secondary" className="mt-8">
                {c.home.editorialCta}
              </ButtonLink>
            </Reveal>
          </div>
        </Container>
      </section>

      {/* Bestsellers */}
      <section className="pt-24 sm:pt-32">
        <Container>
          <Reveal>
            <SectionTitle eyebrow={c.home.bestEyebrow} title={c.home.bestTitle} />
          </Reveal>
          <div className="mt-10 grid grid-cols-2 gap-x-4 gap-y-10 lg:mt-12 lg:grid-cols-3 lg:gap-x-6 lg:gap-y-14 xl:gap-x-8">
            {catalog.featured.slice(0, 6).map((p, i) => (
              <ProductCard key={p.slug} product={p} index={i} />
            ))}
          </div>
          <div className="mt-12 flex justify-center">
            <ButtonLink to="/shop" variant="secondary" size="lg">
              {c.home.bestCta}
            </ButtonLink>
          </div>
        </Container>
      </section>

      {/* Promises */}
      <section className="pt-24 sm:pt-32">
        <Container>
          <ul className="grid gap-6 border-y border-line py-10 sm:grid-cols-3 lg:gap-10 lg:py-12">
            {promises.map(({ title, body }, i) => {
              const Icon = promiseIcons[i]
              return (
                <Reveal key={title} delay={i * 0.08}>
                  <li className="flex items-start gap-4 sm:border-s sm:border-line sm:ps-6 sm:first:border-s-0 sm:first:ps-0 lg:gap-5 lg:ps-8">
                    <span className="grid size-11 shrink-0 place-items-center rounded-[14px] bg-surface-2 text-fg">
                      <Icon className="size-4.5" />
                    </span>
                    <div>
                      <p className="text-[15px] font-medium">{title}</p>
                      <p className="mt-0.5 text-[14px] text-muted">{body}</p>
                    </div>
                  </li>
                </Reveal>
              )
            })}
          </ul>
        </Container>
      </section>
    </>
  )
}
