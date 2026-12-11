import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';
import { fileURLToPath, pathToFileURL } from 'url';
import OpenAI from 'openai';
import Parser from 'rss-parser';
import slugify from 'slugify';

const rootDir = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
dotenv.config({ path: path.join(rootDir, '.env.local'), quiet: true });

const BLOGS_DIR = path.join(rootDir, 'src/content/blog');

// Haberler bu kaynaklardan sırayla denenir. Ulaşılamayan (ör. 403 veren) ya da
// yeni haberi olmayan kaynak atlanır; yazıda kullanılan kaynağın adı ve
// bağlantısı gösterilir. Kaynak eklemek ya da çıkarmak için bu liste yeterlidir.
export const SOURCES = [
  { name: 'TechCrunch', url: 'https://techcrunch.com/feed/' },
  { name: 'The Verge', url: 'https://www.theverge.com/rss/index.xml' },
  { name: 'Ars Technica', url: 'https://feeds.arstechnica.com/arstechnica/index' },
  { name: 'Engadget', url: 'https://www.engadget.com/rss.xml' },
  { name: 'MIT Technology Review', url: 'https://www.technologyreview.com/feed/' },
  { name: 'Wired', url: 'https://www.wired.com/feed/rss' }
];

// Kaynak sitelere kim olduğumuzu açıkça söyleyen bir kimlik gönderilir; tarayıcı
// taklidi yapılmaz. Bir site bu kimliği engellerse o kaynak atlanır.
const USER_AGENT = 'Mozilla/5.0 (compatible; MustafaAliSolmazgulNewsBot/1.0; +https://mustafaalisolmazgul.com.tr)';
const FEED_TIMEOUT_MS = 15_000;
const ITEMS_PER_SOURCE = 8;
const SOURCE_TEXT_LIMIT = 1500;
// Fırsat, kupon, sponsorlu içerik ve "en iyi ..." listeleri haber sayılmaz.
const NOT_NEWS = /\b(deals?|coupons?|sponsored|giveaway)\b|\d+% off|^the best\b/i;

const GEMINI_API_BASE = process.env.GEMINI_API_BASE || 'https://generativelanguage.googleapis.com/v1beta';
// Sohbet asistanıyla aynı sıra: kotası dolan (429), kaldırılan (404) ya da eksik
// yanıt veren model atlanır. Hiçbiri yazamazsa OpenAI denenir.
const GEMINI_MODELS = [
  { name: 'gemini-3.5-flash-lite', config: {} },
  { name: 'gemini-flash-lite-latest', config: {} },
  { name: 'gemini-2.5-flash', config: { temperature: 0.7, thinkingConfig: { thinkingBudget: 0 } } },
  { name: 'gemini-3.5-flash', config: { thinkingConfig: { thinkingLevel: 'low' } } }
];
// Gemini yanıtı bu yapıya uymak zorundadır; böylece alanı eksik yazı gelmez.
const BRIEF_SCHEMA = {
  type: 'object',
  properties: {
    title: { type: 'string' },
    description: { type: 'string' },
    tags: { type: 'array', items: { type: 'string' } },
    content: { type: 'string' }
  },
  required: ['title', 'description', 'tags', 'content']
};
const POST_SCHEMA = {
  type: 'object',
  properties: { tr: BRIEF_SCHEMA, en: BRIEF_SCHEMA },
  required: ['tr', 'en']
};
const OPENAI_MODEL = 'gpt-4o-mini';
const MODEL_TIMEOUT_MS = 90_000;

const parser = new Parser();

/** Hatayı tek satırlık, okunur bir açıklamaya çevirir. */
function describe(error) {
  if (error?.name === 'TimeoutError' || error?.name === 'AbortError') return 'zaman aşımı';
  const cause = error?.cause?.code || error?.cause?.message;
  return `${error?.message ?? error}${cause ? ` (${cause})` : ''}`.replace(/\s+/g, ' ').trim().slice(0, 300);
}

/** GitHub Actions çalıştırma özetine not düşer. */
function annotate(level, title, message) {
  const text = String(message).replace(/%/g, '%25').replace(/\r/g, '%0D').replace(/\n/g, '%0A');
  console.log(`::${level} title=${title}::${text}`);
}

