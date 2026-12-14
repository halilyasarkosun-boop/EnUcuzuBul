import { useEffect } from "react";
import { motion } from "motion/react";
import {
  Check,
  History,
  LayoutGrid,
  LayoutList,
  Moon,
  RotateCcw,
  SlidersHorizontal,
  Sun,
  Trash2,
  X,
} from "lucide-react";
import type { AppSettings } from "../types";

interface SettingsModalProps {
  isOpen: boolean;
  settings: AppSettings;
  recentCount: number;
  watchlistCount: number;
  onClose: () => void;
  onUpdate: (patch: Partial<AppSettings>) => void;
  onClearHistory: () => void;
  onResetDefaults: () => void;
}

const BUDGET_PRESETS = [
  { label: "10k – 20k", min: "10000", max: "20000" },
  { label: "20k – 50k", min: "20000", max: "50000" },
  { label: "50k+", min: "50000", max: "" },
  { label: "Tümü", min: "", max: "" },
];

export function SettingsModal({
  isOpen,
  settings,
  recentCount,
  watchlistCount,
  onClose,
  onUpdate,
  onClearHistory,
  onResetDefaults,
}: SettingsModalProps) {
  useEffect(() => {
    if (!isOpen) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/55 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-modal-title"
      onClick={onClose}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.97, y: 8 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.16 }}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-xl max-h-[90vh] overflow-y-auto bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl shadow-2xl"
      >
        {/* Başlık */}
        <div className="sticky top-0 z-10 flex items-center justify-between gap-4 px-6 py-4 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-500 to-indigo-600 text-white flex items-center justify-center shadow-xs">
              <SlidersHorizontal className="w-4 h-4" aria-hidden="true" />
            </div>
            <div>
              <h2
                id="settings-modal-title"
                className="text-base font-bold text-slate-900 dark:text-white"
              >
                Uygulama Ayarları
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Görünüm, yerleşim yoğunluğu, varsayılan bütçe ve liste tercihleri
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Ayarları kapat"
            className="p-2 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="p-6 space-y-6">
          {/* 1. Tema Seçimi */}
          <section>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-3">
              Görünüm Teması
            </h3>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => onUpdate({ theme: "light" })}
                className={`p-3.5 rounded-xl border-2 text-left transition-all cursor-pointer flex items-center justify-between ${
                  settings.theme === "light"
                    ? "border-emerald-500 bg-emerald-50/70 dark:bg-emerald-950/30"
                    : "border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600"
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-lg bg-amber-100 text-amber-600 flex items-center justify-center">
                    <Sun className="w-4 h-4" aria-hidden="true" />
                  </div>
                  <div>
                    <div className="text-sm font-bold text-slate-900 dark:text-white">
                      Açık Mod
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">Light Mode</div>
                  </div>
                </div>
                {settings.theme === "light" && (
                  <Check className="w-4 h-4 text-emerald-600 shrink-0" aria-hidden="true" />
                )}
              </button>

              <button
                type="button"
                onClick={() => onUpdate({ theme: "dark" })}
                className={`p-3.5 rounded-xl border-2 text-left transition-all cursor-pointer flex items-center justify-between ${
                  settings.theme === "dark"
                    ? "border-indigo-500 bg-indigo-50/70 dark:bg-indigo-950/40"
                    : "border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600"
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-lg bg-slate-800 text-indigo-400 flex items-center justify-center">
                    <Moon className="w-4 h-4" aria-hidden="true" />
                  </div>
                  <div>
                    <div className="text-sm font-bold text-slate-900 dark:text-white">
                      Koyu Mod
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">Dark Mode</div>
                  </div>
                </div>
                {settings.theme === "dark" && (
                  <Check className="w-4 h-4 text-indigo-400 shrink-0" aria-hidden="true" />
                )}
              </button>
            </div>
          </section>

          {/* 2. Kart & Yerleşim Yoğunluğu */}
          <section className="pt-5 border-t border-slate-100 dark:border-slate-800 space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Arayüz Düzeni & Yoğunluk
            </h3>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="text-sm font-semibold text-slate-900 dark:text-white">
                  Liste ve Kart Görünümü
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  Kompakt mod ekranda aynı anda daha fazla fiyat satırı gösterir
                </div>
              </div>
              <div className="inline-flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl self-start">
                <button
                  type="button"
                  onClick={() => onUpdate({ compactMode: false })}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                    !settings.compactMode
                      ? "bg-white dark:bg-slate-700 text-emerald-700 dark:text-emerald-300 shadow-xs"
                      : "text-slate-600 dark:text-slate-400"
                  }`}
                >
                  <LayoutGrid className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Rahat</span>
                </button>
                <button
                  type="button"
                  onClick={() => onUpdate({ compactMode: true })}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                    settings.compactMode
                      ? "bg-white dark:bg-slate-700 text-emerald-700 dark:text-emerald-300 shadow-xs"
                      : "text-slate-600 dark:text-slate-400"
                  }`}
                >
                  <LayoutList className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Kompakt</span>
                </button>
              </div>
            </div>
          </section>

          {/* 3. Varsayılan Arama & 2. El Bütçesi */}
          <section className="pt-5 border-t border-slate-100 dark:border-slate-800 space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Varsayılan Arama & Bütçe
            </h3>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="text-sm font-semibold text-slate-900 dark:text-white">
                  Açılış Arama Modu
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  Sayfa açıldığında aktif olacak sekme
                </div>
              </div>
              <div className="inline-flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl self-start">
                <button
                  type="button"
                  onClick={() => onUpdate({ defaultMode: "new" })}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                    settings.defaultMode === "new"
                      ? "bg-white dark:bg-slate-700 text-emerald-700 dark:text-emerald-300 shadow-xs"
                      : "text-slate-600 dark:text-slate-400"
                  }`}
                >
                  Sıfır Mağazalar
                </button>
                <button
                  type="button"
                  onClick={() => onUpdate({ defaultMode: "secondHand" })}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                    settings.defaultMode === "secondHand"
                      ? "bg-white dark:bg-slate-700 text-indigo-700 dark:text-indigo-300 shadow-xs"
                      : "text-slate-600 dark:text-slate-400"
                  }`}
                >
                  İkinci El Modu
                </button>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="text-sm font-semibold text-slate-900 dark:text-white">
                  Varsayılan 2. El Bütçesi
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  İkinci el modunda hazır gelecek fiyat aralığı
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                {BUDGET_PRESETS.map((p) => {
                  const active =
                    settings.defaultMinPrice === p.min && settings.defaultMaxPrice === p.max;
                  return (
                    <button
                      key={p.label}
                      type="button"
                      onClick={() =>
                        onUpdate({ defaultMinPrice: p.min, defaultMaxPrice: p.max })
                      }
                      className={`px-2.5 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                        active
                          ? "bg-indigo-600 text-white"
                          : "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700"
                      }`}
                    >
                      {p.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </section>

          {/* 4. Karşılaştırma, Grafik & Modül Kontrolleri */}
          <section className="pt-5 border-t border-slate-100 dark:border-slate-800 space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Karşılaştırma & Arayüz Modülleri
            </h3>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="text-sm font-semibold text-slate-900 dark:text-white">
                  Varsayılan İlan Sıralaması
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  Mağaza tekliflerinin başlangıç sırası
                </div>
              </div>
              <div className="inline-flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl self-start">
                {[
                  { key: "cheapest" as const, label: "En Ucuz" },
                  { key: "freeShipping" as const, label: "Ücretsiz Kargo" },
                  { key: "inStockFirst" as const, label: "Stok Öncelikli" },
                ].map((opt) => (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => onUpdate({ defaultSortMode: opt.key })}
                    className={`px-2.5 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                      settings.defaultSortMode === opt.key
                        ? "bg-white dark:bg-slate-700 text-emerald-700 dark:text-emerald-300 shadow-xs"
                        : "text-slate-600 dark:text-slate-400"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="text-sm font-semibold text-slate-900 dark:text-white">
                  Satıcı Listesi Limiti
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  Aynı anda gösterilecek en ucuz mağaza sayısı
                </div>
              </div>
              <div className="inline-flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl self-start">
                {[
                  { val: 8 as const, label: "İlk 8" },
                  { val: 16 as const, label: "İlk 16" },
                  { val: 0 as const, label: "Tümü" },
                ].map((opt) => (
                  <button
                    key={opt.val}
                    type="button"
                    onClick={() => onUpdate({ maxOfferCount: opt.val })}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                      settings.maxOfferCount === opt.val
                        ? "bg-white dark:bg-slate-700 text-emerald-700 dark:text-emerald-300 shadow-xs"
                        : "text-slate-600 dark:text-slate-400"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="text-sm font-semibold text-slate-900 dark:text-white">
                  Fiyat Geçmişi Grafik Aralığı
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  Ürün detayında açılacak varsayılan dönem
                </div>
              </div>
              <div className="inline-flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl self-start">
                {[
                  { key: "30d" as const, label: "30 Gün" },
                  { key: "90d" as const, label: "90 Gün" },
                  { key: "180d" as const, label: "6 Ay" },
                ].map((opt) => (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => onUpdate({ defaultChartRange: opt.key })}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                      settings.defaultChartRange === opt.key
                        ? "bg-white dark:bg-slate-700 text-emerald-700 dark:text-emerald-300 shadow-xs"
                        : "text-slate-600 dark:text-slate-400"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Toggle satırları */}
            {[
              {
                key: "showImages" as const,
                title: "Ürün ve vitrin fotoğraflarını göster",
                desc: "Kapatıldığında yalnızca hızlı fiyat metinleri gösterilir",
                value: settings.showImages,
              },
              {
                key: "showPriceHistoryChart" as const,
                title: "Fiyat geçmişi grafiğini göster",
                desc: "Ürün detay sayfasında geçmiş indirim grafiğini açar",
                value: settings.showPriceHistoryChart,
              },
              {
                key: "showFeaturedSection" as const,
                title: "Ana sayfada popüler vitrin ve kategorileri göster",
                desc: "Kapatıldığında sadece hızlı arama ekranı kalır",
                value: settings.showFeaturedSection,
              },
              {
                key: "onlyOnlinePaymentSecondHand" as const,
                title: "2. elde varsayılan olarak güvenli ödemeyi öne çıkar",
                desc: "İkinci el modunda online güvenli ödemeli ilanları otomatik filtreler",
                value: settings.onlyOnlinePaymentSecondHand,
              },
              {
                key: "defaultOnlyInStock" as const,
                title: "Yalnızca stoktakileri varsayılan yap",
                desc: "Tükenmiş mağaza tekliflerini otomatik gizler",
                value: settings.defaultOnlyInStock,
              },
              {
                key: "showPriceDiff" as const,
                title: "En ucuz ilana göre fiyat farkını göster",
                desc: "Her satıcının yanında +TL fark bilgisini gösterir",
                value: settings.showPriceDiff,
              },
              {
                key: "saveSearchHistory" as const,
                title: "Son aramaları tarayıcıda hatırla",
                desc: "Hızlı tekrar arama için geçmişi saklar",
                value: settings.saveSearchHistory,
              },
            ].map((row) => (
              <div
                key={row.key}
                className="flex items-center justify-between gap-4 py-1"
              >
                <div>
                  <div className="text-sm font-semibold text-slate-900 dark:text-white">
                    {row.title}
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">{row.desc}</div>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={row.value}
                  onClick={() => onUpdate({ [row.key]: !row.value })}
                  className={`relative w-11 h-6 rounded-full transition-colors shrink-0 cursor-pointer ${
                    row.value
                      ? "bg-emerald-600"
                      : "bg-slate-200 dark:bg-slate-700"
                  }`}
                >
                  <span
                    className={`block w-5 h-5 rounded-full bg-white shadow-xs transition-transform ${
                      row.value ? "translate-x-5.5" : "translate-x-0.5"
                    }`}
                  />
                </button>
              </div>
            ))}
          </section>

          {/* 5. Veri & Sıfırlama */}
          <section className="pt-5 border-t border-slate-100 dark:border-slate-800">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                <History className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>
                  {recentCount} son arama · {watchlistCount} takipli ürün
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {recentCount > 0 && (
                  <button
                    type="button"
                    onClick={onClearHistory}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/40 hover:bg-rose-100 dark:hover:bg-rose-900/50 rounded-lg transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Geçmişi Temizle</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={onResetDefaults}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Varsayılana Dön</span>
                </button>
              </div>
            </div>
          </section>
        </div>
      </motion.div>
    </div>
  );
}
