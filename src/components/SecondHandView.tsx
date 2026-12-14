import { useEffect, useMemo, useState } from "react";
import { motion } from "motion/react";
import {
  ArrowLeft,
  CheckCircle2,
  ExternalLink,
  MapPin,
  Search,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Truck,
} from "lucide-react";
import type { SecondHandListing, SecondHandResult } from "../types";
import { formatFullDateTR, formatTRY, getStoreMonogram } from "../utils/format";

interface SecondHandViewProps {
  result: SecondHandResult;
  compactMode: boolean;
  showImages: boolean;
  defaultOnlyOnlinePayment: boolean;
  onBackToExplore: () => void;
  onUpdatePriceFilter: (minPrice: number | null, maxPrice: number | null) => void;
}

type SortDir = "cheapest" | "expensive";

export function SecondHandView({
  result,
  compactMode,
  showImages,
  defaultOnlyOnlinePayment,
  onBackToExplore,
  onUpdatePriceFilter,
}: SecondHandViewProps) {
  const [selectedSource, setSelectedSource] = useState<string>("Tümü");
  const [sortDir, setSortDir] = useState<SortDir>("cheapest");
  const [filterText, setFilterText] = useState<string>("");
  const [onlyOnlinePayment, setOnlyOnlinePayment] = useState<boolean>(defaultOnlyOnlinePayment);

  useEffect(() => {
    setOnlyOnlinePayment(defaultOnlyOnlinePayment);
  }, [defaultOnlyOnlinePayment]);

  const sources = useMemo(() => {
    const unique = Array.from(new Set(result.listings.map((l) => l.source)));
    return ["Tümü", ...unique];
  }, [result.listings]);

  const filteredListings = useMemo(() => {
    let list = [...result.listings];
    if (selectedSource !== "Tümü") {
      list = list.filter((l) => l.source === selectedSource);
    }
    if (onlyOnlinePayment) {
      list = list.filter((l) => l.onlinePayment);
    }
    if (filterText.trim()) {
      const q = filterText.trim().toLowerCase();
      list = list.filter(
        (l) =>
          l.title.toLowerCase().includes(q) ||
          l.location.toLowerCase().includes(q) ||
          l.sellerName.toLowerCase().includes(q) ||
          l.source.toLowerCase().includes(q)
      );
    }

    list.sort((a, b) => {
      if (a.price !== null && b.price !== null) {
        return sortDir === "cheapest" ? a.price - b.price : b.price - a.price;
      }
      if (a.price !== null) return -1;
      if (b.price !== null) return 1;
      return 0;
    });

    return list;
  }, [result.listings, selectedSource, onlyOnlinePayment, filterText, sortDir]);

  const rangeLabel = useMemo(() => {
    if (result.minPrice !== null && result.maxPrice !== null) {
      return `${formatTRY(result.minPrice)} – ${formatTRY(result.maxPrice)}`;
    }
    if (result.minPrice !== null) return `${formatTRY(result.minPrice)} ve üzeri`;
    if (result.maxPrice !== null) return `${formatTRY(result.maxPrice)} ve altı`;
    return "Tüm Fiyatlar";
  }, [result.minPrice, result.maxPrice]);

  const letgoShortcut = useMemo(
    () => result.shortcuts.find((s) => s.platform.toLowerCase().includes("letgo")),
    [result.shortcuts]
  );

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.18 }}
      className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-7 sm:py-9"
    >
      {/* Üst Başlık */}
      <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
        <button
          type="button"
          onClick={onBackToExplore}
          className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 dark:text-slate-300 hover:text-indigo-700 dark:hover:text-indigo-400 transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Aramaya Dön</span>
        </button>

        <div className="text-xs text-slate-500 dark:text-slate-400">
          İkinci El Modu · {formatFullDateTR(result.searchedAt)}
        </div>
      </div>

      {/* Renkli Başlık ve Hızlı Bütçe Seçici */}
      <div className="bg-gradient-to-br from-indigo-50/70 via-white to-rose-50/60 dark:from-indigo-950/50 dark:via-slate-900 dark:to-rose-950/30 border border-indigo-200/80 dark:border-indigo-800/70 rounded-2xl p-6 mb-7 shadow-[0_6px_25px_rgba(79,70,229,0.06)]">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-bold text-indigo-700 dark:text-indigo-300 mb-1">
              <Sparkles className="w-3.5 h-3.5 text-rose-500" aria-hidden="true" />
              <span>Güvenilir 2. El & Yenilenmiş Canlı İlanlar · Bütçe: {rangeLabel}</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white text-balance">
              {result.query ? `"${result.query}" İkinci El İlanları` : "En Ucuz İkinci El İlanlar"}
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {[
              { label: "Tümü", min: null, max: null },
              { label: "10k – 20k TL", min: 10000, max: 20000 },
              { label: "20k – 50k TL", min: 20000, max: 50000 },
              { label: "50k+ TL", min: 50000, max: null },
            ].map((preset) => {
              const active = result.minPrice === preset.min && result.maxPrice === preset.max;
              return (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => onUpdatePriceFilter(preset.min, preset.max)}
                  className={`px-3.5 py-2 text-xs font-semibold rounded-xl border transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? "bg-gradient-to-r from-indigo-600 to-violet-600 text-white border-transparent shadow-xs"
                      : "bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-indigo-300"
                  }`}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Renkli 4 Sütunlu İstatistik Şeridi */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mt-6 pt-6 border-t border-indigo-100/80 dark:border-slate-800">
          <div className="bg-white/90 dark:bg-slate-900/90 border border-emerald-200/80 dark:border-emerald-800/70 rounded-xl p-4">
            <div className="text-xs font-medium text-emerald-800 dark:text-emerald-300">
              En Ucuz İkinci El
            </div>
            <div className="text-xl font-bold text-emerald-700 dark:text-emerald-400 font-mono-tabular mt-1">
              {result.stats.minPrice !== null ? formatTRY(result.stats.minPrice) : "—"}
            </div>
          </div>
          <div className="bg-white/90 dark:bg-slate-900/90 border border-indigo-200/80 dark:border-indigo-800/70 rounded-xl p-4">
            <div className="text-xs font-medium text-indigo-900 dark:text-indigo-300">
              Fiyat Aralığı
            </div>
            <div className="text-lg font-bold text-slate-900 dark:text-white font-mono-tabular mt-1">
              {result.stats.minPrice !== null && result.stats.maxPrice !== null
                ? `${formatTRY(result.stats.minPrice)} – ${formatTRY(result.stats.maxPrice)}`
                : rangeLabel}
            </div>
          </div>
          <div className="bg-white/90 dark:bg-slate-900/90 border border-amber-200/80 dark:border-amber-800/70 rounded-xl p-4">
            <div className="text-xs font-medium text-amber-900 dark:text-amber-300">
              Ortalama 2. El Fiyat
            </div>
            <div className="text-xl font-bold text-amber-700 dark:text-amber-400 font-mono-tabular mt-1">
              {result.stats.avgPrice !== null ? formatTRY(result.stats.avgPrice) : "—"}
            </div>
          </div>
          <div className="bg-white/90 dark:bg-slate-900/90 border border-rose-200/80 dark:border-rose-800/70 rounded-xl p-4">
            <div className="text-xs font-medium text-rose-900 dark:text-rose-300">
              Bulunan Canlı İlan
            </div>
            <div className="text-xl font-bold text-rose-600 dark:text-rose-400 font-mono-tabular mt-1">
              {result.stats.totalFound}
            </div>
          </div>
        </div>
      </div>

      {/* Letgo Bütçe Filtreli 2. El Vurgusu */}
      {letgoShortcut && (
        <div className="mb-7 bg-gradient-to-r from-rose-500 via-rose-600 to-orange-500 rounded-2xl p-5 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-md shadow-rose-500/15">
          <div className="flex items-center gap-4 min-w-0">
            <div className="w-12 h-12 rounded-xl bg-white text-rose-600 flex items-center justify-center text-sm font-extrabold shrink-0 shadow-xs">
              LG
            </div>
            <div className="min-w-0">
              <div className="text-xs font-semibold text-rose-100">
                Letgo İkinci El · {rangeLabel}
              </div>
              <div className="text-base sm:text-lg font-bold text-white truncate">
                {result.query
                  ? `"${result.query}" Letgo 2. El İlanlarını Bütçenle Gör`
                  : "Letgo'daki En Ucuz 2. El İlanları Gör"}
              </div>
            </div>
          </div>

          <a
            href={letgoShortcut.url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-bold text-rose-700 bg-white hover:bg-rose-50 rounded-xl transition-colors whitespace-nowrap shrink-0 shadow-xs"
          >
            <span>Letgo&apos;da İlanları Aç</span>
            <ExternalLink className="w-4 h-4" aria-hidden="true" />
          </a>
        </div>
      )}

      {/* Güvenilir 2. El Sitelerinin Tamamı */}
      <div className="mb-7">
        <div className="text-xs font-semibold text-slate-600 dark:text-slate-300 mb-2.5">
          Güvenilir 2. El Sitelerinde Seçili Bütçeyle Doğrudan Ara
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {result.shortcuts.map((sc) => {
            const monogram = getStoreMonogram(sc.platform);
            return (
              <a
                key={sc.platform}
                href={sc.url}
                target="_blank"
                rel="noopener noreferrer"
                className="group bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 hover:border-indigo-400 dark:hover:border-indigo-500 rounded-2xl p-4 flex items-center justify-between gap-3 transition-all hover:shadow-sm"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div
                    className={`w-10 h-10 rounded-xl flex items-center justify-center text-xs font-bold shrink-0 shadow-xs ${monogram.bgClass} ${monogram.textClass}`}
                  >
                    {monogram.initials}
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-slate-900 dark:text-white group-hover:text-indigo-700 dark:group-hover:text-indigo-400 truncate">
                      {sc.platform}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                      {sc.description}
                    </div>
                  </div>
                </div>
                <ExternalLink
                  className="w-4 h-4 text-slate-400 group-hover:text-indigo-600 shrink-0"
                  aria-hidden="true"
                />
              </a>
            );
          })}
        </div>
      </div>

      {/* İlan Filtre Çubuğu */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-2xl overflow-hidden shadow-[0_4px_20px_rgba(15,23,42,0.04)]">
        <div className="p-5 sm:p-6 border-b border-slate-200/80 dark:border-slate-800 bg-gradient-to-r from-slate-50/80 via-white to-indigo-50/40 dark:from-slate-900 dark:via-slate-900 dark:to-indigo-950/30 flex flex-col gap-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="relative flex-1 max-w-md">
              <Search
                className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={filterText}
                onChange={(e) => setFilterText(e.target.value)}
                placeholder="İlan başlığı, şehir veya satıcıda filtrele..."
                aria-label="İkinci el ilanlarda ara"
                className="w-full pl-10 pr-4 py-2 text-sm bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-indigo-600"
              />
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-300 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={onlyOnlinePayment}
                  onChange={(e) => setOnlyOnlinePayment(e.target.checked)}
                  className="w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-600"
                />
                <span>Yalnızca güvenli ödeme</span>
              </label>

              <div className="inline-flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl self-start">
                <button
                  type="button"
                  onClick={() => setSortDir("cheapest")}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    sortDir === "cheapest"
                      ? "bg-white dark:bg-slate-700 text-indigo-700 dark:text-indigo-300 shadow-xs"
                      : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                  }`}
                >
                  En Ucuz Önce
                </button>
                <button
                  type="button"
                  onClick={() => setSortDir("expensive")}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    sortDir === "expensive"
                      ? "bg-white dark:bg-slate-700 text-indigo-700 dark:text-indigo-300 shadow-xs"
                      : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                  }`}
                >
                  En Yüksek Önce
                </button>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {sources.map((src) => {
              const active = selectedSource === src;
              return (
                <button
                  key={src}
                  type="button"
                  onClick={() => setSelectedSource(src)}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? "bg-gradient-to-r from-indigo-600 to-violet-600 text-white border-transparent"
                      : "bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-indigo-300"
                  }`}
                >
                  {src}
                </button>
              );
            })}
          </div>
        </div>

        {/* İlan Kartları */}
        {filteredListings.length === 0 ? (
          <div className="p-10 text-center">
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Bu fiyat aralığında doğrudan çekilebilen canlı 2. el ilan bulunamadı. Yukarıdaki{" "}
              <strong>Letgo (2. El)</strong>, <strong>Sahibinden.com</strong>,{" "}
              <strong>Oyuncusundan.com</strong>, <strong>Getmobil</strong>,{" "}
              <strong>EasyCep</strong> ve <strong>Dolap</strong> bağlantılarıyla seçili bütçedeki
              tüm ilanlara tek tıkla ulaşabilirsiniz.
            </p>
          </div>
        ) : (
          <div
            className={`grid grid-cols-1 md:grid-cols-2 ${
              compactMode ? "lg:grid-cols-4 gap-3.5 p-4 sm:p-5" : "lg:grid-cols-3 gap-5 p-5 sm:p-6"
            }`}
          >
            {filteredListings.map((item, idx) => (
              <SecondHandCard
                key={item.id}
                item={item}
                compactMode={compactMode}
                showImages={showImages}
                isCheapest={idx === 0 && sortDir === "cheapest" && item.price !== null}
              />
            ))}
          </div>
        )}
      </div>
    </motion.div>
  );
}

function SecondHandCard({
  item,
  compactMode,
  showImages,
  isCheapest,
}: {
  item: SecondHandListing;
  compactMode: boolean;
  showImages: boolean;
  isCheapest: boolean;
}) {
  const [imgErr, setImgErr] = useState(false);
  const monogram = getStoreMonogram(item.source);

  return (
    <article
      className={`flex flex-col justify-between bg-white dark:bg-slate-900 border rounded-2xl overflow-hidden transition-all hover:-translate-y-0.5 hover:shadow-md ${
        isCheapest
          ? "border-emerald-400 ring-2 ring-emerald-500/20 shadow-sm"
          : "border-slate-200/90 dark:border-slate-800"
      }`}
    >
      <div>
        {/* Görsel */}
        {showImages && (
          <div className="aspect-[4/3] w-full bg-gradient-to-br from-slate-50 to-indigo-50/40 dark:from-slate-800 dark:to-slate-800/80 border-b border-slate-100 dark:border-slate-800 flex items-center justify-center overflow-hidden">
            {item.image && !imgErr ? (
              <img
                src={item.image}
                alt={item.title}
                referrerPolicy="no-referrer"
                onError={() => setImgErr(true)}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="flex flex-col items-center justify-center text-slate-400 gap-2 p-4 text-center">
                <div
                  className={`w-12 h-12 rounded-2xl flex items-center justify-center text-sm font-bold shadow-xs ${monogram.bgClass} ${monogram.textClass}`}
                >
                  {monogram.initials}
                </div>
                <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                  {item.source}
                </span>
              </div>
            )}
          </div>
        )}

        <div className={compactMode ? "p-3.5" : "p-5"}>
          {/* Kaynak & Durum Metni */}
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
            <span className="inline-flex items-center gap-1.5 font-bold text-slate-900 dark:text-white">
              <span className={`w-2 h-2 rounded-full ${monogram.bgClass}`} aria-hidden="true" />
              {item.source}
            </span>
            <span aria-hidden="true">·</span>
            <span>{item.condition}</span>
            {isCheapest && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-bold text-emerald-700 dark:text-emerald-400">
                  En Ucuz 2. El
                </span>
              </>
            )}
          </div>

          <h2 className="text-base font-bold text-slate-900 dark:text-white mt-1.5 line-clamp-2">
            {item.title}
          </h2>

          {item.snippet && (
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5 line-clamp-2">
              {item.snippet}
            </p>
          )}

          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 dark:text-slate-400 mt-3">
            <span className="inline-flex items-center gap-1">
              <MapPin className="w-3.5 h-3.5 text-rose-500" aria-hidden="true" />
              {item.location}
            </span>
            <span className="inline-flex items-center gap-1">
              <Truck className="w-3.5 h-3.5 text-sky-500" aria-hidden="true" />
              {item.shippingText}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600 dark:text-slate-300 mt-2">
            <span className="inline-flex items-center gap-1">
              {item.sellerVerified ? (
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" />
              ) : (
                <ShoppingBag className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
              )}
              {item.sellerName}
            </span>
            {item.onlinePayment && (
              <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400 font-semibold">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" />
                Güvenli Ödeme
              </span>
            )}
          </div>
        </div>
      </div>

      <div
        className={`px-5 py-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3 ${
          isCheapest
            ? "bg-emerald-50/70 dark:bg-emerald-950/35"
            : "bg-slate-50/70 dark:bg-slate-800/40"
        }`}
      >
        <div>
          <div
            className={`text-lg font-bold font-mono-tabular ${
              isCheapest ? "text-emerald-700 dark:text-emerald-400" : "text-slate-900 dark:text-white"
            }`}
          >
            {item.price !== null ? formatTRY(item.price) : "İlanda Gör"}
          </div>
          {item.originalPrice && item.price && item.originalPrice > item.price && (
            <div className="text-xs text-slate-400 line-through font-mono-tabular">
              {formatTRY(item.originalPrice)}
            </div>
          )}
        </div>

        <a
          href={item.url}
          target="_blank"
          rel="noopener noreferrer"
          className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-xl transition-all whitespace-nowrap shrink-0 ${
            isCheapest
              ? "bg-gradient-to-r from-emerald-600 to-teal-600 text-white hover:from-emerald-700 hover:to-teal-700 shadow-xs"
              : "bg-gradient-to-r from-indigo-600 to-violet-600 text-white hover:from-indigo-700 hover:to-violet-700"
          }`}
        >
          <span>İlana Git</span>
          <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
        </a>
      </div>
    </article>
  );
}