/** Bir kaynağın akışını indirir ve ayrıştırır. */
export async function fetchFeed(source, timeoutMs = FEED_TIMEOUT_MS) {
  const res = await fetch(source.url, {
    headers: {
      'User-Agent': USER_AGENT,
      Accept: 'application/rss+xml, application/atom+xml, application/xml;q=0.9, text/xml;q=0.8, */*;q=0.5'
    },
    signal: AbortSignal.timeout(timeoutMs)
  });
  if (!res.ok) {
    // Okunmayan yanıt bağlantıyı açık tutar ve süreç kapanamaz; eski sürümdeki
    // saatlerce süren takılmaların nedeni buydu.
    await res.body?.cancel().catch(() => {});
    throw new Error(`HTTP ${res.status}`);
  }
  const feed = await parser.parseString(await res.text());
  return feed.items ?? [];
}

const plain = text => String(text ?? '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();

/** Modelin özetleyeceği metin: akıştaki en uzun metin, makul bir uzunlukta. */
function sourceText(item) {
  const text = [item['content:encodedSnippet'], item.contentSnippet, item.summary]
    .map(plain)
    .sort((a, b) => b.length - a.length)[0];
  if (text.length <= SOURCE_TEXT_LIMIT) return text;
  const cut = text.slice(0, SOURCE_TEXT_LIMIT);
  return `${cut.slice(0, cut.lastIndexOf(' '))} …`;
}

/** Daha önce yazılmamış ilk gerçek haberi seçer. */
function pickNews(items, existing) {
  for (const item of items.slice(0, ITEMS_PER_SOURCE)) {
    const title = plain(item.title);
    if (!title || NOT_NEWS.test(title)) continue;
    const slug = slugify(title, { lower: true, strict: true });
    if (!slug || existing.has(slug)) continue;
    return { item, title, slug };
  }
  return null;
}

// Yazılar kişisel köşe yazısı değil, kaynağı belli "haber özeti"dir: birinci
// tekil şahıs, kişisel görüş ya da uzmanlık iddiası içermez.
function buildPrompt({ item, title, source }) {
  return `
You are a neutral technology news editor.
Write a short news brief in ONE JSON object that summarizes the news below.
Rules:
- Summarize only what the source text says; do not invent facts, figures, or quotes.
- Keep every number, currency and unit exactly as in the source; do not convert them (for example, "64 feet" is "64 fit" in Turkish, not metres).
- Write in the third person. No first-person opinions and no claims of personal expertise.
- Content: two or three short paragraphs. If the source text is brief, keep the brief short instead of padding it.
- Use "## " markdown subheadings only if the brief needs them; do not repeat the title as a heading in the content.
Source: ${source.name}
Headline: ${title}
Link: ${item.link}
Source text: ${sourceText(item)}

Your output MUST be a strict JSON object with these exact keys:
{
  "tr": {
     "title": "Turkish Title",
     "description": "Turkish short description",
     "tags": ["Tag1", "Tag2"],
     "content": "Turkish content body here without frontmatter and without the title..."
  },
  "en": {
     "title": "English Title",
     "description": "English short description",
     "tags": ["Tag1", "Tag2"],
     "content": "English content body here without frontmatter and without the title..."
  }
}
Tone: Neutral, clear, and accessible.
`;
}

/**
 * Model yanıtını ayrıştırır. İki dil de eksiksiz değilse hata verir; böylece
 * bir dilin yazısı diğeri olmadan yayımlanmaz ve sıradaki model denenir.
 */
function parsePost(text) {
  const post = JSON.parse(String(text).replace(/```json/g, '').replace(/```/g, '').trim());
  for (const lang of ['tr', 'en']) {
    const data = post?.[lang];
    if (!data || typeof data !== 'object') {
      const shape = Array.isArray(post) ? 'dizi' : Object.keys(post ?? {}).join(', ') || 'boş';
      throw new Error(`"${lang}" yok (gelen: ${shape})`);
    }
    const missing = [
      ...['title', 'content'].filter(key => typeof data[key] !== 'string' || !data[key].trim()),
      ...(typeof data.description === 'string' ? [] : ['description']),
      ...(Array.isArray(data.tags) ? [] : ['tags'])
    ];
    if (missing.length) throw new Error(`"${lang}" içinde eksik alan: ${missing.join(', ')}`);
  }
  return post;
}

async function askGemini(model, prompt, apiKey) {
  const res = await fetch(`${GEMINI_API_BASE}/models/${model.name}:generateContent`, {
    method: 'POST',
    // Anahtar URL yerine başlıkta gider; böylece loglara düşmez.
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
    body: JSON.stringify({
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      generationConfig: {
        maxOutputTokens: 8192,
        responseMimeType: 'application/json',
        responseJsonSchema: POST_SCHEMA,
        ...model.config
      }
    }),
    signal: AbortSignal.timeout(MODEL_TIMEOUT_MS)
  });
  const data = await res.json().catch(() => null);
  if (!res.ok) throw new Error(`HTTP ${res.status}${data?.error?.message ? ` ${data.error.message}` : ''}`);

  const candidate = data?.candidates?.[0];
  const text = (candidate?.content?.parts ?? [])
    .filter(part => typeof part.text === 'string' && !part.thought)
    .map(part => part.text)
    .join('')
    .trim();
  if (!text) {
    throw new Error(`boş yanıt (${candidate?.finishReason || data?.promptFeedback?.blockReason || 'neden belirtilmedi'})`);
  }
  return text;
}

async function askOpenAI(prompt) {
  if (!process.env.OPENAI_API_KEY) throw new Error('OPENAI_API_KEY tanımlı değil');
  const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY, timeout: MODEL_TIMEOUT_MS, maxRetries: 1 });
  const response = await openai.chat.completions.create({
    model: OPENAI_MODEL,
    messages: [{ role: 'user', content: prompt }],
    response_format: { type: 'json_object' }
  });
  return response.choices?.[0]?.message?.content ?? '';
}

