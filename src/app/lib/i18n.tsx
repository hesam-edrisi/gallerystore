import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'

export type Lang = 'fa' | 'en'
const KEY = 'gallery-lang'

const fa = {
  brand: 'گالری',
  nav: {
    links: [
      { to: '/shop', label: 'فروشگاه' },
      { to: '/shop?category=ceramics', label: 'سرامیک' },
      { to: '/shop?category=textiles', label: 'منسوجات' },
      { to: '/shop?category=lighting', label: 'روشنایی' },
      { to: '/about', label: 'درباره ما' },
    ],
    announcement: (amount: string) => `ارسال رایگان برای خریدهای بالای ${amount}`,
    menu: 'منو',
    close: 'بستن',
    bag: 'سبد خرید',
    bagAria: (count: string) => `سبد خرید، ${count} کالا`,
    about: 'درباره ما',
    themeToLight: 'روشن کردن حالت روز',
    themeToDark: 'روشن کردن حالت شب',
    themeTitleLight: 'حالت روشن',
    themeTitleDark: 'حالت تاریک',
    langAria: 'تغییر زبان به انگلیسی',
  },
  card: {
    add: 'افزودن به سبد خرید',
    added: 'به سبد اضافه شد',
  },
  cart: {
    title: 'سبد خرید شما',
    emptyTitle: 'هنوز چیزی اینجا نیست',
    emptyBody: 'انتخاب خوب کمی وقت می‌برد.',
    browse: 'دیدن محصولات',
    remaining: (amount: string) => `${amount} تا ارسال رایگان`,
    unlocked: 'ارسال رایگان فعال شد',
    decrease: 'کاهش',
    increase: 'افزایش',
    remove: 'حذف',
    subtotal: 'جمع کل',
    note: 'هزینه‌ی ارسال در مرحله‌ی پرداخت حساب می‌شود.',
    checkout: 'ادامه‌ی خرید',
    dialogAria: 'سبد خرید شما',
  },
  footer: {
    heading: 'نامه‌های گالری، ماهی یک بار',
    text: 'این فرم آزمایشی است. نشانی‌ها ذخیره نمی‌شوند و ایمیلی فرستاده نمی‌شود.',
    done: 'ثبت شد. هیچ اشتراکی ذخیره نشد.',
    email: 'ایمیل',
    placeholder: 'name@example.com',
    subscribe: 'عضویت',
    error: 'ارسال نشد. ایمیل را بررسی کنید و دوباره تلاش کنید.',
    columns: [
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
    ] as { title: string; links: [string, string][] }[],
    copyright: (year: string) => `© ${year} گالری. ساخته‌شده در دسته‌های کوچک.`,
    admin: 'ورود مدیر',
  },
  home: {
    eyebrow: 'مجموعه‌ی پاییز',
    line1: 'اشیایی برای',
    line2: 'صبح‌های ',
    accent: 'آرام',
    intro: 'سرامیک، کتان و نور؛ ساخته‌شده در دسته‌های کوچک به دست هنرمندانی که می‌شناسیم. چیزهایی که هرچه بیشتر نگه‌شان دارید، بهتر می‌شوند.',
    shopCta: 'دیدن مجموعه',
    studioCta: 'کارگاه ما',
    heroAlt: 'کاراف سرامیکی و ماگ‌ها روی پارچه‌ی کتان در نور صبح',
    newEyebrow: 'تازه‌ها',
    newTitle: 'تازه رسیده‌ها',
    viewAll: 'دیدن همه',
    editorialEyebrow: 'کارگاه',
    editorialTitle: 'آرام ساخته می‌شود، در اتاق‌هایی که شبیه خانه‌ی شماست',
    editorialBody:
      'هر قطعه با گفت‌وگو با هنرمندی شروع می‌شود که سال‌هاست با او کار می‌کنیم. کم می‌خریم، منصفانه می‌پردازیم و فقط چیزی را عرضه می‌کنیم که خودمان نگه می‌داریم.',
    editorialCta: 'آشنایی با گالری',
    editorialAlt: 'گوشه‌ای آفتابی با پتوی کتان و آباژور برنجی',
    bestEyebrow: 'محبوب از یک دلیل',
    bestTitle: 'پرفروش‌ها',
    bestCta: 'دیدن همه‌ی محصولات',
    promises: (freeAt: string) => [
      { title: `ارسال رایگان بالای ${freeAt}`, body: 'بسته‌بندی بازیافتی و ارسال بی‌آسیب به محیط.' },
      { title: '۳۰ روز ضمانت بازگشت', body: 'نظرتان عوض شد؟ بدون پرسش و پاسخ.' },
      { title: 'ساخت در دسته‌های کوچک', body: 'به دست هنرمندانی که نامشان را می‌دانیم.' },
    ],
  },
  shop: {
    eyebrow: 'فروشگاه',
    all: 'همه‌ی محصولات',
    category: 'دسته‌بندی',
    everything: 'همه',
    price: 'قیمت',
    priceOptions: [
      { key: '', label: 'هر قیمتی' },
      { key: '0-1000000', label: 'زیر ۱ میلیون تومان' },
      { key: '1000000-3000000', label: '۱ تا ۳ میلیون تومان' },
      { key: '3000000-', label: 'بالای ۳ میلیون تومان' },
    ],
    sort: 'ترتیب نمایش',
    sortOptions: [
      { key: 'featured', label: 'پیشنهاد گالری' },
      { key: 'new', label: 'جدیدترین' },
      { key: 'price-asc', label: 'قیمت، کم به زیاد' },
      { key: 'price-desc', label: 'قیمت، زیاد به کم' },
    ],
    filters: 'فیلترها',
    show: (count: string) => `نمایش ${count} محصول`,
    empty: 'در این محدوده چیزی نیست',
    clear: 'پاک کردن فیلترها',
  },
  product: {
    back: 'فروشگاه',
    loading: 'در حال بارگذاری…',
    views: ['روبه‌رو', 'جزئیات', 'بافت'],
    badgeLabels: { New: 'جدید', Bestseller: 'پرفروش', 'Low stock': 'موجودی کم' } as Record<string, string>,
    details: 'ویژگی‌ها',
    materials: 'جنس و نگهداری',
    shippingTitle: 'ارسال و بازگشت',
    shipping: (freeAt: string) => [`ارسال ۲ تا ۴ روز کاری از کارگاه. رایگان برای خریدهای بالای ${freeAt}.`, 'بازگشت کالا تا ۳۰ روز، در صورت سالم بودن وسیله.'],
    add: 'افزودن به سبد خرید',
    added: 'به سبد اضافه شد',
    addFor: (total: string) => `افزودن به سبد خرید — ${total}`,
    freeNote: (freeAt: string) => `ارسال رایگان بالای ${freeAt}. ۳۰ روز ضمانت بازگشت.`,
    save: (percent: string, amount: string) => `${percent}٪ تخفیف — ${amount} صرفه‌جویی`,
    related: 'شاید این‌ها را هم دوست داشته باشید',
    decrease: 'کاهش تعداد',
    increase: 'افزایش تعداد',
  },
  checkout: {
    title: 'تکمیل خرید',
    contact: 'اطلاعات تماس',
    email: 'ایمیل',
    demo: 'این پرداخت آزمایشی است. پولی دریافت نمی‌شود، سفارشی ثبت نمی‌شود و ایمیلی فرستاده نمی‌شود.',
    submit: 'تکمیل خرید آزمایشی',
    summary: 'خلاصه‌ی سفارش',
    subtotal: 'جمع کالاها',
    shipping: 'ارسال',
    free: 'رایگان',
    total: 'مجموع',
    confirmedTitle: 'خرید آزمایشی کامل شد',
    confirmedRef: (ref: string) => `کد آزمایشی ${ref}. هیچ سفارشی ثبت نشد، پولی دریافت نشد و ایمیلی فرستاده نشد.`,
    confirmedNoState: 'این یک رسید آزمایشی است. هیچ سفارشی ثبت نشد.',
    continue: 'ادامه‌ی خرید',
    questions: 'سوالی دارید؟',
    writeUs: 'به ما بنویسید',
    genericError: 'خطایی رخ داد. دوباره تلاش کنید.',
  },
  about: {
    eyebrow: 'کارگاه',
    title: 'گالری کوچکی برای چیزهایی که با دست ساخته می‌شوند و سال‌ها می‌مانند',
    imageAlt: 'گوشه‌ای آفتابی از کارگاه',
    lead: 'در سال ۱۳۹۸ با یک کوره، یک دار قالی و کلی حوصله شروع کردیم.',
    paragraphs: [
      'گالری از گوشه‌ی یک کارگاه سفال در لیسبون شروع شد؛ جایی که نمونه‌های درجه‌دو را به دوستان می‌فروختیم. همان‌طور رشد کرد که امیدواریم همه‌چیزِ این فروشگاه رشد کند: آرام، و چون مردم برمی‌گشتند.',
      'امروز با یازده هنرمند در پرتغال، ژاپن و شمال غرب اقیانوس آرام کار می‌کنیم. هر کارگاه را می‌بینیم، قیمت را با هم توافق می‌کنیم و هیچ‌وقت از کسی نمی‌خواهیم بیشتر از توانش کار کند.',
      'همه‌ی سفارش‌ها از کارگاه ما با بسته‌بندی بازیافتی ارسال می‌شوند. اگر چیزی رسید و درست نبود، به ما بگویید تا درستش کنیم.',
    ],
    cta: 'دیدن مجموعه',
    stats: [
      ['هنرمندان', '۱۱'],
      ['کشورها', '۳'],
      ['کالاهای برگشتی سال گذشته', '۰٫۸٪'],
    ] as [string, string][],
  },
  common: {
    currency: 'تومان',
    locale: 'fa-IR',
  },
}

