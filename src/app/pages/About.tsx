import { ButtonLink, Container, Reveal } from '../components/ui'

export function About() {
  return (
    <Container className="pt-10 sm:pt-16">
      <div className="max-w-3xl">
        <p className="text-[14px] text-muted">کارگاه</p>
        <h1 className="font-display mt-3 text-balance text-[36px] leading-[1.3] sm:text-[54px]">گالری کوچکی برای چیزهایی که با دست ساخته می‌شوند و سال‌ها می‌مانند</h1>
      </div>
      <Reveal className="image-frame mt-12 aspect-[16/9] rounded-[32px]">
        <img src="/images/lookbook.jpg" alt="گوشه‌ای آفتابی از کارگاه" className="size-full object-cover" />
      </Reveal>
      <div className="mt-16 grid gap-12 lg:grid-cols-[1fr_2fr]">
        <Reveal>
          <p className="font-display text-[26px] leading-[1.5]">در سال ۱۳۹۸ با یک کوره، یک دار قالی و کلی حوصله شروع کردیم.</p>
        </Reveal>
        <Reveal delay={0.1} className="flex flex-col gap-5 text-[17px] leading-relaxed text-muted">
          <p>
            گالری از گوشه‌ی یک کارگاه سفال در لیسبون شروع شد؛ جایی که نمونه‌های درجه‌دو را به دوستان می‌فروختیم. همان‌طور رشد کرد که امیدواریم همه‌چیزِ این فروشگاه رشد کند: آرام، و چون مردم برمی‌گشتند.
          </p>
          <p>
            امروز با یازده هنرمند در پرتغال، ژاپن و شمال غرب اقیانوس آرام کار می‌کنیم. هر کارگاه را می‌بینیم، قیمت را با هم توافق می‌کنیم و هیچ‌وقت از کسی نمی‌خواهیم بیشتر از توانش کار کند.
          </p>
          <p>
            همه‌ی سفارش‌ها از کارگاه ما با بسته‌بندی بازیافتی ارسال می‌شوند. اگر چیزی رسید و درست نبود، به ما بگویید تا درستش کنیم.
          </p>
          <ButtonLink to="/shop" className="mt-2 self-start">
            دیدن مجموعه
          </ButtonLink>
        </Reveal>
      </div>
      <dl className="mt-20 grid gap-8 border-t border-line pt-10 sm:grid-cols-3">
        {[
          ['هنرمندان', '۱۱'],
          ['کشورها', '۳'],
          ['کالاهای برگشتی سال گذشته', '۰٫۸٪'],
        ].map(([label, value]) => (
          <div key={label}>
            <dt className="text-[14px] text-muted">{label}</dt>
            <dd className="font-display mt-2 text-[42px] leading-none">{value}</dd>
          </div>
        ))}
      </dl>
    </Container>
  )
}
