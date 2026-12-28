import { ButtonLink, Container, Reveal } from '../components/ui'
import { useI18n } from '../lib/i18n'

export function About() {
  const { c, lang } = useI18n()
  return (
    <Container className="pt-10 sm:pt-16">
      <div className="max-w-3xl">
        <p className="text-[14px] text-muted">{c.about.eyebrow}</p>
        <h1 className="font-display mt-3 text-balance text-[36px] leading-[1.3] sm:text-[54px]">{c.about.title}</h1>
      </div>
      <Reveal className="image-frame mt-12 aspect-[16/9] rounded-[32px] lg:aspect-[21/9]">
        <img src="/images/lookbook.jpg" alt={c.about.imageAlt} className="size-full object-cover" />
      </Reveal>
      <div className="mt-16 grid gap-12 lg:grid-cols-[1fr_2fr]">
        <Reveal>
          <p className={`font-display text-[26px] leading-[1.5] ${lang === 'en' ? 'font-normal' : ''}`}>{c.about.lead}</p>
        </Reveal>
        <Reveal delay={0.1} className="flex flex-col gap-5 text-[17px] leading-relaxed text-muted">
          {c.about.paragraphs.map((text) => (
            <p key={text}>{text}</p>
          ))}
          <ButtonLink to="/shop" className="mt-2 self-start">
            {c.about.cta}
          </ButtonLink>
        </Reveal>
      </div>
      <dl className="mt-20 grid gap-8 border-t border-line pt-10 sm:grid-cols-3 lg:gap-12">
        {c.about.stats.map(([label, value]) => (
          <div key={label}>
            <dt className="text-[14px] text-muted">{label}</dt>
            <dd className="font-display mt-2 text-[42px] leading-none lg:text-[54px]">{value}</dd>
          </div>
        ))}
      </dl>
    </Container>
  )
}
