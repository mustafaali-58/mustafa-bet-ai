// İşte geliştirilen uygulamalar genel olarak tanıtılır: şirkete ait veri,
// makine, dosya ya da süreç ayrıntısı yazılmaz.
export const projects = [
  {
    id: 1,
    slug: 'dty-kontrol',
    title: {
      tr: 'DTY Kontrol',
      en: 'DTY Kontrol'
    },
    description: {
      tr: 'Tekstil iplik üretiminde makine kayıtlarını, kalite tablosunu ve vardiya verilerini her gün karşılaştırıp tutarsızlıkları işaretleyen kontrol uygulaması. Hataları rapora girmeden yakalamayı ve elle kontrol süresini kısaltmayı hedefler.',
      en: 'A daily control app for textile yarn production that cross-checks machine records, the quality table and shift data, and flags mismatches. It aims to catch errors before they reach reports and to cut manual checking time.'
    },
    tags: ['Veri Doğrulama', 'Excel', 'Otomasyon'],
    category: 'automation',
    image: null,
    liveUrl: null,
    githubUrl: null,
    featured: true
  },
  {
    id: 2,
    slug: 'uptime-sunum-olusturucu',
    title: {
      tr: 'Uptime Sunum Oluşturucu',
      en: 'Uptime Presentation Builder'
    },
    description: {
      tr: 'Haftalık üretim ve performans verilerini Excel kaynaklarından okuyup haftalık uptime sunumunu PowerPoint olarak kendiliğinden hazırlayan araç.',
      en: 'A tool that reads weekly production and performance data from Excel sources and builds the weekly uptime presentation in PowerPoint automatically.'
    },
    tags: ['Excel', 'PowerPoint', 'Raporlama'],
    category: 'automation',
    image: null,
    liveUrl: null,
    githubUrl: null,
    featured: true
  },
  {
    id: 3,
    slug: 'vardiya-raporlari',
    title: {
      tr: 'Vardiya Raporları Analizi',
      en: 'Shift Report Analysis'
    },
    description: {
      tr: 'Günlük vardiya teslim raporlarını telefondan inceleyip gereken alanları düzenli bir Excel tablosuna aktaran sistem.',
      en: 'A system for reviewing daily shift handover reports on the phone and exporting the needed fields into a structured Excel sheet.'
    },
    tags: ['Mobil', 'Excel', 'Raporlama'],
    category: 'automation',
    image: null,
    liveUrl: null,
    githubUrl: null,
    featured: true
  },
  {
    id: 4,
    slug: 'portfolio-site',
    title: {
      tr: 'Kişisel Portfolyo',
      en: 'Personal Portfolio'
    },
    description: {
      tr: 'Next.js ve çoklu dil desteğiyle geliştirilmiş modern, performanslı kişisel web sitesi.',
      en: 'A modern, high-performance personal website built with Next.js and multilingual support.'
    },
    tags: ['Next.js', 'CSS', 'i18n', 'MDX'],
    category: 'web',
    image: '/images/projects/portfolio-site.png',
    liveUrl: 'https://mustafaalisolmazgul.com.tr',
    githubUrl: null,
    featured: false
  }
];

export const categories = [
  { id: 'all', label: { tr: 'Tümü', en: 'All' } },
  { id: 'automation', label: { tr: 'İş Otomasyonu', en: 'Work Automation' } },
  { id: 'web', label: { tr: 'Web', en: 'Web' } },
  { id: 'ai', label: { tr: 'Yapay Zeka', en: 'AI' } },
  { id: 'mobile', label: { tr: 'Mobil', en: 'Mobile' } }
];
