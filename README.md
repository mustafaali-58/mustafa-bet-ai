This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `src/app/[locale]/page.js`. The page auto-updates as you edit the file.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.

## Ortam Değişkenleri

| Değişken | Zorunlu | Açıklama |
| --- | --- | --- |
| `GEMINI_API_KEY` | Sohbet botu için | `/api/chat` ve blog üretim betiği kullanır. |
| `OPENAI_API_KEY` | Hayır | Blog üretim betiğinde Gemini başarısız olursa yedek. |
| `RESEND_API_KEY` | Bülten için | Onay e-postasını gönderir ve onaylanan aboneleri Resend kişi listesine kaydeder. Anahtarın tam erişimli olması gerekir (yalnızca gönderim yetkili anahtar kişi ekleyemez). |
| `RESEND_SEGMENT_ID` | Hayır | Tanımlıysa onaylanan aboneler bu Resend segmentine eklenir. |
| `NEWSLETTER_SECRET` | Hayır | Onay bağlantılarını imzalayan sır. Tanımlı değilse `RESEND_API_KEY` kullanılır. |
| `CONTACT_TO_EMAIL` | Hayır | İletişim formundan gelen mesajların iletileceği adres. Tanımlı değilse sitede yayımlanan iletişim adresi kullanılır. Form da `RESEND_API_KEY` ile gönderir. |
| `SITE_URL` | Hayır | Onay bağlantılarının kök adresi. Varsayılan: `https://mustafaalisolmazgul.com.tr`. |
| `GEMINI_API_BASE` | Hayır | Yalnızca denemeler için: sohbet ve blog isteklerini sahte bir Gemini sunucusuna yönlendirir. |
| `BLOB_READ_WRITE_TOKEN` | Ziyaretçi defteri için | Notların saklandığı Vercel Blob deposunun anahtarı. Depo Vercel'de projeye bağlanınca kendiliğinden tanımlanır. |
| `GUESTBOOK_ADMIN_KEY` | Ziyaretçi defteri yönetimi için | `/api/guestbook/admin` sayfasının giriş anahtarı. Uzun ve rastgele olmalıdır. |
| `GUESTBOOK_LOCAL_DIR` | Hayır | Yalnızca yerel denemeler için: notları Blob yerine bu klasörde saklar. |

Bülten çift onaylıdır: form yalnızca onay e-postası gönderir, adres bağlantıya tıklanınca listeye eklenir.

## Tasarım

Tema, `src/app/globals.css` içindeki belirteçlerle (renk, yazı boyutu, aralık) tanımlıdır; bileşenler yalnızca bu belirteçleri kullanır.

- **Renk:** nötr kâğıt/mürekkep tonları ve tek bir vurgu rengi (`--accent`). Vurgu rengi yalnızca tıklanabilir öğelerde, yeşil ve kırmızı yalnızca durum mesajlarında kullanılır.
- **Açık/koyu tema:** kayıtlı tercih yoksa ziyaretçinin cihaz ayarı izlenir. Üst menüdeki düğmeyle cihaz ayarından farklı bir tema seçilirse tercih tarayıcıda saklanır; cihaz ayarına dönülünce kayıt silinir.
- **Yazı tipi:** IBM Plex Sans (`@fontsource-variable/ibm-plex-sans`, siteyle birlikte sunulur). Başlıklar aynı ailenin dar kesimiyle (`font-stretch: 75%`) dizilir. `globals.css` başındaki `Plex Fallback` tanımları, yazı tipi yüklenene kadar görünen yedek yazı tipini aynı ölçülere getirir ve sayfanın kaymasını önler; yazı tipi değiştirilirse bu oranlar yeniden ölçülmelidir.
- **Paylaşım görseli ve simgeler:** `public/og.png`, `src/app/icon.png`, `src/app/apple-icon.png`, `src/app/favicon.ico`.

## Kişisel Bilgiler

- **Tanıtım yazıları:** `src/messages/tr.json` ve `en.json` içinde `hero.description`, `about.subtitle`, `about.bio`, `about.bio_more`.
- **Deneyim, eğitim, diller, yetenekler:** `src/data/skills.js` (LinkedIn profiliyle aynı tutulur). Hakkımda sayfası, ana sayfadaki bilgi kutusu ve sohbet asistanı bu dosyadan beslenir.
- **Portre:** `public/images/profile/mustafa-ali-solmazgul.jpg` (4:5). Dosya değişirse `src/lib/seo.js` içindeki `PORTRAIT` ölçüleri de güncellenir.

## Yayın

Site, `.github/workflows/auto-blog.yml` iş akışıyla yayına alınır: günde iki kez çalışır, yeni bir haber özeti üretir ve siteyi Vercel'e gönderir. Yazı üretmeden yalnızca yayına almak için iş akışı elle başlatılırken **skip_blog** seçeneği işaretlenir.