/** Gemini modellerini, ardından OpenAI'yi dener; ilk eksiksiz yazıyı döndürür. */
async function writePost(prompt) {
  const apiKey = process.env.GEMINI_API_KEY;
  const attempts = [
    ...(apiKey ? GEMINI_MODELS.map(model => ({ name: model.name, run: () => askGemini(model, prompt, apiKey) })) : []),
    { name: OPENAI_MODEL, run: () => askOpenAI(prompt) }
  ];
  const failures = apiKey ? [] : ['Gemini: GEMINI_API_KEY tanımlı değil'];
  for (const attempt of attempts) {
    try {
      return { post: parsePost(await attempt.run()), model: attempt.name };
    } catch (error) {
      failures.push(`${attempt.name}: ${describe(error)}`);
      console.log(`${attempt.name} kullanılamadı: ${describe(error)}`);
    }
  }
  throw new Error(`Yazı üretilemedi. ${failures.join(' | ')}`);
}

/**
 * Kaynaklardan ilk yeni haberi bulur, iki dilde haber özeti yazdırır ve
 * `src/content/blog/{tr,en}` altına kaydeder. Yeni haber yoksa `null` döner.
 */
export async function main({ sources = SOURCES, blogsDir = BLOGS_DIR, feedTimeoutMs = FEED_TIMEOUT_MS } = {}) {
  // Bir haber, iki dilden birinde yazılmışsa bile yeniden yazılmaz.
  const existing = new Set(
    ['tr', 'en'].flatMap(lang => fs.readdirSync(path.join(blogsDir, lang)).map(file => file.replace(/\.md$/, '')))
  );

  let news = null;
  let reachable = 0;
  for (const source of sources) {
    let items;
    try {
      items = await fetchFeed(source, feedTimeoutMs);
    } catch (error) {
      annotate('warning', 'Haber kaynağı atlandı', `${source.name}: ${describe(error)}`);
      continue;
    }
    reachable++;
    const found = pickNews(items, existing);
    if (found) {
      news = { ...found, source };
      break;
    }
    console.log(`${source.name}: yeni haber yok.`);
  }

  if (!news) {
    if (!reachable) throw new Error('Hiçbir haber kaynağına ulaşılamadı.');
    console.log('Yazılacak yeni haber bulunamadı.');
    return null;
  }

  console.log(`Haber: ${news.title} (${news.source.name})`);
  const { post, model } = await writePost(buildPrompt(news));

  const date = new Date().toISOString();
  const sourceUrl = /^https?:\/\//.test(news.item.link || '') ? news.item.link : null;
  const toMarkdown = data => `---
title: ${JSON.stringify(data.title)}
date: ${date}
description: ${JSON.stringify(data.description)}
tags: ${JSON.stringify(data.tags.map(String))}
image: null
type: "news"
source: ${JSON.stringify(sourceUrl)}
sourceName: ${JSON.stringify(news.source.name)}
---
${data.content}`;

  for (const lang of ['tr', 'en']) {
    fs.writeFileSync(path.join(blogsDir, lang, `${news.slug}.md`), toMarkdown(post[lang]));
  }
  console.log(`Yazı oluşturuldu: ${news.slug} (kaynak: ${news.source.name}, model: ${model})`);
  return news.slug;
}

// İş akışında doğrudan çalıştırılır; denemeler main()'i içe aktararak kullanır.
if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  try {
    await main();
  } catch (error) {
    annotate('error', 'Blog üretimi başarısız', describe(error));
    process.exitCode = 1;
  }
  // Açık kalmış bir bağlantı, iş bittiği halde süreci bekletmesin.
  process.exit();
}
