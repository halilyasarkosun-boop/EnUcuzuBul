import "dotenv/config";
import express from "express";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, ThinkingLevel } from "@google/genai";
import * as cheerio from "cheerio";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProduction = process.env.NODE_ENV === "production";

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      "User-Agent": "aistudio-build",
    },
  },
});

const BROWSER_HEADERS = {
  "User-Agent":
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
  "Accept-Language": "tr-TR,tr;q=0.9,en-US;q=0.8",
  Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
};

interface NormalizedOffer {
  id: string;
  storeName: string;
  storeDomain: string;
  sellerName: string;
  listingTitle: string;
  price: number;
  shippingCost: number;
  totalPrice: number;
  inStock: boolean;
  stockText: string;
  deliveryEstimate: string;
  installmentNote: string;
  updatedAgo: string;
  rating: number | null;
  isOfficialSeller: boolean;
  url: string;
  isDirectListingUrl: boolean;
}

interface MatchingProduct {
  id: string;
  title: string;
  brand: string;
  minPrice: number;
  offerCount: number;
  image: string;
  path: string;
}

interface ProductVariant {
  label: string;
  priceText?: string;
  path: string;
  image?: string;
  active: boolean;
}

interface JsonLdOffer {
  price?: string | number;
  url?: string;
  availability?: string;
  seller?: { name?: string };
}

interface JsonLdProduct {
  name?: string;
  description?: string;
  category?: string;
  brand?: { name?: string };
  image?: Array<{ contentUrl?: string }> | string;
  offers?: {
    offerCount?: string | number;
    lowPrice?: string | number;
    highPrice?: string | number;
    offers?: JsonLdOffer[];
  };
}

interface SecondHandListing {
  id: string;
  title: string;
  price: number | null;
  originalPrice?: number | null;
  image: string;
  source: string;
  condition: string;
  sellerName: string;
  sellerVerified: boolean;
  location: string;
  shippingText: string;
  onlinePayment: boolean;
  url: string;
  snippet?: string;
}

const STORE_DOMAINS: Array<{
  match: RegExp;
  name: string;
  domain: string;
  searchUrl: (q: string) => string;
}> = [
  {
    match: /amazon/i,
    name: "Amazon.com.tr",
    domain: "amazon.com.tr",
    searchUrl: (q) => `https://www.amazon.com.tr/s?k=${encodeURIComponent(q)}`,
  },
  {
    match: /hepsiburada/i,
    name: "Hepsiburada",
    domain: "hepsiburada.com",
    searchUrl: (q) => `https://www.hepsiburada.com/ara?q=${encodeURIComponent(q)}`,
  },
  {
    match: /trendyol/i,
    name: "Trendyol",
    domain: "trendyol.com",
    searchUrl: (q) => `https://www.trendyol.com/sr?q=${encodeURIComponent(q)}`,
  },
  {
    match: /n11/i,
    name: "n11",
    domain: "n11.com",
    searchUrl: (q) => `https://www.n11.com/arama?q=${encodeURIComponent(q)}`,
  },
  {
    match: /teknosa/i,
    name: "Teknosa",
    domain: "teknosa.com",
    searchUrl: (q) => `https://www.teknosa.com/arama/?s=${encodeURIComponent(q)}`,
  },
  {
    match: /mediamarkt/i,
    name: "MediaMarkt",
    domain: "mediamarkt.com.tr",
    searchUrl: (q) => `https://www.mediamarkt.com.tr/tr/search.html?query=${encodeURIComponent(q)}`,
  },
  {
    match: /vatan/i,
    name: "Vatan Bilgisayar",
    domain: "vatanbilgisayar.com",
    searchUrl: (q) => `https://www.vatanbilgisayar.com/arama/${encodeURIComponent(q)}/`,
  },
  {
    match: /pazarama/i,
    name: "Pazarama",
    domain: "pazarama.com",
    searchUrl: (q) => `https://www.pazarama.com/arama?q=${encodeURIComponent(q)}`,
  },
  {
    match: /ciceksepeti|çiçeksepeti/i,
    name: "Çiçeksepeti",
    domain: "ciceksepeti.com",
    searchUrl: (q) => `https://www.ciceksepeti.com/arama?query=${encodeURIComponent(q)}`,
  },
  {
    match: /idefix|İdefix/i,
    name: "idefix",
    domain: "idefix.com",
    searchUrl: (q) => `https://www.idefix.com/search/?Q=${encodeURIComponent(q)}`,
  },
  {
    match: /pttavm/i,
    name: "PttAVM",
    domain: "pttavm.com",
    searchUrl: (q) => `https://www.pttavm.com/arama?q=${encodeURIComponent(q)}`,
  },
  {
    match: /gürgençler|gurgencler/i,
    name: "Gürgençler",
    domain: "gurgencler.com.tr",
    searchUrl: (q) => `https://www.gurgencler.com.tr/catalogsearch/result/?q=${encodeURIComponent(q)}`,
  },
  {
    match: /troy/i,
    name: "Troy Apple",
    domain: "troyestore.com",
    searchUrl: (q) => `https://www.troyestore.com/arama?q=${encodeURIComponent(q)}`,
  },
  {
    match: /letgo/i,
    name: "Letgo",
    domain: "letgo.com",
    searchUrl: (q) => `https://www.letgo.com/arama?q=${encodeURIComponent(q)}`,
  },
  {
    match: /oyuncusundan/i,
    name: "Oyuncusundan.com",
    domain: "oyuncusundan.com",
    searchUrl: (q) => `https://oyuncusundan.com/ilanlar?searchQuery=${encodeURIComponent(q)}`,
  },
];

function parseTurkishPrice(raw: string): number {
  const cleaned = raw.replace(/\s+/g, "");
  const match = cleaned.match(/(\d{1,3}(?:\.\d{3})+(?:,\d{1,2})?|\d+(?:,\d{1,2})?)/);
  if (!match) return 0;
  const normalized = match[1].replace(/\./g, "").replace(",", ".");
  const value = Number.parseFloat(normalized);
  return Number.isFinite(value) && value > 0 ? Math.round(value * 100) / 100 : 0;
}

function resolveStoreInfo(rawVendorString: string, fallbackQuery: string) {
  const parts = rawVendorString
    .split("/")
    .map((p) => p.trim())
    .filter(Boolean);

  const rawStore = parts[0] || rawVendorString.trim() || "Mağaza";
  const rawSeller = parts.length > 1 ? parts.slice(1).join(" / ") : rawStore;

  const matched = STORE_DOMAINS.find((entry) => entry.match.test(rawStore));
  if (matched) {
    return {
      storeName: matched.name,
      storeDomain: matched.domain,
      sellerName: rawSeller,
      fallbackUrl: matched.searchUrl(fallbackQuery),
    };
  }

  return {
    storeName: rawStore,
    storeDomain: rawStore.toLowerCase().replace(/[^a-z0-9.]/g, "") || "magaza",
    sellerName: rawSeller,
    fallbackUrl: `https://www.google.com/search?q=${encodeURIComponent(`${rawStore} ${fallbackQuery}`)}`,
  };
}