## Ziyaretçi İstatistikleri

Ziyaretçi, sayfa görüntüleme ve ülke verileri [Vercel Web Analytics](https://vercel.com/docs/analytics) ile toplanır (`src/app/[locale]/layout.js` içindeki `<Analytics />`). Çerez kullanmaz. Verilerin görünmesi için Vercel panelinde projenin **Analytics** sekmesinden **Enable** düğmesine basılmış olmalıdır.

Alt bilgideki ziyaretçi ve ülke sayacı aynı veriden beslenir. Yayın iş akışı her çalıştığında `scripts/update-visitor-stats.mjs`, Web Analytics API'sinden günlük ve ülke kırılımlı sayıları okuyup `src/data/visitor-stats.json` dosyasına ekler; sayaç bu yüzden yayınla birlikte (günde iki kez) güncellenir. Hobby planı yalnızca son 31 günün verisini verdiği için tamamlanan günler dosyada birikir. Vercel anahtarı yalnızca GitHub'daki iş akışında kullanılır, sitenin çalışma ortamına konmaz.

## Ziyaretçi Defteri

İletişim sayfasının altındaki defterde ziyaretçiler ad ve not bırakır (`src/components/Guestbook.js`, `src/app/api/guestbook/route.js`). E-posta istenmez.

- **Onay:** yeni notlar önce bekler, siteye ancak onaylanınca çıkar. Her yeni not için `CONTACT_TO_EMAIL` adresine (yoksa sitedeki iletişim adresine) bildirim e-postası gider; e-posta gitmese de not yönetim sayfasında görünür.
- **Yönetim:** `https://mustafaalisolmazgul.com.tr/api/guestbook/admin` adresinde `GUESTBOOK_ADMIN_KEY` ile giriş yapılır; bekleyen notlar **Yayınla** ya da **Sil**, yayındakiler **Kaldır** ile yönetilir. Onaylanan not sitede birkaç dakika içinde görünür (liste CDN'de iki dakika önbelleğe alınır). Anahtar değiştirilirse site yeniden yayına alınmalıdır.
- **Depolama:** projeye bağlı özel (private) Vercel Blob deposu `site-guestbook`. Bekleyen her not `guestbook/pending/<id>.json`, yayındakiler `guestbook/approved.json` dosyasındadır (en fazla 300 not).
- **Spam önlemleri:** bağlantı içeren notlar reddedilir; görünmez bir tuzak alan ve form doldurma süresi botları ayıklar; aynı adresten saatte en fazla 3 not gönderilebilir. Yönetim sayfasında saatte 10 hatalı denemeden sonra giriş geçici olarak kapanır.

## Sohbet Asistanı

`src/app/api/chat/route.js`, Gemini modellerini sırayla dener: önce düşünme adımı olmayan hızlı `gemini-3.5-flash-lite`; kota dolarsa (429), model kaldırılmışsa (404) ya da yanıt boş veya geç gelirse sıradaki model. Hepsi kotaya takılırsa ziyaretçiye "asistan şu anda çok yoğun" mesajı gösterilir. Hata ayrıntıları yalnızca Vercel loglarında görünür. Ücretsiz Gemini anahtarının kotaları model başınadır; sık hata görülürse [Google AI Studio](https://aistudio.google.com) üzerinden kota ve faturalandırma kontrol edilmelidir.

## Blog

Otomatik yazıları `scripts/generate-blog.mjs` üretir. Haberler sırayla TechCrunch, The Verge, Ars Technica, Engadget, MIT Technology Review ve Wired akışlarından denenir. Ulaşılamayan (ör. 403 veren) ya da yeni haberi olmayan kaynak atlanır ve çalıştırma özetinde uyarı olarak görünür. Her istek 15 saniyede kesilir. Kaynak listesi betiğin başındaki `SOURCES` dizisidir. İstekler kendini açıkça tanıtan bir bot kimliğiyle gönderilir; bir site bunu engellerse engel aşılmaya çalışılmaz, sıradaki kaynağa geçilir.

Yazıyı sohbet asistanıyla aynı sırayla Gemini modelleri yazar (önce `gemini-3.5-flash-lite`). Hiçbiri eksiksiz bir yazı döndüremezse, `OPENAI_API_KEY` tanımlıysa OpenAI (`gpt-4o-mini`) denenir.

Otomatik üretilen yazılar "haber özeti" olarak etiketlenir: kişisel imza taşımaz, sayfada yapay zekâ yardımıyla hazırlandığı belirtilir ve yeni yazılar kaynağın bağlantısını içerir (`source`, `sourceName`). Ön bilgisinde `author` bulunan yazılar elle yazılmış makale sayılır; `type: "article"` ya da `type: "news"` ile bu açıkça belirtilebilir.
