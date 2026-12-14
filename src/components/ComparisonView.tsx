import { useEffect, useMemo, useState } from "react";
import { motion } from "motion/react";
import {
  ArrowLeft,
  Bookmark,
  BookmarkCheck,
  Check,
  Clock,
  ExternalLink,
  Package,
  Search,
  ShoppingBag,
  Sparkles,
  Truck,
} from "lucide-react";
import type { ComparisonResult, Offer } from "../types";
import { formatFullDateTR, formatTRY, getStoreMonogram } from "../utils/format";
import { PriceHistoryChart, type RangeKey } from "./PriceHistoryChart";

interface ComparisonViewProps {
  result: ComparisonResult;
  isWatched: boolean;
  defaultSortMode: SortMode;
  defaultOnlyInStock: boolean;
  defaultChartRange: RangeKey;
  showPriceDiff: boolean;
  compactMode: boolean;
  showImages: boolean;
  showPriceHistoryChart: boolean;
  maxOfferCount: 8 | 16 | 0;
  onToggleWatch: () => void;
  onBackToExplore: () => void;
  onSearchProduct: (query: string, productPath?: string) => void;
}

export type SortMode = "cheapest" | "freeShipping" | "inStockFirst";

export function ComparisonView({
  result,
  isWatched,
  defaultSortMode,
  defaultOnlyInStock,
  defaultChartRange,
  showPriceDiff,
  compactMode,
  showImages,
  showPriceHistoryChart,
  maxOfferCount,
  onToggleWatch,
  onBackToExplore,
  onSearchProduct,
}: ComparisonViewProps) {
  const [sortMode, setSortMode] = useState<SortMode>(defaultSortMode);
  const [selectedStore, setSelectedStore] = useState<string>("Tümü");
  const [offerFilterText, setOfferFilterText] = useState<string>("");
  const [onlyInStock, setOnlyInStock] = useState<boolean>(defaultOnlyInStock);
  const [imgError, setImgError] = useState<boolean>(false);

  useEffect(() => {
    setSortMode(defaultSortMode);
  }, [defaultSortMode]);

  useEffect(() => {
    setOnlyInStock(defaultOnlyInStock);
  }, [defaultOnlyInStock]);

  useEffect(() => {
    setImgError(false);
  }, [result.productImage]);

  const uniqueStores = useMemo(() => {
    const names = Array.from(new Set(result.offers.map((o) => o.storeName)));
    return ["Tümü", ...names];
  }, [result.offers]);

  const filteredOffers = useMemo(() => {
    let list = [...result.offers];
    if (selectedStore !== "Tümü") {
      list = list.filter((o) => o.storeName === selectedStore);
    }
    if (onlyInStock) {
      list = list.filter((o) => o.inStock);
    }
    if (offerFilterText.trim()) {
      const q = offerFilterText.trim().toLowerCase();
      list = list.filter(
        (o) =>
          o.listingTitle.toLowerCase().includes(q) ||
          o.storeName.toLowerCase().includes(q) ||
          o.sellerName.toLowerCase().includes(q)
      );
    }

    if (sortMode === "freeShipping") {
      list = list.sort((a, b) => {
        if (a.shippingCost === 0 && b.shippingCost !== 0) return -1;
        if (a.shippingCost !== 0 && b.shippingCost === 0) return 1;
        return a.totalPrice - b.totalPrice;
      });
    } else if (sortMode === "inStockFirst") {
      list = list.sort((a, b) => {
        if (a.inStock && !b.inStock) return -1;
        if (!a.inStock && b.inStock) return 1;
        return a.totalPrice - b.totalPrice;
      });
    } else {
      list = list.sort((a, b) => a.totalPrice - b.totalPrice);
    }
    if (maxOfferCount > 0) {
      return list.slice(0, maxOfferCount);
    }
    return list;
  }, [result.offers, selectedStore, onlyInStock, offerFilterText, sortMode, maxOfferCount]);

  const cheapestOffer: Offer | undefined = result.offers[0];

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.18 }}
      className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-7 sm:py-9"
    >
      {/* Üst Geri Dönüş */}
      <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
        <button
          type="button"
          onClick={onBackToExplore}
          className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 dark:text-slate-300 hover:text-emerald-700 dark:hover:text-emerald-400 transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Aramaya Dön</span>
        </button>

        <div className="text-xs text-slate-500 dark:text-slate-400">
          {result.dataSourceLabel} · {formatFullDateTR(result.searchedAt)}
        </div>
      </div>

      {/* Eşleşen Diğer Gerçek Ürün Modelleri */}
      {result.matchingProducts.length > 1 && (
        <div className="mb-6">
          <div className="text-xs font-semibold text-slate-600 dark:text-slate-300 mb-2.5">
            Aramanızla eşleşen diğer sıfır modeller ({result.matchingProducts.length})
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-2.5">
            {result.matchingProducts.slice(0, 6).map((mp) => {
              const isCurrent = result.productUrl.endsWith(mp.path);
              return (
                <button
                  key={mp.id}
                  type="button"
                  onClick={() => onSearchProduct(mp.title, mp.path)}
                  className={`text-left p-2.5 rounded-xl border transition-all cursor-pointer flex items-center gap-2.5 ${
                    isCurrent
                      ? "bg-gradient-to-br from-emerald-50 to-teal-50 dark:from-emerald-950/60 dark:to-teal-950/60 border-emerald-500 ring-1 ring-emerald-500/25 shadow-xs"
                      : "bg-white dark:bg-slate-900 border-slate-200/90 dark:border-slate-800 hover:border-emerald-300 dark:hover:border-emerald-700"
                  }`}
                >
                  <div className="w-10 h-10 rounded-lg bg-white border border-slate-100 shrink-0 overflow-hidden flex items-center justify-center">
                    {mp.image ? (
                      <img
                        src={mp.image}
                        alt={mp.title}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-contain p-0.5"
                      />
                    ) : (
                      <ShoppingBag className="w-4 h-4 text-slate-400" aria-hidden="true" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-medium text-slate-900 dark:text-slate-100 line-clamp-1">
                      {mp.title}
                    </div>
                    <div className="text-[11px] font-bold text-emerald-700 dark:text-emerald-400 font-mono-tabular mt-0.5">
                      {formatTRY(mp.minPrice)}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Renkli Ürün Hero Kartı */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-2xl p-5 sm:p-7 mb-7 shadow-[0_6px_25px_rgba(15,23,42,0.04)]">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-stretch">
          {/* Sol: Gerçek Ürün Görseli */}
          {showImages && (
            <div className="lg:col-span-4 flex items-center justify-center bg-gradient-to-br from-emerald-50/70 via-white to-sky-50/70 dark:from-slate-800 dark:via-slate-800/90 dark:to-slate-800 border border-slate-100 dark:border-slate-700 rounded-2xl p-6 min-h-[240px]">
              {result.productImage && !imgError ? (
                <div className="bg-white rounded-xl p-3 shadow-xs">
                  <img
                    src={result.productImage}
                    alt={result.productTitle}
                    referrerPolicy="no-referrer"
                    onError={() => setImgError(true)}
                    className="max-h-56 w-auto object-contain"
                  />
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center text-center text-slate-400 gap-2">
                  <ShoppingBag className="w-10 h-10 text-emerald-500" aria-hidden="true" />
                  <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                    {result.productTitle}
                  </span>
                </div>
              )}
            </div>
          )}

          {/* Sağ: Başlık, Varyantlar ve En İyi Teklif Modülü */}
          <div className={`${showImages ? "lg:col-span-8" : "lg:col-span-12"} flex flex-col justify-between gap-5`}>
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-slate-500 dark:text-slate-400 mb-2">
                <span className="text-emerald-700 dark:text-emerald-400 font-semibold">
                  {result.category}
                </span>
                {result.brand && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>{result.brand}</span>
                  </>
                )}
                <span aria-hidden="true">·</span>
                <span>{result.priceStats.totalMarketOffers} sıfır satıcı teklifi</span>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white text-balance">
                  {result.productTitle}
                </h1>

                <button
                  type="button"
                  onClick={onToggleWatch}
                  className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-xl border transition-all whitespace-nowrap shrink-0 self-start cursor-pointer ${
                    isWatched
                      ? "bg-amber-50 dark:bg-amber-950/50 text-amber-900 dark:text-amber-300 border-amber-300 dark:border-amber-700 hover:bg-amber-100"
                      : "bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-emerald-400"
                  }`}
                >
                  {isWatched ? (
                    <>
                      <BookmarkCheck className="w-4 h-4 text-amber-600 dark:text-amber-400" aria-hidden="true" />
                      <span>Takip Listesinde</span>
                    </>
                  ) : (
                    <>
                      <Bookmark className="w-4 h-4 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                      <span>Fiyatı Takip Et</span>
                    </>
                  )}
                </button>
              </div>

              {/* Kapasite / Model Seçenekleri */}
              {result.capacityVariants.length > 1 && (
                <div className="mt-4">
                  <div className="text-xs text-slate-500 dark:text-slate-400 mb-2">Seçenekler</div>
                  <div className="flex flex-wrap items-center gap-2">
                    {result.capacityVariants.map((variant) => (
                      <button
                        key={variant.path}
                        type="button"
                        onClick={() => onSearchProduct(result.productTitle, variant.path)}
                        className={`px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          variant.active
                            ? "bg-gradient-to-r from-emerald-600 to-teal-600 text-white border-transparent shadow-xs"
                            : "bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-emerald-300"
                        }`}
                      >
                        {variant.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Renk Seçenekleri */}
              {result.colorVariants.length > 0 && (
                <div className="mt-4">
                  <div className="text-xs text-slate-500 dark:text-slate-400 mb-2">
                    Renk & Varyantlar
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {result.colorVariants.map((variant) => (
                      <button
                        key={variant.path}
                        type="button"
                        onClick={() => onSearchProduct(result.productTitle, variant.path)}
                        className={`inline-flex items-center gap-2 px-3 py-1.5 text-xs rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          variant.active
                            ? "bg-gradient-to-r from-emerald-600 to-teal-600 text-white border-transparent shadow-xs"
                            : "bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-emerald-300"
                        }`}
                      >
                        <span className="font-medium">{variant.label}</span>
                        {variant.priceText && (
                          <span
                            className={`font-mono-tabular ${
                              variant.active
                                ? "text-emerald-100"
                                : "text-slate-500 dark:text-slate-400"
                            }`}
                          >
                            {variant.priceText}
                          </span>
                        )}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* En Ucuz Sıfır İlan Vurgusu */}
            {cheapestOffer && (
              <div className="bg-gradient-to-r from-emerald-600 via-teal-600 to-cyan-600 rounded-2xl p-5 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-md shadow-emerald-600/15">
                <div>
                  <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-100">
                    <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>
                      En Ucuz Sıfır İlan · {cheapestOffer.storeName}
                      {cheapestOffer.sellerName !== cheapestOffer.storeName
                        ? ` / ${cheapestOffer.sellerName}`
                        : ""}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-baseline gap-3 mt-1">
                    <span className="text-2xl sm:text-3xl font-bold text-white font-mono-tabular">
                      {formatTRY(cheapestOffer.totalPrice)}
                    </span>
                    <span className="text-xs text-emerald-100">
                      {cheapestOffer.shippingCost === 0
                        ? "Ücretsiz kargo"
                        : `+${formatTRY(cheapestOffer.shippingCost)} kargo`}
                      {cheapestOffer.updatedAgo ? ` · ${cheapestOffer.updatedAgo}` : ""}
                    </span>
                  </div>
                </div>

                <a
                  href={cheapestOffer.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-bold text-emerald-900 bg-white hover:bg-emerald-50 rounded-xl transition-colors whitespace-nowrap shrink-0 shadow-xs"
                >
                  <span>Mağazadaki İlana Git</span>
                  <ExternalLink className="w-4 h-4" aria-hidden="true" />
                </a>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Renkli 4 Sütunlu Fiyat Özeti Şeridi */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-7">
        <div className="bg-gradient-to-br from-emerald-50 to-white dark:from-emerald-950/40 dark:to-slate-900 border border-emerald-200/80 dark:border-emerald-800/70 rounded-2xl p-4 sm:p-5">
          <div className="text-xs font-medium text-emerald-800 dark:text-emerald-300">
            En Düşük Toplam Fiyat
          </div>
          <div className="text-xl sm:text-2xl font-bold text-emerald-700 dark:text-emerald-400 font-mono-tabular mt-1">
            {formatTRY(result.priceStats.minPrice)}
          </div>
          {cheapestOffer && (
            <div className="text-xs text-emerald-700/80 dark:text-emerald-300/75 mt-1 truncate">
              {cheapestOffer.storeName}
            </div>
          )}
        </div>

        <div className="bg-gradient-to-br from-sky-50 to-white dark:from-sky-950/40 dark:to-slate-900 border border-sky-200/80 dark:border-sky-800/70 rounded-2xl p-4 sm:p-5">
          <div className="text-xs font-medium text-sky-900 dark:text-sky-300">
            İncelenen Fiyat Aralığı
          </div>
          <div className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white font-mono-tabular mt-1">
            {formatTRY(result.priceStats.minPrice)} – {formatTRY(result.priceStats.maxPrice)}
          </div>
          <div className="text-xs text-sky-800/75 dark:text-sky-300/75 mt-1">
            Anlık sıfır satıcılar
          </div>
        </div>

        <div className="bg-gradient-to-br from-amber-50 to-white dark:from-amber-950/40 dark:to-slate-900 border border-amber-200/80 dark:border-amber-800/70 rounded-2xl p-4 sm:p-5">
          <div className="text-xs font-medium text-amber-900 dark:text-amber-300">
            Maksimum Tasarruf
          </div>
          <div className="text-xl sm:text-2xl font-bold text-amber-700 dark:text-amber-400 font-mono-tabular mt-1">
            {formatTRY(result.priceStats.savingsAmount)}
          </div>
          <div className="text-xs text-amber-800/80 dark:text-amber-300/75 mt-1">
            En pahalıya kıyasla %{result.priceStats.savingsPercent} fark
          </div>
        </div>

        <div className="bg-gradient-to-br from-violet-50 to-white dark:from-violet-950/40 dark:to-slate-900 border border-violet-200/80 dark:border-violet-800/70 rounded-2xl p-4 sm:p-5">
          <div className="text-xs font-medium text-violet-900 dark:text-violet-300">
            Karşılaştırılan İlan
          </div>
          <div className="text-xl sm:text-2xl font-bold text-violet-700 dark:text-violet-400 font-mono-tabular mt-1">
            {result.priceStats.offerCount}
          </div>
          <div className="text-xs text-violet-800/75 dark:text-violet-300/75 mt-1">
            Ortalama {formatTRY(result.priceStats.avgPrice)}
          </div>
        </div>
      </div>

      {/* Letgo (Sıfır) & Oyuncusundan (Sıfır) Bölmesi */}
      {result.newMarketplaceShortcuts && result.newMarketplaceShortcuts.length > 0 && (
        <div className="mb-7">
          <div className="text-xs font-semibold text-slate-600 dark:text-slate-300 mb-2.5">
            Diğer Platformlardaki Sıfır İlanlar (Sıfır Bölmesine Özel)
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {result.newMarketplaceShortcuts.map((sc) => {
              const monogram = getStoreMonogram(sc.platform);
              return (
                <a
                  key={sc.platform}
                  href={sc.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 hover:border-rose-400 dark:hover:border-rose-500 rounded-2xl p-4 flex items-center justify-between gap-3 transition-all hover:shadow-sm"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center text-xs font-bold shrink-0 ${monogram.bgClass} ${monogram.textClass}`}
                    >
                      {monogram.initials}
                    </div>
                    <div className="min-w-0">
                      <div className="text-sm font-bold text-slate-900 dark:text-white group-hover:text-rose-600 dark:group-hover:text-rose-400 truncate">
                        {sc.platform}
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                        {sc.description}
                      </div>
                    </div>
                  </div>
                  <ExternalLink
                    className="w-4 h-4 text-slate-400 group-hover:text-rose-500 shrink-0"
                    aria-hidden="true"
                  />
                </a>
              );
            })}
          </div>
        </div>
      )}

      {/* Ana İki Sütunlu Yerleşim */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
        <div className="lg:col-span-8 space-y-7">
          {/* Sıfır Mağaza Fiyatları Bölümü */}
          <section
            aria-labelledby="store-offers-heading"
            className="bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-2xl overflow-hidden shadow-[0_4px_20px_rgba(15,23,42,0.04)]"
          >
            <div className="p-5 sm:p-6 border-b border-slate-200/80 dark:border-slate-800 bg-gradient-to-r from-slate-50/80 via-white to-emerald-50/40 dark:from-slate-900 dark:via-slate-900 dark:to-emerald-950/30">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                  <h2 id="store-offers-heading" className="text-lg font-bold text-slate-900 dark:text-white">
                    Canlı Sıfır Mağaza İlanları
                  </h2>
                  <p className="text-sm text-slate-600 dark:text-slate-400 mt-0.5">
                    Kargo dahil toplam fiyata göre en ucuzdan en pahalıya sıralanmıştır.
                  </p>
                </div>

                {/* Sıralama Seçenekleri */}
                <div className="inline-flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl self-start">
                  <button
                    type="button"
                    onClick={() => setSortMode("cheapest")}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      sortMode === "cheapest"
                        ? "bg-white dark:bg-slate-700 text-emerald-700 dark:text-emerald-300 shadow-xs"
                        : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                    }`}
                  >
                    En Ucuz
                  </button>
                  <button
                    type="button"
                    onClick={() => setSortMode("freeShipping")}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      sortMode === "freeShipping"
                        ? "bg-white dark:bg-slate-700 text-emerald-700 dark:text-emerald-300 shadow-xs"
                        : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                    }`}
                  >
                    Ücretsiz Kargo
                  </button>
                  <button
                    type="button"
                    onClick={() => setSortMode("inStockFirst")}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      sortMode === "inStockFirst"
                        ? "bg-white dark:bg-slate-700 text-emerald-700 dark:text-emerald-300 shadow-xs"
                        : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                    }`}
                  >
                    Stok Öncelikli
                  </button>
                </div>
              </div>

              {/* İlan İçi Arama + Mağaza Filtre Şeridi */}
              <div className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-800 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="relative flex-1 max-w-sm">
                    <Search
                      className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                      aria-hidden="true"
                    />
                    <input
                      type="search"
                      value={offerFilterText}
                      onChange={(e) => setOfferFilterText(e.target.value)}
                      placeholder="İlan başlığı veya satıcıda filtrele..."
                      aria-label="İlanlar içinde ara"
                      className="w-full pl-8 pr-3 py-1.5 text-xs bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-emerald-600"
                    />
                  </div>

                  <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-300 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={onlyInStock}
                      onChange={(e) => setOnlyInStock(e.target.checked)}
                      className="w-4 h-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-600"
                    />
                    <span>Yalnızca stoktakiler</span>
                  </label>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  {uniqueStores.map((store) => {
                    const active = selectedStore === store;
                    return (
                      <button
                        key={store}
                        type="button"
                        onClick={() => setSelectedStore(store)}
                        className={`px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          active
                            ? "bg-gradient-to-r from-emerald-600 to-teal-600 text-white border-transparent"
                            : "bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-emerald-300"
                        }`}
                      >
                        {store}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Teklif Listesi */}
            {filteredOffers.length === 0 ? (
              <div className="p-10 text-center">
                <p className="text-sm text-slate-600 dark:text-slate-400">
                  Seçili filtrelerle eşleşen canlı ilan bulunamadı.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedStore("Tümü");
                    setOnlyInStock(false);
                    setOfferFilterText("");
                  }}
                  className="mt-3 px-4 py-2 text-xs font-medium text-slate-900 dark:text-slate-100 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg transition-colors cursor-pointer"
                >
                  Filtreleri Sıfırla
                </button>
              </div>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredOffers.map((offer) => {
                  const isAbsoluteCheapest = offer.id === cheapestOffer?.id;
                  const monogram = getStoreMonogram(offer.storeName);
                  const diffFromMin = offer.totalPrice - result.priceStats.minPrice;

                  return (
                    <div
                      key={offer.id}
                      className={`${
                        compactMode ? "px-4 py-3" : "p-5 sm:px-6"
                      } transition-colors hover:bg-slate-50/80 dark:hover:bg-slate-800/50 ${
                        isAbsoluteCheapest
                          ? "bg-gradient-to-r from-emerald-50/70 via-teal-50/40 to-transparent dark:from-emerald-950/35 dark:via-teal-950/20 dark:to-transparent"
                          : ""
                      }`}
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div className="flex items-start gap-4 min-w-0">
                          <div
                            className={`w-11 h-11 rounded-xl flex items-center justify-center text-xs font-bold tracking-tight shrink-0 shadow-xs ${monogram.bgClass} ${monogram.textClass}`}
                            aria-hidden="true"
                          >
                            {monogram.initials}
                          </div>

                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                              <span className="text-sm font-bold text-slate-900 dark:text-white">
                                {offer.storeName}
                              </span>
                              {offer.sellerName !== offer.storeName && (
                                <>
                                  <span className="text-slate-300 dark:text-slate-600" aria-hidden="true">
                                    ·
                                  </span>
                                  <span className="text-xs text-slate-600 dark:text-slate-400">
                                    Satıcı: {offer.sellerName}
                                  </span>
                                </>
                              )}
                              {offer.isOfficialSeller && (
                                <>
                                  <span className="text-slate-300 dark:text-slate-600" aria-hidden="true">
                                    ·
                                  </span>
                                  <span className="inline-flex items-center gap-1 text-xs font-medium text-sky-700 dark:text-sky-400">
                                    <Check className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" aria-hidden="true" />
                                    Yetkili Satıcı
                                  </span>
                                </>
                              )}
                              {isAbsoluteCheapest && (
                                <>
                                  <span className="text-slate-300 dark:text-slate-600" aria-hidden="true">
                                    ·
                                  </span>
                                  <span className="text-xs font-bold text-emerald-700 dark:text-emerald-400">
                                    En Ucuz İlan
                                  </span>
                                </>
                              )}
                            </div>

                            <p className="text-sm text-slate-700 dark:text-slate-300 mt-1 line-clamp-2">
                              {offer.listingTitle}
                            </p>

                            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 dark:text-slate-400 mt-2">
                              <span className="inline-flex items-center gap-1">
                                <Truck className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                                {offer.deliveryEstimate}
                              </span>
                              {offer.stockText && (
                                <>
                                  <span aria-hidden="true">·</span>
                                  <span className="inline-flex items-center gap-1">
                                    <Package className="w-3.5 h-3.5 text-sky-500" aria-hidden="true" />
                                    {offer.stockText}
                                  </span>
                                </>
                              )}
                              {offer.installmentNote && (
                                <>
                                  <span aria-hidden="true">·</span>
                                  <span>{offer.installmentNote}</span>
                                </>
                              )}
                              {offer.updatedAgo && (
                                <>
                                  <span aria-hidden="true">·</span>
                                  <span className="inline-flex items-center gap-1">
                                    <Clock className="w-3 h-3 text-slate-400" aria-hidden="true" />
                                    {offer.updatedAgo}
                                  </span>
                                </>
                              )}
                            </div>
                          </div>
                        </div>

                        <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2.5 shrink-0 pt-3 sm:pt-0 border-t sm:border-t-0 border-slate-100 dark:border-slate-800">
                          <div className="text-left sm:text-right">
                            <div
                              className={`text-lg font-bold font-mono-tabular ${
                                isAbsoluteCheapest
                                  ? "text-emerald-700 dark:text-emerald-400"
                                  : "text-slate-900 dark:text-white"
                              }`}
                            >
                              {formatTRY(offer.totalPrice)}
                            </div>
                            <div className="text-xs text-slate-500 dark:text-slate-400 font-mono-tabular">
                              {offer.shippingCost === 0
                                ? "Kargo ücretsiz"
                                : `${formatTRY(offer.price)} + ${formatTRY(offer.shippingCost)} kargo`}
                            </div>
                            {showPriceDiff && diffFromMin > 0.5 && (
                              <div className="text-[11px] text-amber-700 dark:text-amber-400 font-mono-tabular mt-0.5">
                                +{formatTRY(diffFromMin)} fark
                              </div>
                            )}
                          </div>

                          <a
                            href={offer.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-xl transition-all whitespace-nowrap shrink-0 ${
                              isAbsoluteCheapest
                                ? "bg-gradient-to-r from-emerald-600 to-teal-600 text-white hover:from-emerald-700 hover:to-teal-700 shadow-xs"
                                : "bg-slate-900 dark:bg-slate-700 text-white hover:bg-slate-800 dark:hover:bg-slate-600"
                            }`}
                          >
                            <span>{offer.isDirectListingUrl ? "İlana Git" : "Mağazada Ara"}</span>
                            <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                          </a>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Geçmiş Fiyat Değişimleri Grafiği */}
          {showPriceHistoryChart && (
            <PriceHistoryChart
              history={result.priceHistory}
              analysis={result.historyAnalysis}
              currentMinPrice={result.priceStats.minPrice}
              defaultRange={defaultChartRange}
            />
          )}
        </div>

        {/* Sağ Kenar Çubuğu */}
        <aside className="lg:col-span-4 space-y-6">
          <div className="bg-gradient-to-br from-emerald-50/70 via-white to-sky-50/60 dark:from-emerald-950/35 dark:via-slate-900 dark:to-sky-950/30 border border-emerald-200/70 dark:border-emerald-800/60 rounded-2xl p-6 shadow-xs">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">Piyasa Özeti</h2>
            <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed mt-2">
              {result.summary}
            </p>
          </div>

          {result.specs.length > 0 && (
            <div className="bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-2xl p-6 shadow-xs">
              <h2 className="text-base font-bold text-slate-900 dark:text-white mb-3">
                Öne Çıkan Özellikler
              </h2>
              <dl className="divide-y divide-slate-100 dark:divide-slate-800">
                {result.specs.map((spec, idx) => (
                  <div
                    key={`${spec.label}-${idx}`}
                    className="py-2.5 flex items-baseline justify-between gap-4 text-sm"
                  >
                    <dt className="text-slate-500 dark:text-slate-400">{spec.label}</dt>
                    <dd className="font-semibold text-slate-900 dark:text-white text-right">
                      {spec.value}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          )}

          {result.alternatives.length > 0 && (
            <div className="bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-2xl p-6 shadow-xs">
              <h2 className="text-base font-bold text-slate-900 dark:text-white mb-3">
                Alternatif Ürünleri Karşılaştır
              </h2>
              <div className="space-y-2">
                {result.alternatives.map((alt) => (
                  <button
                    key={alt}
                    type="button"
                    onClick={() => onSearchProduct(alt)}
                    className="w-full flex items-center justify-between gap-3 px-3.5 py-2.5 text-left text-sm font-medium text-slate-700 dark:text-slate-200 bg-sky-50/60 dark:bg-sky-950/35 hover:bg-sky-100/70 dark:hover:bg-sky-900/40 border border-sky-100 dark:border-sky-800/60 rounded-xl transition-colors cursor-pointer"
                  >
                    <span className="truncate">{alt}</span>
                    <Search className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400 shrink-0" aria-hidden="true" />
                  </button>
                ))}
              </div>
            </div>
          )}
        </aside>
      </div>
    </motion.div>
  );
}