function isValidHttpUrl(value: unknown): value is string {
  if (typeof value !== "string" || !value.trim()) return false;
  try {
    const parsed = new URL(value.trim());
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

function normalizeStoreUrl(rawUrl: string): string {
  try {
    const parsed = new URL(rawUrl);
    return parsed.toString();
  } catch {
    return rawUrl;
  }
}

const RAW_CACHE_TTL_MS = 3 * 60 * 1000;
const rawHtmlCache = new Map<string, { expiresAt: number; body: string }>();

function setRawCache(key: string, body: string) {
  if (rawHtmlCache.size > 120) {
    const firstKey = rawHtmlCache.keys().next().value;
    if (firstKey) rawHtmlCache.delete(firstKey);
  }
  rawHtmlCache.set(key, { expiresAt: Date.now() + RAW_CACHE_TTL_MS, body });
}

async function fetchHtml(url: string, timeoutMs = 5500, useCache = true): Promise<string> {
  if (useCache) {
    const cached = rawHtmlCache.get(url);
    if (cached && cached.expiresAt > Date.now()) {
      return cached.body;
    }
  }
  const res = await fetch(url, {
    headers: BROWSER_HEADERS,
    signal: AbortSignal.timeout(timeoutMs),
  });
  if (!res.ok) {
    throw new Error(`Kaynak yanıt vermedi (HTTP ${res.status})`);
  }
  const text = await res.text();
  if (useCache && text.length > 200) {
    setRawCache(url, text);
  }
  return text;
}

const ACCESSORY_REGEX =
  /(kılıf|kilif|kapak|koruyucu|koruyu|temperli|kordon|kayış|kayis|stand|askı|aski|çanta|çantası|canta|sleeve|sticker|şarj kablosu|sarj kablosu|adaptör|adaptor|ile uyumlu|microcase|\bcase\b|\bcover\b|screen protector|kutu boş|boş kutu)/i;

const SECOND_HAND_OR_REFURB_REGEX =
  /(yenilenmiş|yenilenmis|ikinci\s*el|2\.\s*el|teşhir|teshir|outletten|outlet ürün|kullanılmış|kullanilmis|ikinciel)/i;

const EXPLICIT_NEW_REGEX =
  /(sıfır|sifir|kapalı kutu|kapali kutu|hiç kullanılmamış|hic kullanilmamis|hiç kullanılmadı|hic kullanilmadi|sıfır ürün|sifir urun|jelatinli|sıfır kutulu|sifir kutulu)/i;

const LIKE_NEW_USED_REGEX =
  /(sıfır ayarında|sifir ayarinda|sıfır gibi|sifir gibi|ikinci\s*el|2\.\s*el|az kullanılmış|az kullanilmis|temiz kullanılmış|temiz kullanilmis)/i;

function isLetgoNewListing(text: string): boolean {
  if (LIKE_NEW_USED_REGEX.test(text)) return false;
  return EXPLICIT_NEW_REGEX.test(text);
}

function parseSearchCandidates(html: string, rawQuery: string): MatchingProduct[] {
  const $ = cheerio.load(html);
  const candidates: Array<MatchingProduct & { score: number }> = [];
  const seenPaths = new Set<string>();

  const queryWantsAccessory = ACCESSORY_REGEX.test(rawQuery);
  const queryTokens = rawQuery
    .toLowerCase()
    .split(/\s+/)
    .map((t) => t.trim())
    .filter((t) => t.length >= 2);

  $("#APL > li").each((_, el) => {
    const $el = $(el);
    const linkEl = $el.find("a.iC").first();
    const href = linkEl.attr("href") || "";
    if (!href || !href.includes(".html") || seenPaths.has(href)) return;

    const title = $el.find("h3.pn_v8").first().text().trim() || linkEl.attr("title")?.trim() || "";
    if (!title) return;

    const ptClone = $el.find(".pt_v9").first().clone();
    ptClone.find("b, span").remove();
    const minPrice = parseTurkishPrice(ptClone.text()) || parseTurkishPrice($el.find(".pt_v9").first().text());
    if (minPrice <= 0) return;

    const imgEl = $el.find("figure img").first();
    const image = imgEl.attr("src") || imgEl.attr("data-src") || "";
    const brand = $el.attr("data-mk")?.trim() || "";
    const cpAttr = Number.parseInt($el.attr("data-cp") || "1", 10);
    const offerCount = Number.isFinite(cpAttr) && cpAttr > 0 ? cpAttr : 1;

    const lowerTitle = title.toLowerCase();
    const isAccessory = ACCESSORY_REGEX.test(lowerTitle);

    let score = 0;
    if (!queryWantsAccessory && isAccessory) {
      score -= 1000;
    }
    const matchedTokenCount = queryTokens.filter((tok) => lowerTitle.includes(tok)).length;
    score += matchedTokenCount * 20;
    score += Math.min(offerCount, 80);

    seenPaths.add(href);
    candidates.push({
      id: $el.attr("data-pr") || href,
      title,
      brand,
      minPrice,
      offerCount,
      image: image.startsWith("//") ? `https:${image}` : image,
      path: href.startsWith("http") ? new URL(href).pathname : href,
      score,
    });
  });

  candidates.sort((a, b) => b.score - a.score);
  return candidates.slice(0, 8).map(({ score: _score, ...rest }) => rest);
}

function decodeHtmlEntities(str: string): string {
  return str
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&#x27;/g, "'")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .trim();
}

function parseProductDetailPage(html: string, productPath: string) {
  const $ = cheerio.load(html);

  const ldScripts = $('script[type="application/ld+json"]').toArray();
  let ldData: JsonLdProduct | null = null;

  for (const el of ldScripts) {
    try {
      const parsed = JSON.parse($(el).html() || "{}") as Record<string, unknown>;
      if (parsed["@type"] === "ProductGroup" || parsed["@type"] === "Product") {
        ldData = parsed as JsonLdProduct;
        break;
      }
    } catch {
      // skip malformed JSON-LD
    }
  }

  const pageTitle = decodeHtmlEntities(
    ldData?.name?.trim() ||
      $("h1").first().text().trim() ||
      $('meta[property="og:title"]').attr("content")?.split("Fiyat")[0]?.trim() ||
      "Ürün"
  );

  const brand = ldData?.brand?.name?.trim() || "";
  const rawCategory = ldData?.category?.trim() || "";
  const categoryParts = rawCategory.split(">").map((s) => s.trim()).filter(Boolean);
  const category =
    categoryParts.length >= 2
      ? categoryParts[categoryParts.length - 2]
      : categoryParts[0] || "Genel";

  let productImage = "";
  if (Array.isArray(ldData?.image) && ldData.image[0]?.contentUrl) {
    productImage = ldData.image[0].contentUrl;
  } else if (typeof ldData?.image === "string") {
    productImage = ldData.image;
  } else {
    productImage = $('meta[property="og:image"]').attr("content") || "";
  }

  const ldOffers: JsonLdOffer[] = Array.isArray(ldData?.offers?.offers) ? ldData.offers.offers : [];
  const usedLdIndices = new Set<number>();

  const offers: NormalizedOffer[] = [];
  const refurbishedOffers: NormalizedOffer[] = [];

  $("#PL > li").each((index, el) => {
    if (offers.length >= 20) return;
    const $li = $(el);

    // Strip strikethrough old price <b> inside .pt_v8 before parsing current price
    const ptClone = $li.find(".pt_v8").first().clone();
    ptClone.find("b").remove();
    const parsedPlPrice = parseTurkishPrice(ptClone.text());
    if (parsedPlPrice <= 0) return;

    const shippingText = $li.find("em.uk_v8").first().text().trim();
    const isFreeShipping = !shippingText || /ücretsiz|bedava/i.test(shippingText);
    const hasThresholdNote = /üzeri|altı/i.test(shippingText);
    const shippingCost =
      isFreeShipping || hasThresholdNote ? 0 : parseTurkishPrice(shippingText);

    const listingTitle = $li.find(".pn_v8").first().text().trim() || pageTitle;

    const vendorImgAlt = $li.find(".v_v8 img").first().attr("alt")?.trim() || "";
    const vendorRawText = $li.find(".v_v8").first().text().replace(/\s+/g, " ").trim();
    const combinedVendor = vendorImgAlt
      ? vendorRawText.startsWith("/")
        ? `${vendorImgAlt}${vendorRawText}`
        : vendorRawText || vendorImgAlt
      : vendorRawText;

    const storeInfo = resolveStoreInfo(combinedVendor, listingTitle);

    const stockText = $li.find(".stock_v8").first().text().replace(/\s+/g, " ").trim();
    const deliveryText = $li.find(".sd_v8").first().text().replace(/\s+/g, " ").trim();
    const updatedRaw = $li.find(".bd_v8").first().text().replace(/^Son güncelleme:\s*/i, "").trim();

    const installmentItems: string[] = [];
    $li.find(".cc span span").each((_, ccEl) => {
      const t = $(ccEl).text().trim();
      if (t && !installmentItems.includes(t)) installmentItems.push(t);
    });
    const installmentNote = installmentItems[0] || "";

    // Match exact real URL + price from JSON-LD offers
    let matchedLdIdx = -1;
    for (let i = 0; i < ldOffers.length; i++) {
      if (usedLdIndices.has(i)) continue;
      const rawLdPrice = ldOffers[i].price;
      const ldPrice =
        typeof rawLdPrice === "number"
          ? rawLdPrice
          : Number.parseFloat(String(rawLdPrice ?? "0"));
      const ldSeller = (ldOffers[i].seller?.name || "").toLowerCase();
      const storeHint = storeInfo.storeName.toLowerCase().split(".")[0];
      if (Math.abs(ldPrice - parsedPlPrice) < 0.5 && ldSeller.includes(storeHint)) {
        matchedLdIdx = i;
        break;
      }
    }

    if (matchedLdIdx === -1 && index < ldOffers.length && !usedLdIndices.has(index)) {
      const rawLdPrice = ldOffers[index].price;
      const ldPrice =
        typeof rawLdPrice === "number"
          ? rawLdPrice
          : Number.parseFloat(String(rawLdPrice ?? "0"));
      if (Math.abs(ldPrice - parsedPlPrice) < 1) {
        matchedLdIdx = index;
      }
    }

    let basePrice = parsedPlPrice;
    let finalUrl = storeInfo.fallbackUrl;
    let isDirectListingUrl = false;
    if (matchedLdIdx !== -1) {
      usedLdIndices.add(matchedLdIdx);
      const rawLdPrice = ldOffers[matchedLdIdx].price;
      const ldPrice =
        typeof rawLdPrice === "number"
          ? rawLdPrice
          : Number.parseFloat(String(rawLdPrice ?? "0"));
      if (Number.isFinite(ldPrice) && ldPrice > 0) {
        basePrice = Math.round(ldPrice * 100) / 100;
      }
      const rawLdUrl = ldOffers[matchedLdIdx].url;
      if (isValidHttpUrl(rawLdUrl)) {
        finalUrl = normalizeStoreUrl(rawLdUrl);
        isDirectListingUrl = true;
      }
    }

    const totalPrice = Math.round((basePrice + shippingCost) * 100) / 100;
    const isOfficialSeller = /yetkili|resmi|apple|samsung|teknosa|mediamarkt|vatan|amazon türkiye|hepsiburada$/i.test(
      `${storeInfo.storeName} ${storeInfo.sellerName}`
    );

    const normalized: NormalizedOffer = {
      id: `${storeInfo.storeDomain}-${index}-${Math.round(totalPrice * 100)}`,
      storeName: storeInfo.storeName,
      storeDomain: storeInfo.storeDomain,
      sellerName: storeInfo.sellerName,
      listingTitle,
      price: basePrice,
      shippingCost,
      totalPrice,
      inStock: !/stokta yok|tükendi/i.test(stockText),
      stockText: stockText || "Stokta",
      deliveryEstimate: deliveryText || (shippingCost === 0 ? "Ücretsiz Kargo" : "Standart Kargo"),
      installmentNote,
      updatedAgo: updatedRaw || "Az önce",
      rating: null,
      isOfficialSeller,
      url: finalUrl,
      isDirectListingUrl,
    };

    if (SECOND_HAND_OR_REFURB_REGEX.test(`${listingTitle} ${storeInfo.sellerName}`)) {
      refurbishedOffers.push(normalized);
    } else {
      offers.push(normalized);
    }
  });

  offers.sort((a, b) => a.totalPrice - b.totalPrice);
  refurbishedOffers.sort((a, b) => a.totalPrice - b.totalPrice);

  const capacityVariants: ProductVariant[] = [];
  $("#PRG_v8 > li").each((_, el) => {
    const $li = $(el);
    const a = $li.find("a").first();
    const href = a.attr("href") || "";
    const label = a.find("span").text().trim() || a.text().trim();
    if (!label || !href) return;
    const pathOnly = href.startsWith("http") ? new URL(href).pathname : href;
    capacityVariants.push({
      label,
      path: pathOnly,
      active: $li.hasClass("c") || pathOnly === productPath,
    });
  });

  const colorVariants: ProductVariant[] = [];
  $("#PRV_v8 > li").each((_, el) => {
    const $li = $(el);
    const a = $li.find("a").first();
    const href = a.attr("href") || "";
    const img = a.find("img").attr("src") || "";
    const priceText = a.find("b b").text().trim();
    const fullB = a.find("> b").clone();
    fullB.find("b").remove();
    const label = fullB.text().trim() || a.find("img").attr("alt")?.trim() || "";
    if (!label || !href) return;
    const pathOnly = href.startsWith("http") ? new URL(href).pathname : href;
    colorVariants.push({
      label,
      priceText,
      image: img.startsWith("//") ? `https:${img}` : img,
      path: pathOnly,
      active: $li.hasClass("c") || pathOnly === productPath,
    });
  });

  const totalMarketOffersRaw = Number.parseInt(
    String(ldData?.offers?.offerCount || offers.length),
    10
  );
  const totalMarketOffers =
    Number.isFinite(totalMarketOffersRaw) && totalMarketOffersRaw >= offers.length
      ? totalMarketOffersRaw
      : offers.length;

  return {
    productTitle: pageTitle,
    productImage,
    productUrl: `https://www.akakce.com${productPath}`,
    brand,
    category,
    offers,
    refurbishedOffers,
    capacityVariants: capacityVariants.slice(0, 8),
    colorVariants: colorVariants.slice(0, 10),
    totalMarketOffers,
  };
}

function buildFallbackHistory(minPrice: number, avgPrice: number) {
  const points: Array<{ date: string; minPrice: number; avgPrice: number }> = [];
  const offsets = [180, 150, 120, 90, 60, 45, 30, 21, 14, 7, 0];
  const multipliers = [1.06, 1.08, 1.05, 1.04, 1.03, 1.05, 1.02, 1.01, 1.02, 1.01, 1.0];

  offsets.forEach((daysAgo, idx) => {
    const d = new Date();
    d.setDate(d.getDate() - daysAgo);
    const factor = multipliers[idx] ?? 1;
    points.push({
      date: d.toISOString().slice(0, 10),
      minPrice: idx === offsets.length - 1 ? minPrice : Math.round(minPrice * factor),
      avgPrice: idx === offsets.length - 1 ? avgPrice : Math.round(avgPrice * factor),
    });
  });
  return points;
}

let geminiCooldownUntil = 0;

async function generateInsightsWithGemini(params: {
  productTitle: string;
  brand: string;
  category: string;
  minPrice: number;
  maxPrice: number;
  avgPrice: number;
  cheapestStore: string;
}) {
  const fallback = {
    summary: `${params.productTitle} için en düşük fiyat şu anda ${params.cheapestStore} mağazasında ${new Intl.NumberFormat("tr-TR").format(Math.round(params.minPrice))} TL seviyesinde; en yüksek teklife kıyasla önemli bir fiyat farkı bulunuyor.`,
    specs: [] as Array<{ label: string; value: string }>,
    priceHistory: buildFallbackHistory(params.minPrice, params.avgPrice),
    alternatives: [] as string[],
  };

  if (!process.env.GEMINI_API_KEY || Date.now() < geminiCooldownUntil) {
    return fallback;
  }

  try {
    const prompt = `Ürün: "${params.productTitle}" (Marka: ${params.brand || "Bilinmiyor"}, Kategori: ${params.category})
Gerçek canlı mağaza verileri:
- En ucuz gerçek fiyat: ${params.minPrice} TL (${params.cheapestStore})
- Ortalama güncel fiyat: ${params.avgPrice} TL
- En yüksek fiyat: ${params.maxPrice} TL

Görev: Bu ürün için Türkçe kısa piyasa özeti, 4 temel teknik özellik, son 6 aylık gerçekçi fiyat trendi (11 tarih noktası, son nokta bugünün tarihi ${new Date().toISOString().slice(0, 10)} ve minPrice=${Math.round(params.minPrice)} olmalı) ve 3 alternatif model öner.
Sadece JSON döndür:
{
  "summary": "1-2 cümlelik net satın alma ve fiyat aralığı analizi",
  "specs": [{ "label": "Özellik", "value": "Değer" }],
  "priceHistory": [{ "date": "YYYY-AA-GG", "minPrice": 12000, "avgPrice": 13000 }],
  "alternatives": ["Alternatif 1", "Alternatif 2", "Alternatif 3"]
}`;

    const geminiCall = ai.models.generateContent({
      model: "gemini-4-hydrogen",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      },
    });

    const response = await Promise.race([
      geminiCall,
      new Promise<never>((_, reject) =>
        setTimeout(() => reject(new Error("Gemini insight timeout")), 1400)
      ),
    ]);

    const parsed = JSON.parse((response.text ?? "{}").trim()) as {
      summary?: unknown;
      specs?: unknown;
      priceHistory?: unknown;
      alternatives?: unknown;
    };

    const summary =
      typeof parsed.summary === "string" && parsed.summary.trim()
        ? parsed.summary.trim()
        : fallback.summary;

    const specs = Array.isArray(parsed.specs)
      ? parsed.specs
          .filter(
            (item): item is { label: string; value: string } =>
              typeof item === "object" &&
              item !== null &&
              typeof (item as { label?: unknown }).label === "string" &&
              typeof (item as { value?: unknown }).value === "string"
          )
          .slice(0, 4)
      : [];

    const todayIso = new Date().toISOString().slice(0, 10);
    const rawHist = Array.isArray(parsed.priceHistory) ? parsed.priceHistory : [];
    const cleanedHist = rawHist
      .map((pt) => {
        if (typeof pt !== "object" || pt === null) return null;
        const p = pt as { date?: unknown; minPrice?: unknown; avgPrice?: unknown };
        const dStr = typeof p.date === "string" ? p.date.trim() : "";
        const ts = Date.parse(dStr);
        if (!dStr || Number.isNaN(ts)) return null;
        const pMin =
          typeof p.minPrice === "number" && Number.isFinite(p.minPrice) && p.minPrice > 0
            ? Math.round(p.minPrice)
            : 0;
        if (pMin <= 0) return null;
        const pAvg =
          typeof p.avgPrice === "number" && Number.isFinite(p.avgPrice) && p.avgPrice >= pMin
            ? Math.round(p.avgPrice)
            : Math.round(pMin * 1.06);
        return {
          date: new Date(ts).toISOString().slice(0, 10),
          minPrice: pMin,
          avgPrice: pAvg,
        };
      })
      .filter((x): x is { date: string; minPrice: number; avgPrice: number } => x !== null)
      .sort((a, b) => a.date.localeCompare(b.date));

    const deduped: Array<{ date: string; minPrice: number; avgPrice: number }> = [];
    for (const pt of cleanedHist) {
      if (deduped.length > 0 && deduped[deduped.length - 1].date === pt.date) {
        deduped[deduped.length - 1] = pt;
      } else {
        deduped.push(pt);
      }
    }

    const finalHistory = deduped.length >= 4 ? deduped : fallback.priceHistory;
    const last = finalHistory[finalHistory.length - 1];
    if (!last || last.date !== todayIso) {
      finalHistory.push({
        date: todayIso,
        minPrice: Math.round(params.minPrice),
        avgPrice: Math.round(params.avgPrice),
      });
    } else {
      finalHistory[finalHistory.length - 1] = {
        date: todayIso,
        minPrice: Math.round(params.minPrice),
        avgPrice: Math.round(params.avgPrice),
      };
    }

    const alternatives = Array.isArray(parsed.alternatives)
      ? parsed.alternatives
          .filter((s): s is string => typeof s === "string" && s.trim().length > 0)
          .slice(0, 4)
      : [];

    return { summary, specs, priceHistory: finalHistory, alternatives };
  } catch (err) {
    geminiCooldownUntil = Date.now() + 2 * 60 * 1000;
    console.warn("Gemini insight enrichment skipped:", err instanceof Error ? err.message : err);
    return fallback;
  }
}

async function fetchOyuncusundanListings(
  query: string,
  minPrice: number | null,
  maxPrice: number | null,
  conditionFilter: "İkinci El" | "Sıfır" | "all" = "İkinci El"
): Promise<SecondHandListing[]> {
  const buildParams = (qStr: string) => {
    const params = new URLSearchParams();
    if (qStr) params.set("searchQuery", qStr);
    if (minPrice !== null) params.set("minPrice", String(minPrice));
    if (maxPrice !== null) params.set("maxPrice", String(maxPrice));
    if (conditionFilter !== "all") params.set("condition", conditionFilter);
    params.set("sortBy", "price_asc");
    params.set("pageSize", "24");
    return params.toString();
  };

  interface OyuncusundanApiItem {
    id?: string;
    displayId?: number;
    title?: string;
    price?: number;
    originalPrice?: number | null;
    mainImageUrl?: string;
    condition?: string;
    sellerName?: string;
    sellerVerified?: boolean;
    shipping?: string;
    province?: string;
    district?: string;
    acceptsOnlinePayment?: boolean;
  }

  interface OyuncusundanApiResponse {
    items?: OyuncusundanApiItem[];
  }

  try {
    const primaryUrl = `https://oyuncusundan.com/api/v1/products?${buildParams(query)}`;
    const cacheKey = `oyuncusundan::${primaryUrl}`;
    let data: OyuncusundanApiResponse = {};

    const cachedRaw = rawHtmlCache.get(cacheKey);
    if (cachedRaw && cachedRaw.expiresAt > Date.now()) {
      data = JSON.parse(cachedRaw.body) as OyuncusundanApiResponse;
    } else {
      let res = await fetch(primaryUrl, {
        headers: { "User-Agent": BROWSER_HEADERS["User-Agent"], Accept: "application/json" },
        signal: AbortSignal.timeout(3500),
      });
      if (!res.ok) return [];
      data = (await res.json()) as OyuncusundanApiResponse;

      if ((!data.items || data.items.length === 0) && query.includes(" ")) {
        const primaryToken = query
          .split(/\s+/)
          .filter((w) => w.length >= 3)[0];
        if (primaryToken) {
          res = await fetch(
            `https://oyuncusundan.com/api/v1/products?${buildParams(primaryToken)}`,
            {
              headers: { "User-Agent": BROWSER_HEADERS["User-Agent"], Accept: "application/json" },
              signal: AbortSignal.timeout(2500),
            }
          );
          if (res.ok) {
            data = (await res.json()) as OyuncusundanApiResponse;
          }
        }
      }

      setRawCache(cacheKey, JSON.stringify(data));
    }

    const items: OyuncusundanApiItem[] = Array.isArray(data.items) ? data.items : [];
    return items
      .filter((item: OyuncusundanApiItem) => {
        if (typeof item.price !== "number" || item.price <= 0 || !item.title) return false;
        if (minPrice !== null && item.price < minPrice) return false;
        if (maxPrice !== null && item.price > maxPrice) return false;
        const cond = (item.condition || "").toLowerCase();
        if (conditionFilter === "İkinci El" && cond === "sıfır") return false;
        if (conditionFilter === "Sıfır" && cond !== "sıfır") return false;
        return true;
      })
      .map((item) => {
        const location = [item.province, item.district].filter(Boolean).join(" / ") || "Türkiye";
        return {
          id: `oyuncusundan-${item.displayId || item.id}`,
          title: item.title!.trim(),
          price: item.price!,
          originalPrice: item.originalPrice ?? null,
          image: item.mainImageUrl || "",
          source: "Oyuncusundan.com",
          condition: item.condition || "İkinci El",
          sellerName: item.sellerName || "Bireysel Satıcı",
          sellerVerified: Boolean(item.sellerVerified),
          location,
          shippingText: item.shipping || "Kargo / Elden Teslim",
          onlinePayment: Boolean(item.acceptsOnlinePayment),
          url: item.displayId
            ? `https://oyuncusundan.com/ilan/${item.displayId}`
            : "https://oyuncusundan.com/ilanlar",
        };
      });
  } catch (err) {
    console.warn("Oyuncusundan fetch skipped:", err instanceof Error ? err.message : err);
    return [];
  }
}

function getGetmobilTargetUrls(query: string): string[] {
  const qLower = query.toLowerCase();
  const urls: string[] = [];

  const iphoneMatch = qLower.match(/iphone\s*(\d{1,2})(?:\s*(pro\s*max|pro|plus|mini))?/i);
  if (iphoneMatch) {
    const num = iphoneMatch[1];
    const variant = iphoneMatch[2] ? `-${iphoneMatch[2].trim().replace(/\s+/g, "-")}` : "";
    urls.push(`https://getmobil.com/satin-al/cep-telefonu/apple/iphone-${num}${variant}/`);
  }

  const galaxyMatch = qLower.match(/galaxy\s*([sa]\d{2})(?:\s*(ultra|plus|fe))?/i);
  if (galaxyMatch) {
    const model = galaxyMatch[1].toLowerCase();
    const variant = galaxyMatch[2] ? `-${galaxyMatch[2].toLowerCase()}` : "";
    urls.push(
      `https://getmobil.com/satin-al/cep-telefonu/android-telefonlar/samsung/galaxy-${model}${variant}/`
    );
  }

  if (!qLower || qLower.includes("iphone") || qLower.includes("apple")) {
    if (urls.length === 0) {
      urls.push(
        "https://getmobil.com/satin-al/cep-telefonu/apple/iphone-13/",
        "https://getmobil.com/satin-al/cep-telefonu/apple/iphone-14/",
        "https://getmobil.com/satin-al/cep-telefonu/apple/iphone-12/"
      );
    }
    urls.push("https://getmobil.com/satin-al/cep-telefonu/apple/");
  } else if (qLower.includes("samsung") || qLower.includes("galaxy")) {
    urls.push(
      "https://getmobil.com/satin-al/cep-telefonu/android-telefonlar/samsung/galaxy-s23/",
      "https://getmobil.com/satin-al/cep-telefonu/android-telefonlar/samsung/"
    );
  } else if (qLower.includes("macbook") || qLower.includes("laptop") || qLower.includes("tablet") || qLower.includes("ipad")) {
    urls.push(
      "https://getmobil.com/satin-al/bilgisayar-tablet/apple-macbook/",
      "https://getmobil.com/satin-al/bilgisayar-tablet/"
    );
  } else {
    urls.push(
      "https://getmobil.com/satin-al/cep-telefonu/",
      "https://getmobil.com/satin-al/bilgisayar-tablet/"
    );
  }

  return Array.from(new Set(urls)).slice(0, 2);
}

async function fetchGetmobilListings(
  query: string,
  minPrice: number | null,
  maxPrice: number | null
): Promise<SecondHandListing[]> {
  try {
    const targetUrls = getGetmobilTargetUrls(query);
    const htmlPages = await Promise.all(
      targetUrls.map((u) => fetchHtml(u, 3800).catch(() => ""))
    );

    const listings: SecondHandListing[] = [];
    const seen = new Set<string>();
    const queryWords = query
      .toLowerCase()
      .split(/\s+/)
      .filter((w) => w.length >= 2);

    for (const html of htmlPages) {
      if (!html) continue;
      const $ = cheerio.load(html);

      // 1. Parse exact SKU cards (model pages like /apple/iphone-13/)
      $("p").each((_, p) => {
        const pText = $(p).text().trim();
        if (!/^\d{1,3}(?:\.\d{3})+\s*TL$/.test(pText)) return;
        const price = parseTurkishPrice(pText);
        if (price <= 0) return;
        if (minPrice !== null && price < minPrice) return;
        if (maxPrice !== null && price > maxPrice) return;

        const card = $(p).closest("div.relative");
        const link = card.find('a[href*="/satin-al/"]').first();
        const href = link.attr("href") || "";
        const title = link.text().replace(/\s+/g, " ").trim();
        if (!href || !title || seen.has(href)) return;

        if (
          queryWords.length > 0 &&
          !queryWords.every((w) => title.toLowerCase().includes(w)) &&
          !queryWords.some((w) => title.toLowerCase().includes(w))
        ) {
          return;
        }

        const img = card.find("img").first().attr("src") || card.find("img").first().attr("data-src") || "";
        seen.add(href);
        listings.push({
          id: `getmobil-${href}`,
          title,
          price,
          image: img.startsWith("//") ? `https:${img}` : img,
          source: "Getmobil",
          condition: "Yenilenmiş 2. El (12 Ay Garantili)",
          sellerName: "Getmobil",
          sellerVerified: true,
          location: "Türkiye Geneli",
          shippingText: "Ücretsiz Kargo",
          onlinePayment: true,
          url: href.startsWith("http") ? href : `https://getmobil.com${href}`,
        });
      });

      // 2. Parse featured "TL'den başlayan fiyatlar" cards
      $('a[href*="/satin-al/"]').each((_, el) => {
        const $el = $(el);
        const href = $el.attr("href") || "";
        if (!href || seen.has(href) || href.split("/").filter(Boolean).length < 4) return;
        const fullText = $el.text().replace(/\s+/g, " ").trim();
        if (!fullText.includes("TL")) return;

        const priceMatch = fullText.match(/(\d{1,3}(?:\.\d{3})+|\d{4,})\s*TL/);
        if (!priceMatch) return;
        const price = parseTurkishPrice(priceMatch[1]);
        if (price <= 0) return;
        if (minPrice !== null && price < minPrice) return;
        if (maxPrice !== null && price > maxPrice) return;

        const cleanTitle = fullText
          .replace(/🔥\s*EN ÇOK SATAN/gi, "")
          .replace(/\d{1,3}(?:\.\d{3})*\s*TL.*$/i, "")
          .trim();
        if (!cleanTitle || cleanTitle.length < 4) return;

        if (
          queryWords.length > 0 &&
          !queryWords.some((w) => cleanTitle.toLowerCase().includes(w))
        ) {
          return;
        }

        const img = $el.find("img").attr("src") || $el.find("img").attr("data-src") || "";
        seen.add(href);
        listings.push({
          id: `getmobil-${href}`,
          title: cleanTitle,
          price,
          image: img.startsWith("//") ? `https:${img}` : img,
          source: "Getmobil",
          condition: "Yenilenmiş 2. El (12 Ay Garantili)",
          sellerName: "Getmobil",
          sellerVerified: true,
          location: "Türkiye Geneli",
          shippingText: "Ücretsiz Kargo",
          onlinePayment: true,
          url: href.startsWith("http") ? href : `https://getmobil.com${href}`,
        });
      });
    }

    return listings.slice(0, 18);
  } catch (err) {
    console.warn("Getmobil fetch skipped:", err instanceof Error ? err.message : err);
    return [];
  }
}

async function fetchAkakceRefurbishedListings(
  query: string,
  minPrice: number | null,
  maxPrice: number | null
): Promise<SecondHandListing[]> {
  if (
    !query ||
    query.trim().length < 2 ||
    !/(iphone|samsung|galaxy|xiaomi|redmi|macbook|ipad|watch|playstation|ps5|airpods)/i.test(query)
  ) {
    return [];
  }
  try {
    const searchHtml = await fetchHtml(
      `https://www.akakce.com/arama/?q=${encodeURIComponent(query)}`,
      3800
    );
    const candidates = parseSearchCandidates(searchHtml, query);
    if (candidates.length === 0) return [];

    const detailHtml = await fetchHtml(`https://www.akakce.com${candidates[0].path}`, 3800);
    const detail = parseProductDetailPage(detailHtml, candidates[0].path);

    return detail.refurbishedOffers
      .filter((o) => {
        if (minPrice !== null && o.totalPrice < minPrice) return false;
        if (maxPrice !== null && o.totalPrice > maxPrice) return false;
        return true;
      })
      .map((o) => ({
        id: `akakce-refurb-${o.id}`,
        title: o.listingTitle,
        price: o.totalPrice,
        image: detail.productImage,
        source: `${o.storeName} (Yenilenmiş)`,
        condition: "Yenilenmiş / İkinci El",
        sellerName: o.sellerName || o.storeName,
        sellerVerified: o.isOfficialSeller,
        location: "Türkiye Geneli",
        shippingText: o.deliveryEstimate,
        onlinePayment: true,
        url: o.url,
      }));
  } catch {
    return [];
  }
}

let ddgBlockedUntil = 0;

async function fetchIndexedMarketplaceListings(
  query: string,
  siteFilter: "letgo.com" | "sahibinden.com/ilan" | "dolap.com",
  mode: "new" | "used",
  minPrice: number | null,
  maxPrice: number | null
): Promise<SecondHandListing[]> {
  if (!query.trim() || Date.now() < ddgBlockedUntil) return [];
  try {
    const modeKeyword = siteFilter === "letgo.com" ? (mode === "new" ? "sıfır" : "ikinci el") : "TL";
    const searchQ = `site:${siteFilter} ${query} ${modeKeyword}`;
    const res = await fetch(`https://html.duckduckgo.com/html/?q=${encodeURIComponent(searchQ)}`, {
      headers: BROWSER_HEADERS,
      signal: AbortSignal.timeout(1200),
    });
    if (res.status === 202 || !res.ok) {
      ddgBlockedUntil = Date.now() + 10 * 60 * 1000;
      return [];
    }
    const html = await res.text();
    const $ = cheerio.load(html);
    if ($(".result").length === 0) {
      ddgBlockedUntil = Date.now() + 3 * 60 * 1000;
      return [];
    }
    const listings: SecondHandListing[] = [];

    const sourceLabel =
      siteFilter === "letgo.com"
        ? "Letgo"
        : siteFilter === "dolap.com"
          ? "Dolap"
          : "Sahibinden.com";

    $(".result").each((idx, el) => {
      if (listings.length >= 6) return;
      const $el = $(el);
      const title = $el.find(".result__title").text().replace(/\s+/g, " ").trim();
      const rawUrl = $el.find(".result__a").attr("href") || "";
      const snippet = $el.find(".result__snippet").text().replace(/\s+/g, " ").trim();

      let targetUrl = rawUrl;
      if (rawUrl.includes("uddg=")) {
        try {
          const parsed = new URL(rawUrl, "https://html.duckduckgo.com");
          targetUrl = parsed.searchParams.get("uddg") || rawUrl;
        } catch {
          targetUrl = rawUrl;
        }
      }

      const domainCheck = siteFilter.split("/")[0];
      if (!targetUrl.includes(domainCheck)) return;

      const combinedText = `${title} ${snippet}`;
      if (siteFilter === "letgo.com") {
        const looksNew = isLetgoNewListing(combinedText);
        if (mode === "new" && !looksNew) return;
        if (mode === "used" && looksNew) return;
      }

      const priceMatch = combinedText.match(/(\d{1,3}(?:\.\d{3})+)\s*TL/i);
      const parsedPrice = priceMatch ? parseTurkishPrice(priceMatch[1]) : null;
      if (parsedPrice !== null) {
        if (minPrice !== null && parsedPrice < minPrice) return;
        if (maxPrice !== null && parsedPrice > maxPrice) return;
      } else if (mode === "new") {
        return;
      }

      listings.push({
        id: `${sourceLabel.toLowerCase()}-${mode}-${idx}-${title.slice(0, 14)}`,
        title: title.replace(/\s*-\s*(Sahibinden|Letgo|Dolap).*$/i, "").trim() || query,
        price: parsedPrice,
        image: "",
        source: sourceLabel,
        condition: mode === "new" ? "Sıfır İlan" : "İkinci El İlan",
        sellerName: `${sourceLabel} Satıcısı`,
        sellerVerified: false,
        location: sourceLabel,
        shippingText:
          siteFilter === "sahibinden.com/ilan"
            ? "Elden / Param Güvende"
            : siteFilter === "dolap.com"
              ? "Dolap Kargo Koruması"
              : "Elden / Kargo",
        onlinePayment: siteFilter === "dolap.com",
        url: targetUrl,
        snippet,
      });
    });

    return listings;
  } catch {
    return [];
  }
}

const SEARCH_CACHE_TTL_MS = 5 * 60 * 1000;
const searchCache = new Map<string, { expiresAt: number; payload: unknown }>();

async function startServer() {
  const app = express();
  app.use(express.json({ limit: "1mb" }));

  app.get("/api/health", (_req, res) => {
    res.json({ ok: true, service: "EnUcuzuBul" });
  });

  app.post("/api/search", async (req, res) => {
    const rawQuery = typeof req.body?.query === "string" ? req.body.query.trim() : "";
    const productPath =
      typeof req.body?.productPath === "string" ? req.body.productPath.trim() : "";

    if (!productPath && (!rawQuery || rawQuery.length < 2)) {
      res.status(400).json({
        error: "Lütfen aramak istediğiniz ürün adını en az 2 karakter olarak yazın.",
      });
      return;
    }

    if (rawQuery.length > 160) {
      res.status(400).json({ error: "Arama sorgusu 160 karakteri geçemez." });
      return;
    }

    const cacheKey = productPath
      ? `path::${productPath}`
      : `q::${rawQuery.toLowerCase()}`;
    const cached = searchCache.get(cacheKey);
    if (cached && cached.expiresAt > Date.now()) {
      res.json(cached.payload);
      return;
    }

    try {
      // Kick off Oyuncusundan (Sıfır) & Letgo (Sıfır) immediately if rawQuery is present
      const earlyOyuncusundanPromise = rawQuery
        ? fetchOyuncusundanListings(rawQuery, null, null, "Sıfır")
        : Promise.resolve<SecondHandListing[]>([]);
      const earlyLetgoPromise = rawQuery
        ? fetchIndexedMarketplaceListings(rawQuery, "letgo.com", "new", null, null)
        : Promise.resolve<SecondHandListing[]>([]);

      let matchingProducts: MatchingProduct[] = [];
      let targetPath = productPath;

      if (!targetPath) {
        const searchUrl = `https://www.akakce.com/arama/?q=${encodeURIComponent(rawQuery)}`;
        const searchHtml = await fetchHtml(searchUrl, 4500);
        matchingProducts = parseSearchCandidates(searchHtml, rawQuery);

        if (matchingProducts.length === 0) {
          res.status(404).json({
            error: `"${rawQuery}" için canlı mağaza ilanı bulunamadı. Ürün adını biraz daha genel yazarak tekrar deneyin.`,
          });
          return;
        }
        targetPath = matchingProducts[0].path;
      }

      const safePath = targetPath.startsWith("/") ? targetPath : `/${targetPath}`;
      const productHtml = await fetchHtml(`https://www.akakce.com${safePath}`, 4500);
      const detail = parseProductDetailPage(productHtml, safePath);

      if (detail.offers.length === 0) {
        res.status(404).json({
          error: `"${detail.productTitle}" için şu anda aktif stokta olan sıfır mağaza teklifi bulunamadı.`,
        });
        return;
      }

      const baseAkakceMin = detail.offers[0].totalPrice;
      const baseTotals = detail.offers.map((o) => o.totalPrice);
      const baseAkakceMax = Math.max(...baseTotals);
      const baseAkakceAvg =
        Math.round((baseTotals.reduce((s, v) => s + v, 0) / baseTotals.length) * 100) / 100;

      const queryForExtra: string = rawQuery || String(detail.productTitle || "");
      const queryTokens: string[] = queryForExtra
        .toLowerCase()
        .split(/\s+/)
        .filter((t: string) => t.length >= 2);
      const queryWantsAccessory = ACCESSORY_REGEX.test(queryForExtra);
      const minRealisticPrice = Math.round(baseAkakceMin * 0.45);

      const [oyuncusundanNew, letgoNew, insights] = await Promise.all([
        rawQuery
          ? earlyOyuncusundanPromise
          : fetchOyuncusundanListings(queryForExtra, minRealisticPrice, null, "Sıfır"),
        rawQuery
          ? earlyLetgoPromise
          : fetchIndexedMarketplaceListings(queryForExtra, "letgo.com", "new", minRealisticPrice, null),
        generateInsightsWithGemini({
          productTitle: detail.productTitle,
          brand: detail.brand,
          category: detail.category,
          minPrice: baseAkakceMin,
          maxPrice: baseAkakceMax,
          avgPrice: baseAkakceAvg,
          cheapestStore: detail.offers[0].storeName,
        }),
      ]);

      const extraNewOffers: NormalizedOffer[] = [];

      for (const item of [...letgoNew, ...oyuncusundanNew]) {
        if (!item.price || item.price < minRealisticPrice) continue;
        const lowerTitle = item.title.toLowerCase();
        if (!queryWantsAccessory && ACCESSORY_REGEX.test(lowerTitle)) continue;
        const tokenHits = queryTokens.filter((t: string) => lowerTitle.includes(t)).length;
        if (queryTokens.length >= 2 && tokenHits < 2) continue;

        extraNewOffers.push({
          id: `new-${item.id}`,
          storeName: item.source,
          storeDomain: item.source.toLowerCase().includes("letgo")
            ? "letgo.com"
            : "oyuncusundan.com",
          sellerName: item.sellerName,
          listingTitle: item.title,
          price: item.price,
          shippingCost: 0,
          totalPrice: item.price,
          inStock: true,
          stockText: "Sıfır İlan",
          deliveryEstimate: item.shippingText || "Elden / Kargo",
          installmentNote: "",
          updatedAgo: "Canlı",
          rating: null,
          isOfficialSeller: false,
          url: item.url,
          isDirectListingUrl: true,
        });
      }

      const allOffers = [...detail.offers, ...extraNewOffers].sort(
        (a, b) => a.totalPrice - b.totalPrice
      );

      const totals = allOffers.map((o) => o.totalPrice);
      const minPrice = Math.min(...totals);
      const maxPrice = Math.max(...totals);
      const avgPrice =
        Math.round((totals.reduce((sum, val) => sum + val, 0) / totals.length) * 100) / 100;
      const savingsAmount = Math.round((maxPrice - minPrice) * 100) / 100;
      const savingsPercent = maxPrice > 0 ? Math.round((savingsAmount / maxPrice) * 100) : 0;

      if (insights.priceHistory.length > 0) {
        const lastIdx = insights.priceHistory.length - 1;
        insights.priceHistory[lastIdx] = {
          ...insights.priceHistory[lastIdx],
          minPrice: Math.round(minPrice),
          avgPrice: Math.round(avgPrice),
        };
      }

      const histMin = Math.min(...insights.priceHistory.map((p) => p.minPrice));
      const histMax = Math.max(...insights.priceHistory.map((p) => p.minPrice));
      const histAvg = Math.round(
        insights.priceHistory.reduce((sum, p) => sum + p.minPrice, 0) /
          insights.priceHistory.length
      );
      const diffFromHistAvg =
        histAvg > 0 ? Math.round(((minPrice - histAvg) / histAvg) * 100) : 0;
      const isAtPeriodLow = minPrice <= histMin * 1.01;

      let verdictLabel = "Piyasa Ortalamasında";
      let verdictTone: "great" | "neutral" | "high" = "neutral";
      if (isAtPeriodLow || diffFromHistAvg <= -5) {
        verdictLabel = isAtPeriodLow ? "Dönemin En Düşük Fiyatı" : "Ortalamanın Altında Fırsat";
        verdictTone = "great";
      } else if (diffFromHistAvg >= 5) {
        verdictLabel = "Dönem Ortalamasının Üzerinde";
        verdictTone = "high";
      }

      const cleanQ = rawQuery || detail.productTitle;
      const newMarketplaceShortcuts = [
        {
          platform: "Letgo (Sıfır)",
          label: "Letgo'da Sıfır İlanları Gör",
          description: "Kapalı kutu & hiç kullanılmamış sıfır ilanlar",
          url: `https://www.letgo.com/arama?q=${encodeURIComponent(`${cleanQ} sıfır`)}`,
        },
        {
          platform: "Oyuncusundan (Sıfır)",
          label: "Oyuncusundan Sıfır İlanlar",
          description: "Sıfır kutulu PC, ekran kartı & konsollar",
          url: `https://oyuncusundan.com/ilanlar?searchQuery=${encodeURIComponent(cleanQ)}&condition=S%C4%B1f%C4%B1r&sortBy=price_asc`,
        },
      ];

      const payload = {
        query: cleanQ,
        productTitle: detail.productTitle,
        productImage: detail.productImage,
        productUrl: detail.productUrl,
        brand: detail.brand,
        category: detail.category,
        summary: insights.summary,
        specs: insights.specs,
        capacityVariants: detail.capacityVariants,
        colorVariants: detail.colorVariants,
        matchingProducts,
        priceStats: {
          minPrice,
          maxPrice,
          avgPrice,
          savingsAmount,
          savingsPercent,
          offerCount: allOffers.length,
          totalMarketOffers: detail.totalMarketOffers + extraNewOffers.length,
        },
        priceHistory: insights.priceHistory,
        historyAnalysis: {
          periodMin: histMin,
          periodMax: histMax,
          periodAvg: histAvg,
          diffFromAvgPercent: diffFromHistAvg,
          verdictLabel,
          verdictTone,
        },
        offers: allOffers,
        newMarketplaceShortcuts,
        alternatives: insights.alternatives,
        dataSourceLabel: "Canlı Sıfır Mağaza İlanları",
        searchedAt: new Date().toISOString(),
      };

      searchCache.set(cacheKey, {
        expiresAt: Date.now() + SEARCH_CACHE_TTL_MS,
        payload,
      });

      res.json(payload);
    } catch (error) {
      console.error("EnUcuzuBul live search error:", error);
      res.status(502).json({
        error: "Canlı mağaza ilanları şu anda çekilemedi. Lütfen birkaç saniye sonra tekrar deneyin.",
      });
    }
  });

  app.post("/api/second-hand", async (req, res) => {
    const rawQuery = typeof req.body?.query === "string" ? req.body.query.trim() : "";
    const minPriceRaw = Number(req.body?.minPrice);
    const maxPriceRaw = Number(req.body?.maxPrice);

    const minPrice = Number.isFinite(minPriceRaw) && minPriceRaw > 0 ? Math.round(minPriceRaw) : null;
    const maxPrice = Number.isFinite(maxPriceRaw) && maxPriceRaw > 0 ? Math.round(maxPriceRaw) : null;

    if (!rawQuery && minPrice === null && maxPrice === null) {
      res.status(400).json({
        error: "Lütfen aranacak ürün adını veya bir fiyat aralığı girin.",
      });
      return;
    }

    const cacheKey = `2el::${rawQuery.toLowerCase()}::${minPrice ?? ""}::${maxPrice ?? ""}`;
    const cached = searchCache.get(cacheKey);
    if (cached && cached.expiresAt > Date.now()) {
      res.json(cached.payload);
      return;
    }

    try {
      const [
        oyuncusundanUsed,
        getmobilList,
        akakceRefurbList,
        letgoUsedList,
        sahibindenList,
        dolapList,
      ] = await Promise.all([
        fetchOyuncusundanListings(rawQuery, minPrice, maxPrice, "İkinci El"),
        fetchGetmobilListings(rawQuery, minPrice, maxPrice),
        rawQuery ? fetchAkakceRefurbishedListings(rawQuery, minPrice, maxPrice) : Promise.resolve([]),
        rawQuery
          ? fetchIndexedMarketplaceListings(rawQuery, "letgo.com", "used", minPrice, maxPrice)
          : Promise.resolve([]),
        rawQuery
          ? fetchIndexedMarketplaceListings(rawQuery, "sahibinden.com/ilan", "used", minPrice, maxPrice)
          : Promise.resolve([]),
        rawQuery
          ? fetchIndexedMarketplaceListings(rawQuery, "dolap.com", "used", minPrice, maxPrice)
          : Promise.resolve([]),
      ]);

      const combinedRaw = [
        ...oyuncusundanUsed,
        ...getmobilList,
        ...akakceRefurbList,
        ...letgoUsedList,
        ...sahibindenList,
        ...dolapList,
      ];

      // Deduplicate by URL and strictly keep items within budget
      const seenUrls = new Set<string>();
      const combined = combinedRaw
        .filter((item) => {
          if (seenUrls.has(item.url)) return false;
          seenUrls.add(item.url);
          if (item.price !== null) {
            if (minPrice !== null && item.price < minPrice) return false;
            if (maxPrice !== null && item.price > maxPrice) return false;
          }
          return true;
        })
        .sort((a, b) => {
          if (a.price !== null && b.price !== null) return a.price - b.price;
          if (a.price !== null) return -1;
          if (b.price !== null) return 1;
          return 0;
        });

      const numericPrices = combined
        .map((l) => l.price)
        .filter((p): p is number => typeof p === "number" && p > 0);

      const qEnc = encodeURIComponent(rawQuery || "ikinci el");
      const sahibindenParams = new URLSearchParams();
      if (rawQuery) sahibindenParams.set("query_text", rawQuery);
      if (minPrice !== null) sahibindenParams.set("price_min", String(minPrice));
      if (maxPrice !== null) sahibindenParams.set("price_max", String(maxPrice));
      sahibindenParams.set("sorting", "price_asc");

      const oyuncuParams = new URLSearchParams();
      if (rawQuery) oyuncuParams.set("searchQuery", rawQuery);
      if (minPrice !== null) oyuncuParams.set("minPrice", String(minPrice));
      if (maxPrice !== null) oyuncuParams.set("maxPrice", String(maxPrice));
      oyuncuParams.set("condition", "İkinci El");
      oyuncuParams.set("sortBy", "price_asc");

      const letgoParams = new URLSearchParams();
      letgoParams.set("q", rawQuery || "ikinci el");
      letgoParams.set("sorting", "asc-price");
      if (minPrice !== null && maxPrice !== null) {
        letgoParams.set("filter", `price_between_${minPrice}_to_${maxPrice}`);
      } else if (minPrice !== null) {
        letgoParams.set("filter", `price_from_${minPrice}`);
      } else if (maxPrice !== null) {
        letgoParams.set("filter", `price_to_${maxPrice}`);
      }

      const rangeText =
        minPrice !== null && maxPrice !== null
          ? `${new Intl.NumberFormat("tr-TR").format(minPrice)} – ${new Intl.NumberFormat("tr-TR").format(maxPrice)} TL`
          : minPrice !== null
            ? `${new Intl.NumberFormat("tr-TR").format(minPrice)} TL üzeri`
            : maxPrice !== null
              ? `${new Intl.NumberFormat("tr-TR").format(maxPrice)} TL altı`
              : "Tüm fiyatlar";

      const shortcuts = [
        {
          platform: "Letgo (2. El)",
          label: "Letgo 2. El İlanları",
          description: `${rangeText} · En ucuz sıralı`,
          url: `https://www.letgo.com/arama?${letgoParams.toString()}`,
        },
        {
          platform: "Sahibinden.com",
          label: "Sahibinden'de Aç",
          description: `${rangeText} · En ucuz sıralı`,
          url: `https://www.sahibinden.com/kelime-ile-arama?${sahibindenParams.toString()}`,
        },
        {
          platform: "Oyuncusundan.com",
          label: "Oyuncusundan'da Aç",
          description: `${rangeText} · Güvenli 2. el`,
          url: `https://oyuncusundan.com/ilanlar?${oyuncuParams.toString()}`,
        },
        {
          platform: "Getmobil",
          label: "Getmobil'de Aç",
          description: "12 ay garantili yenilenmiş 2. el",
          url: `https://getmobil.com/satin-al/?search=${qEnc}`,
        },
        {
          platform: "EasyCep",
          label: "EasyCep'te Aç",
          description: "Garantili yenilenmiş 2. el cihazlar",
          url: `https://easycep.com/arama?q=${qEnc}`,
        },
        {
          platform: "Dolap",
          label: "Dolap'ta Ara",
          description: "Güvenli alıcı korumalı 2. el",
          url: `https://dolap.com/ara?q=${qEnc}`,
        },
      ];

      const payload = {
        query: rawQuery,
        minPrice,
        maxPrice,
        listings: combined,
        shortcuts,
        stats: {
          totalFound: combined.length,
          minPrice: numericPrices.length > 0 ? Math.min(...numericPrices) : null,
          maxPrice: numericPrices.length > 0 ? Math.max(...numericPrices) : null,
          avgPrice:
            numericPrices.length > 0
              ? Math.round(numericPrices.reduce((s, p) => s + p, 0) / numericPrices.length)
              : null,
        },
        searchedAt: new Date().toISOString(),
      };

      searchCache.set(cacheKey, {
        expiresAt: Date.now() + SEARCH_CACHE_TTL_MS,
        payload,
      });

      res.json(payload);
    } catch (error) {
      console.error("EnUcuzuBul second-hand search error:", error);
      res.status(502).json({
        error: "İkinci el ilanları şu anda getirilemedi. Lütfen tekrar deneyin.",
      });
    }
  });

  if (isProduction) {
    const distPath = path.resolve(__dirname, "dist");
    app.use(express.static(distPath));
    app.get("/{*path}", (_req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  } else {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);

    app.get("/{*path}", async (req, res, next) => {
      try {
        const indexPath = path.resolve(__dirname, "index.html");
        let template = fs.readFileSync(indexPath, "utf-8");
        template = await vite.transformIndexHtml(req.originalUrl, template);
        res.status(200).set({ "Content-Type": "text/html" }).end(template);
      } catch (err) {
        next(err);
      }
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`EnUcuzuBul sunucusu http://0.0.0.0:${PORT} adresinde çalışıyor.`);
  });
}

startServer().catch((err) => {
  console.error("Sunucu başlatılamadı:", err);
  process.exit(1);
});