const en: typeof fa = {
  brand: 'Gallery',
  nav: {
    links: [
      { to: '/shop', label: 'Shop' },
      { to: '/shop?category=ceramics', label: 'Ceramics' },
      { to: '/shop?category=textiles', label: 'Textiles' },
      { to: '/shop?category=lighting', label: 'Lighting' },
      { to: '/about', label: 'About' },
    ],
    announcement: (amount: string) => `Free shipping on orders over ${amount}`,
    menu: 'Menu',
    close: 'Close',
    bag: 'Bag',
    bagAria: (count: string) => `Bag, ${count} items`,
    about: 'About',
    themeToLight: 'Switch to light mode',
    themeToDark: 'Switch to dark mode',
    themeTitleLight: 'Light mode',
    themeTitleDark: 'Dark mode',
    langAria: 'Switch language to Persian',
  },
  card: {
    add: 'Add to bag',
    added: 'Added to bag',
  },
  cart: {
    title: 'Your bag',
    emptyTitle: 'Nothing here yet',
    emptyBody: 'Good things take a moment to choose.',
    browse: 'Browse the shop',
    remaining: (amount: string) => `${amount} away from free shipping`,
    unlocked: 'Free shipping unlocked',
    decrease: 'Decrease',
    increase: 'Increase',
    remove: 'Remove',
    subtotal: 'Subtotal',
    note: 'Shipping is calculated at checkout.',
    checkout: 'Checkout',
    dialogAria: 'Your bag',
  },
  footer: {
    heading: 'Letters from the studio, once a month',
    text: 'This demo form does not save addresses or send email.',
    done: 'Demo complete. No subscription was saved.',
    email: 'Email',
    placeholder: 'you@example.com',
    subscribe: 'Subscribe',
    error: 'Could not submit. Check your email and try again.',
    columns: [
      {
        title: 'Shop',
        links: [
          ['All products', '/shop'],
          ['Ceramics', '/shop?category=ceramics'],
          ['Textiles', '/shop?category=textiles'],
          ['Lighting', '/shop?category=lighting'],
          ['Kitchen', '/shop?category=kitchen'],
        ],
      },
      {
        title: 'Help',
        links: [
          ['Shipping', '/about'],
          ['Returns', '/about'],
          ['Care guides', '/about'],
          ['Contact', '/about'],
        ],
      },
      {
        title: 'Gallery',
        links: [
          ['About', '/about'],
          ['Journal', '/about'],
          ['Stockists', '/about'],
          ['Wholesale', '/about'],
        ],
      },
    ],
    copyright: (year: string) => `© ${year} Gallery. Made in small batches.`,
    admin: 'Admin login',
  },
  home: {
    eyebrow: 'Autumn collection',
    line1: 'Objects for',
    line2: 'slow ',
    accent: 'mornings',
    intro: 'Ceramics, linen and light, made in small batches by people we know. Things that get better the longer you keep them.',
    shopCta: 'Shop the collection',
    studioCta: 'Our studio',
    heroAlt: 'Ceramic carafe and mugs on a linen cloth in morning light',
    newEyebrow: 'Just in',
    newTitle: 'New arrivals',
    viewAll: 'View all',
    editorialEyebrow: 'The studio',
    editorialTitle: 'Made slowly, in rooms that look a lot like yours',
    editorialBody: 'Every piece starts as a conversation with a maker we have worked with for years. We buy small, we pay fairly, and we only stock what we would keep ourselves.',
    editorialCta: 'About the gallery',
    editorialAlt: 'A sunlit corner with a linen throw and brass lamp',
    bestEyebrow: 'Loved for a reason',
    bestTitle: 'Bestsellers',
    bestCta: 'Shop everything',
    promises: (freeAt: string) => [
      { title: `Free shipping over ${freeAt}`, body: 'Carbon-neutral, in recycled packaging.' },
      { title: '30 day returns', body: 'Change your mind, no questions asked.' },
      { title: 'Made in small batches', body: 'By makers we know by name.' },
    ],
  },
  shop: {
    eyebrow: 'Shop',
    all: 'All products',
    category: 'Category',
    everything: 'Everything',
    price: 'Price',
    priceOptions: [
      { key: '', label: 'Any price' },
      { key: '0-1000000', label: 'Under 1M Toman' },
      { key: '1000000-3000000', label: '1M to 3M Toman' },
      { key: '3000000-', label: 'Over 3M Toman' },
    ],
    sort: 'Sort',
    sortOptions: [
      { key: 'featured', label: 'Featured' },
      { key: 'new', label: 'Newest' },
      { key: 'price-asc', label: 'Price, low to high' },
      { key: 'price-desc', label: 'Price, high to low' },
    ],
    filters: 'Filters',
    show: (count: string) => `Show ${count} products`,
    empty: 'Nothing in this range yet',
    clear: 'Clear filters',
  },
  product: {
    back: 'Shop',
    loading: 'Loading…',
    views: ['Front', 'Detail', 'Texture'],
    badgeLabels: { New: 'New', Bestseller: 'Bestseller', 'Low stock': 'Low stock' },
    details: 'Details',
    materials: 'Materials and care',
    shippingTitle: 'Shipping and returns',
    shipping: (freeAt: string) => [`Ships in 2 to 4 days from our studio. Free over ${freeAt}.`, 'Returns accepted within 30 days in original condition.'],
    add: 'Add to bag',
    added: 'Added to bag',
    addFor: (total: string) => `Add to bag for ${total}`,
    freeNote: (freeAt: string) => `Free shipping over ${freeAt}. 30 day returns.`,
    save: (percent: string, amount: string) => `${percent}% off — save ${amount}`,
    related: 'You may also like',
    decrease: 'Decrease quantity',
    increase: 'Increase quantity',
  },
  checkout: {
    title: 'Checkout',
    contact: 'Contact',
    email: 'Email',
    demo: 'Demo checkout. No payment is taken, no order is saved and no email is sent.',
    submit: 'Try demo checkout',
    summary: 'Order summary',
    subtotal: 'Subtotal',
    shipping: 'Shipping',
    free: 'Free',
    total: 'Total',
    confirmedTitle: 'Demo complete',
    confirmedRef: (ref: string) => `Demo reference ${ref}. No order was placed, payment taken or email sent.`,
    confirmedNoState: 'This is a demo receipt. No order was placed.',
    continue: 'Continue shopping',
    questions: 'Questions?',
    writeUs: 'Write to us',
    genericError: 'Something went wrong. Try again.',
  },
  about: {
    eyebrow: 'The studio',
    title: 'A small gallery for things made by hand and kept for years',
    imageAlt: 'A sunlit corner of the studio',
    lead: 'We started in 2019 with a kiln, a loom and a lot of patience.',
    paragraphs: [
      'The gallery began as a corner of a ceramics studio in Lisbon, selling seconds to friends. It grew the way we hope everything we sell grows: slowly, and because people kept coming back.',
      'Today we work with eleven makers across Portugal, Japan and the Pacific Northwest. We visit every workshop, we agree prices together, and we never ask anyone to make more than they want to.',
      'Everything ships from our studio in recycled packaging. If something arrives and is not right, tell us and we will fix it.',
    ],
    cta: 'Shop the collection',
    stats: [
      ['Makers', '11'],
      ['Countries', '3'],
      ['Pieces returned last year', '0.8%'],
    ] as [string, string][],
  },
  common: {
    currency: 'Toman',
    locale: 'en-US',
  },
}

export const copy = { fa, en }

interface I18nState {
  lang: Lang
  dir: 'rtl' | 'ltr'
  c: typeof fa
  setLang: (lang: Lang) => void
  toggle: () => void
}

const I18nContext = createContext<I18nState | null>(null)

export function LangProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(() => {
    const attr = document.documentElement.lang
    return attr === 'en' ? 'en' : 'fa'
  })

  useEffect(() => {
    const dir = lang === 'fa' ? 'rtl' : 'ltr'
    document.documentElement.lang = lang
    document.documentElement.dir = dir
    document.title = lang === 'fa' ? 'گالری | اشیای دست‌ساز' : 'Gallery | Handmade objects'
    try {
      localStorage.setItem(KEY, lang)
    } catch {
      // storage may be blocked; the direction attribute still works
    }
  }, [lang])

  const setLang = useCallback((next: Lang) => setLangState(next), [])
  const toggle = useCallback(() => setLangState((l) => (l === 'fa' ? 'en' : 'fa')), [])
  const value = useMemo<I18nState>(
    () => ({ lang, dir: lang === 'fa' ? 'rtl' : 'ltr', c: copy[lang], setLang, toggle }),
    [lang, setLang, toggle],
  )

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>
}

export function useI18n(): I18nState {
  const ctx = useContext(I18nContext)
  if (!ctx) throw new Error('useI18n outside LangProvider')
  return ctx
}
