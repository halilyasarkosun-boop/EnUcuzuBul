import { FormEvent, useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import {
  AlertCircle,
  ArrowRight,
  Bookmark,
  Coffee,
  Gamepad2,
  Headphones,
  Home,
  Laptop,
  LineChart,
  Search,
  Settings,
  ShoppingBag,
  Smartphone,
  Sparkles,
  Trash2,
} from "lucide-react";
import { ComparisonView } from "./components/ComparisonView";
import { SecondHandView } from "./components/SecondHandView";
import { SettingsModal } from "./components/SettingsModal";
import type {
  AppSettings,
  ComparisonResult,
  FeaturedProduct,
  SecondHandResult,
  WatchedProduct,
} from "./types";
import { formatShortDateTR, formatTRY } from "./utils/format";

const STORAGE_WATCHLIST_KEY = "enucuzubul_watchlist_v2";
const STORAGE_RECENTS_KEY = "enucuzubul_recents_v2";
const STORAGE_SETTINGS_KEY = "enucuzubul_settings_v1";

const DEFAULT_SETTINGS: AppSettings = {
  theme: "light",
  defaultMode: "new",
  defaultMinPrice: "20000",
  defaultMaxPrice: "50000",
  defaultSortMode: "cheapest",
  defaultOnlyInStock: false,
  defaultChartRange: "180d",
  showPriceDiff: true,
  saveSearchHistory: true,
  compactMode: false,
  showImages: true,
  showPriceHistoryChart: true,
  maxOfferCount: 16,
  showFeaturedSection: true,
  onlyOnlinePaymentSecondHand: false,
};

type SearchMode = "new" | "secondHand";

const FEATURED_PRODUCTS: FeaturedProduct[] = [
  {
    id: "feat-phone",
    title: "iPhone 16 128 GB",
    subtitle: "Akıllı Telefon · Apple",
    category: "Akıllı Telefon",
    query: "iPhone 16 128 GB",
    image: "/src/assets/images/featured_smartphone_1797281619311.jpg",
  },
  {
    id: "feat-laptop",
    title: "MacBook Air M3",
    subtitle: "Dizüstü Bilgisayar · Apple",
    category: "Dizüstü Bilgisayar",
    query: "MacBook Air M3",
    image: "/src/assets/images/featured_laptop_1797281619158.jpg",
  },
  {
    id: "feat-headphones",
    title: "Sony WH-1000XM5",
    subtitle: "Kablosuz Kulaklık · Sony",
    category: "Kulaklık & Ses",
    query: "Sony WH-1000XM5",
    image: "/src/assets/images/featured_headphones_1797281619451.jpg",
  },
  {
    id: "feat-espresso",
    title: "De'Longhi Magnifica Evo",
    subtitle: "Kahve Makinesi · De'Longhi",
    category: "Kahve & Mutfak",
    query: "DeLonghi Magnifica Evo",
    image: "/src/assets/images/featured_espresso_1797281620678.jpg",
  },
];

const QUICK_SEARCH_NEW = [
  "iPhone 16 128 GB",
  "Dyson V15 Detect",
  "PlayStation 5 Slim",
  "AirPods Pro 2",
  "Roborock S8",
  "MacBook Air M3",
];

const QUICK_SEARCH_SECOND_HAND = [
  { label: "PS5 (20k–50k)", query: "PS5", min: 20000, max: 50000 },
  { label: "PlayStation (20k–50k)", query: "PlayStation", min: 20000, max: 50000 },
  { label: "iPhone (20k–50k)", query: "iPhone", min: 20000, max: 50000 },
  { label: "Gaming PC (20k–50k)", query: "Gaming PC", min: 20000, max: 50000 },
  { label: "Logitech G29 (20k–50k)", query: "Logitech G29", min: 20000, max: 50000 },
  { label: "20.000 – 50.000 TL Tüm 2. Eller", query: "", min: 20000, max: 50000 },
];

const CATEGORY_CARDS = [
  {
    name: "Akıllı Telefon",
    sample: "Samsung Galaxy S24",
    Icon: Smartphone,
    cardClass:
      "from-emerald-50 to-teal-50/70 dark:from-emerald-950/50 dark:to-teal-950/30 border-emerald-200/80 dark:border-emerald-800/70 hover:border-emerald-400",
    iconClass: "bg-emerald-600 text-white",
  },
  {
    name: "Dizüstü Bilgisayar",
    sample: "MacBook Air M3",
    Icon: Laptop,
    cardClass:
      "from-sky-50 to-cyan-50/70 dark:from-sky-950/50 dark:to-cyan-950/30 border-sky-200/80 dark:border-sky-800/70 hover:border-sky-400",
    iconClass: "bg-sky-600 text-white",
  },
  {
    name: "Kulaklık & Ses",
    sample: "Apple AirPods 4",
    Icon: Headphones,
    cardClass:
      "from-violet-50 to-indigo-50/70 dark:from-violet-950/50 dark:to-indigo-950/30 border-violet-200/80 dark:border-violet-800/70 hover:border-violet-400",
    iconClass: "bg-violet-600 text-white",
  },
  {
    name: "Kahve & Mutfak",
    sample: "Nespresso Vertuo Pop",
    Icon: Coffee,
    cardClass:
      "from-amber-50 to-orange-50/70 dark:from-amber-950/50 dark:to-orange-950/30 border-amber-200/80 dark:border-amber-800/70 hover:border-amber-400",
    iconClass: "bg-amber-600 text-white",
  },
  {
    name: "Ev Elektroniği",
    sample: "Dyson V12 Detect",
    Icon: Home,
    cardClass:
      "from-teal-50 to-emerald-50/70 dark:from-teal-950/50 dark:to-emerald-950/30 border-teal-200/80 dark:border-teal-800/70 hover:border-teal-400",
    iconClass: "bg-teal-600 text-white",
  },
  {
    name: "Oyun & Konsol",
    sample: "PlayStation 5 Slim",
    Icon: Gamepad2,
    cardClass:
      "from-rose-50 to-pink-50/70 dark:from-rose-950/50 dark:to-pink-950/30 border-rose-200/80 dark:border-rose-800/70 hover:border-rose-400",
    iconClass: "bg-rose-600 text-white",
  },
];

function loadInitialSettings(): AppSettings {
  try {
    const raw = localStorage.getItem(STORAGE_SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    return { ...DEFAULT_SETTINGS, ...(JSON.parse(raw) as Partial<AppSettings>) };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export default function App() {
  const [settings, setSettings] = useState<AppSettings>(loadInitialSettings);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);

  const [searchMode, setSearchMode] = useState<SearchMode>(settings.defaultMode);
  const [searchInput, setSearchInput] = useState("");
  const [minPriceInput, setMinPriceInput] = useState(settings.defaultMinPrice);
  const [maxPriceInput, setMaxPriceInput] = useState(settings.defaultMaxPrice);

  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [activeResult, setActiveResult] = useState<ComparisonResult | null>(null);
  const [activeSecondHand, setActiveSecondHand] = useState<SecondHandResult | null>(null);

  const [lastAttemptedSearch, setLastAttemptedSearch] = useState<{
    mode: SearchMode;
    query: string;
    productPath?: string;
    minPrice?: number | null;
    maxPrice?: number | null;
  } | null>(null);

  const [watchlist, setWatchlist] = useState<WatchedProduct[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_WATCHLIST_KEY);
      return saved ? (JSON.parse(saved) as WatchedProduct[]) : [];
    } catch {
      return [];
    }
  });

  const [recentSearches, setRecentSearches] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_RECENTS_KEY);
      return saved ? (JSON.parse(saved) as string[]) : [];
    } catch {
      return [];
    }
  });

  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const root = document.documentElement;
    if (settings.theme === "dark") {
      root.classList.add("dark");
    } else {
      root.classList.remove("dark");
    }
    try {
      localStorage.setItem(STORAGE_SETTINGS_KEY, JSON.stringify(settings));
    } catch {
      // ignore storage errors
    }
  }, [settings]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_WATCHLIST_KEY, JSON.stringify(watchlist));
    } catch {
      // ignore storage errors
    }
  }, [watchlist]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_RECENTS_KEY, JSON.stringify(recentSearches));
    } catch {
      // ignore storage errors
    }
  }, [recentSearches]);

  function updateSettings(patch: Partial<AppSettings>) {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      if (patch.defaultMinPrice !== undefined) setMinPriceInput(patch.defaultMinPrice);
      if (patch.defaultMaxPrice !== undefined) setMaxPriceInput(patch.defaultMaxPrice);
      if (patch.defaultMode !== undefined && !activeResult && !activeSecondHand) {
        setSearchMode(patch.defaultMode);
      }
      return next;
    });
  }

  async function runNewSearch(queryToSearch: string, productPath?: string) {
    const trimmed = queryToSearch.trim();
    if (!productPath && trimmed.length < 2) {
      setErrorMessage("Lütfen aramak istediğiniz ürün adını en az 2 karakter olarak yazın.");
      return;
    }

    if (trimmed) setSearchInput(trimmed);
    setSearchMode("new");
    setLastAttemptedSearch({ mode: "new", query: trimmed, productPath });
    setErrorMessage(null);
    setActiveSecondHand(null);
    setIsLoading(true);
    window.scrollTo({ top: 0, behavior: "smooth" });

    try {
      const res = await fetch("/api/search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: trimmed, productPath }),
      });

      const data = (await res.json()) as ComparisonResult & { error?: string };
      if (!res.ok) {
        throw new Error(data.error || "Canlı ilanlar alınırken bir sorun oluştu.");
      }

      setActiveResult(data);
      const searchLabel = trimmed || data.productTitle;
      if (searchLabel && settings.saveSearchHistory) {
        setRecentSearches((prev) => {
          const next = [
            searchLabel,
            ...prev.filter((item) => item.toLowerCase() !== searchLabel.toLowerCase()),
          ];
          return next.slice(0, 6);
        });
      }
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Bağlantı sırasında beklenmeyen bir hata oluştu."
      );
    } finally {
      setIsLoading(false);
    }
  }

  async function runSecondHandSearch(
    queryToSearch: string,
    overrideMin?: number | null,
    overrideMax?: number | null
  ) {
    const trimmed = queryToSearch.trim();
    const minVal =
      overrideMin !== undefined
        ? overrideMin
        : minPriceInput.trim()
          ? Number.parseInt(minPriceInput.replace(/\D/g, ""), 10)
          : null;
    const maxVal =
      overrideMax !== undefined
        ? overrideMax
        : maxPriceInput.trim()
          ? Number.parseInt(maxPriceInput.replace(/\D/g, ""), 10)
          : null;

    if (!trimmed && !minVal && !maxVal) {
      setErrorMessage("İkinci el araması için ürün adı veya en az bir fiyat sınırı girin.");
      return;
    }

    setSearchMode("secondHand");
    setSearchInput(trimmed);
    if (overrideMin !== undefined) setMinPriceInput(overrideMin ? String(overrideMin) : "");
    if (overrideMax !== undefined) setMaxPriceInput(overrideMax ? String(overrideMax) : "");

    setLastAttemptedSearch({
      mode: "secondHand",
      query: trimmed,
      minPrice: minVal,
      maxPrice: maxVal,
    });
    setErrorMessage(null);
    setActiveResult(null);
    setIsLoading(true);
    window.scrollTo({ top: 0, behavior: "smooth" });

    try {
      const res = await fetch("/api/second-hand", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          query: trimmed,
          minPrice: minVal,
          maxPrice: maxVal,
        }),
      });

      const data = (await res.json()) as SecondHandResult & { error?: string };
      if (!res.ok) {
        throw new Error(data.error || "İkinci el ilanlar alınırken bir sorun oluştu.");
      }

      setActiveSecondHand(data);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Bağlantı sırasında beklenmeyen bir hata oluştu."
      );
    } finally {
      setIsLoading(false);
    }
  }

  function handleSearchSubmit(e: FormEvent) {
    e.preventDefault();
    if (searchMode === "secondHand") {
      void runSecondHandSearch(searchInput);
    } else {
      void runNewSearch(searchInput);
    }
  }

  function switchMode(nextMode: SearchMode) {
    setSearchMode(nextMode);
    setErrorMessage(null);
    if (nextMode === "secondHand") {
      setActiveResult(null);
    } else {
      setActiveSecondHand(null);
    }
  }

  function focusSearch() {
    setActiveResult(null);
    setActiveSecondHand(null);
    setTimeout(() => {
      searchInputRef.current?.focus();
    }, 60);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function isProductWatched(result: ComparisonResult | null): boolean {
    if (!result) return false;
    return watchlist.some(
      (item) => item.productTitle.toLowerCase() === result.productTitle.toLowerCase()
    );
  }

  function toggleWatch(result: ComparisonResult) {
    setWatchlist((prev) => {
      const exists = prev.some(
        (item) => item.productTitle.toLowerCase() === result.productTitle.toLowerCase()
      );
      if (exists) {
        return prev.filter(
          (item) => item.productTitle.toLowerCase() !== result.productTitle.toLowerCase()
        );
      }
      let pathOnly: string | undefined;
      try {
        pathOnly = result.productUrl ? new URL(result.productUrl).pathname : undefined;
      } catch {
        pathOnly = undefined;
      }
      const newItem: WatchedProduct = {
        id: `${Date.now()}`,
        query: result.query,
        productPath: pathOnly,
        productTitle: result.productTitle,
        productImage: result.productImage,
        category: result.category,
        lastMinPrice: result.priceStats.minPrice,
        bestStore: result.offers[0]?.storeName ?? "Mağaza",
        savedAt: new Date().toISOString(),
      };
      return [newItem, ...prev].slice(0, 12);
    });
  }

  function removeWatchItem(id: string) {
    setWatchlist((prev) => prev.filter((item) => item.id !== id));
  }

  const showingResults = Boolean(activeResult || activeSecondHand);

  return (
    <div className="min-h-screen flex flex-col bg-[#F5F7FB] dark:bg-[#070B14] text-[#0B1220] dark:text-slate-100 transition-colors">
      {/* Renkli Üst Çubuk — 3 Bölge Sözleşmesi */}
      <header className="sticky top-0 z-30 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border-b border-slate-200/80 dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-6">
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              setActiveResult(null);
              setActiveSecondHand(null);
              setErrorMessage(null);
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
            className="inline-flex items-center gap-2 text-xl font-extrabold tracking-tight whitespace-nowrap shrink-0"
          >
            <span className="w-8 h-8 rounded-xl bg-gradient-to-br from-emerald-500 via-teal-500 to-sky-500 text-white flex items-center justify-center shadow-xs">
              <Sparkles className="w-4 h-4" aria-hidden="true" />
            </span>
            <span className="bg-gradient-to-r from-emerald-700 via-teal-700 to-sky-700 dark:from-emerald-400 dark:via-teal-300 dark:to-sky-400 bg-clip-text text-transparent">
              EnUcuzuBul
            </span>
          </a>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600 dark:text-slate-300">
            <a
              href="#populer"
              onClick={() => {
                setActiveResult(null);
                setActiveSecondHand(null);
              }}
              className="hover:text-emerald-700 dark:hover:text-emerald-400 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Popüler Ürünler
            </a>
            <button
              type="button"
              onClick={() => {
                switchMode("secondHand");
                window.scrollTo({ top: 0, behavior: "smooth" });
              }}
              className={`hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                searchMode === "secondHand"
                  ? "text-indigo-700 dark:text-indigo-400 font-semibold"
                  : "hover:text-indigo-700 dark:hover:text-indigo-400"
              }`}
            >
              İkinci El Modu
            </button>
            <a
              href="#takip-listem"
              onClick={() => {
                setActiveResult(null);
                setActiveSecondHand(null);
              }}
              className="hover:text-amber-700 dark:hover:text-amber-400 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Takip Listem
            </a>
            <a
              href="#nasil-calisir"
              onClick={() => {
                setActiveResult(null);
                setActiveSecondHand(null);
              }}
              className="hover:text-sky-700 dark:hover:text-sky-400 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Nasıl Çalışır
            </a>
          </nav>

          {/* Sağ Bölge: Fiyat Ara + Küçük Ayarlar Tuşu */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={focusSearch}
              className="px-4 py-2 text-sm font-semibold text-white bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 rounded-xl transition-all shadow-xs whitespace-nowrap shrink-0 cursor-pointer"
            >
              Fiyat Ara
            </button>
            <button
              type="button"
              onClick={() => setIsSettingsOpen(true)}
              aria-label="Ayarlar"
              title="Ayarlar"
              className="w-9 h-9 flex items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors shrink-0 cursor-pointer"
            >
              <Settings className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>

      <main id="top" className="flex-1">
        {/* Sonuç Görünümü Üst Arama Çubuğu */}
        {showingResults && !isLoading && (
          <div className="bg-white dark:bg-slate-900 border-b border-slate-200/80 dark:border-slate-800">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="inline-flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl">
                  <button
                    type="button"
                    onClick={() => switchMode("new")}
                    className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                      searchMode === "new"
                        ? "bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-xs"
                        : "text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
                    }`}
                  >
                    Sıfır Mağazalar
                  </button>
                  <button
                    type="button"
                    onClick={() => switchMode("secondHand")}
                    className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                      searchMode === "secondHand"
                        ? "bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-xs"
                        : "text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
                    }`}
                  >
                    İkinci El Modu
                  </button>
                </div>
              </div>

              <form onSubmit={handleSearchSubmit} className="flex flex-col sm:flex-row gap-2.5">
                <div className="relative flex-1">
                  <Search
                    className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    ref={searchInputRef}
                    type="search"
                    value={searchInput}
                    onChange={(e) => setSearchInput(e.target.value)}
                    placeholder={
                      searchMode === "secondHand"
                        ? "İkinci el ürün ara (örn: PS5, PlayStation, iPhone 13)..."
                        : "Başka bir sıfır ürün adı, model veya marka arayın..."
                    }
                    aria-label="Ürün ara"
                    className="w-full pl-10 pr-4 py-2.5 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:bg-white dark:focus:bg-slate-800 focus:border-emerald-600"
                  />
                </div>

                {searchMode === "secondHand" && (
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      min={0}
                      step={500}
                      value={minPriceInput}
                      onChange={(e) => setMinPriceInput(e.target.value)}
                      placeholder="Min TL"
                      aria-label="Minimum fiyat TL"
                      className="w-28 px-3 py-2.5 text-sm font-mono-tabular bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white focus:outline-none focus:border-indigo-600"
                    />
                    <span className="text-slate-400 text-xs">–</span>
                    <input
                      type="number"
                      min={0}
                      step={500}
                      value={maxPriceInput}
                      onChange={(e) => setMaxPriceInput(e.target.value)}
                      placeholder="Max TL"
                      aria-label="Maksimum fiyat TL"
                      className="w-28 px-3 py-2.5 text-sm font-mono-tabular bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white focus:outline-none focus:border-indigo-600"
                    />
                  </div>
                )}

                <button
                  type="submit"
                  className={`px-5 py-2.5 text-sm font-semibold text-white rounded-xl transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                    searchMode === "secondHand"
                      ? "bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700"
                      : "bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700"
                  }`}
                >
                  {searchMode === "secondHand" ? "2. El Ara" : "Karşılaştır"}
                </button>
              </form>
            </div>
          </div>
        )}

        {/* Hata Durumu */}
        {errorMessage && (
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 pt-6">
            <div
              role="alert"
              className="bg-white dark:bg-slate-900 border border-rose-200 dark:border-rose-800 rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xs"
            >
              <div className="flex items-start gap-3">
                <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                    Arama Tamamlanamadı
                  </h2>
                  <p className="text-sm text-slate-600 dark:text-slate-300 mt-0.5">{errorMessage}</p>
                </div>
              </div>
              {lastAttemptedSearch && (
                <button
                  type="button"
                  onClick={() => {
                    if (lastAttemptedSearch.mode === "secondHand") {
                      void runSecondHandSearch(
                        lastAttemptedSearch.query,
                        lastAttemptedSearch.minPrice,
                        lastAttemptedSearch.maxPrice
                      );
                    } else {
                      void runNewSearch(
                        lastAttemptedSearch.query,
                        lastAttemptedSearch.productPath
                      );
                    }
                  }}
                  className="px-4 py-2 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Tekrar Dene
                </button>
              )}
            </div>
          </div>
        )}

        {/* Yüklenme Durumu */}
        {isLoading ? (
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
            <div className="bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-2xl p-7 sm:p-10 shadow-sm">
              <div className="max-w-xl">
                <p
                  className={`text-xs font-bold uppercase tracking-wider ${
                    searchMode === "secondHand"
                      ? "text-indigo-700 dark:text-indigo-400"
                      : "text-emerald-700 dark:text-emerald-400"
                  }`}
                >
                  {searchMode === "secondHand"
                    ? "İkinci El İlan Taraması"
                    : "Canlı Sıfır Mağaza Taraması"}
                </p>
                <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white mt-1.5">
                  {lastAttemptedSearch?.query
                    ? `"${lastAttemptedSearch.query}" için en ucuz ilanlar getiriliyor`
                    : "Seçili bütçedeki en ucuz 2. el ilanlar taranıyor"}
                </h2>
                <p className="text-sm text-slate-600 dark:text-slate-400 mt-2">
                  {searchMode === "secondHand"
                    ? "Letgo (2. El), Oyuncusundan.com, Getmobil, Sahibinden, EasyCep ve Dolap üzerindeki en ucuz 2. el ilanlar bütçenize göre sıralanıyor."
                    : "Amazon.com.tr, Hepsiburada, Trendyol, n11, Teknosa, idefix ve Letgo/Oyuncusundan sıfır ilanları taranıyor."}
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 mt-8">
                {[0, 1, 2].map((card) => (
                  <div
                    key={card}
                    className="h-52 bg-gradient-to-br from-slate-100 to-emerald-50/40 dark:from-slate-800 dark:to-slate-800/60 rounded-2xl animate-pulse"
                  />
                ))}
              </div>
              <div className="space-y-3 mt-7">
                {[0, 1, 2].map((row) => (
                  <div
                    key={row}
                    className="h-20 bg-slate-100 dark:bg-slate-800 rounded-xl animate-pulse"
                  />
                ))}
              </div>
            </div>
          </div>
        ) : activeResult ? (
          <ComparisonView
            result={activeResult}
            isWatched={isProductWatched(activeResult)}
            defaultSortMode={settings.defaultSortMode}
            defaultOnlyInStock={settings.defaultOnlyInStock}
            defaultChartRange={settings.defaultChartRange}
            showPriceDiff={settings.showPriceDiff}
            compactMode={settings.compactMode}
            showImages={settings.showImages}
            showPriceHistoryChart={settings.showPriceHistoryChart}
            maxOfferCount={settings.maxOfferCount}
            onToggleWatch={() => toggleWatch(activeResult)}
            onBackToExplore={() => {
              setActiveResult(null);
              setErrorMessage(null);
            }}
            onSearchProduct={(q, path) => void runNewSearch(q, path)}
          />
        ) : activeSecondHand ? (
          <SecondHandView
            result={activeSecondHand}
            compactMode={settings.compactMode}
            showImages={settings.showImages}
            defaultOnlyOnlinePayment={settings.onlyOnlinePaymentSecondHand}
            onBackToExplore={() => {
              setActiveSecondHand(null);
              setErrorMessage(null);
            }}
            onUpdatePriceFilter={(min, max) =>
              void runSecondHandSearch(activeSecondHand.query, min, max)
            }
          />
        ) : (
          <>
            {/* Canlı Renkli Hero ve Mod Seçici */}
            <section className="relative bg-white dark:bg-[#0B1221] border-b border-slate-200/80 dark:border-slate-800 overflow-hidden">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top_left,_rgba(16,185,129,0.16),_transparent_50%),radial-gradient(ellipse_at_top_right,_rgba(56,189,248,0.16),_transparent_50%),radial-gradient(ellipse_at_bottom_center,_rgba(245,158,11,0.10),_transparent_55%)] dark:bg-[radial-gradient(ellipse_at_top_left,_rgba(16,185,129,0.18),_transparent_50%),radial-gradient(ellipse_at_top_right,_rgba(99,102,241,0.18),_transparent_50%)]"
              />
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.2 }}
                className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20"
              >
                <div className="max-w-3xl mx-auto text-center">
                  <p className="text-xs font-bold uppercase tracking-wider bg-gradient-to-r from-emerald-700 via-teal-600 to-indigo-600 dark:from-emerald-400 dark:via-teal-300 dark:to-indigo-400 bg-clip-text text-transparent mb-3">
                    Gerçek İlanlar · Sıfır Mağazalar ve İkinci El Modu
                  </p>
                  <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-slate-900 dark:text-white text-balance leading-[1.12]">
                    En ucuz gerçek ilanı{" "}
                    <span className="bg-gradient-to-r from-emerald-600 via-teal-600 to-sky-600 dark:from-emerald-400 dark:via-teal-300 dark:to-sky-400 bg-clip-text text-transparent">
                      saniyeler içinde
                    </span>{" "}
                    bulun.
                  </h1>
                  <p className="text-base sm:text-lg text-slate-600 dark:text-slate-300 mt-4 leading-relaxed max-w-2xl mx-auto">
                    Sıfır mağazalarda ve Letgo sıfır ilanlarında en düşük fiyatı geçmiş grafiğiyle
                    inceleyin; <strong>İkinci El Modu</strong> ile 20.000 – 50.000 TL bütçenize
                    uygun PS5 ve tüm güvenilir 2. el sitelerdeki en ucuz ilanları yakalayın.
                  </p>
                </div>

                {/* Mod Değiştirici + Arama Kutusu */}
                <div className="max-w-3xl mx-auto mt-8">
                  <div className="flex justify-center mb-4">
                    <div
                      role="tablist"
                      aria-label="Arama modu"
                      className="inline-flex items-center gap-1.5 p-1.5 bg-white/90 dark:bg-slate-800/90 backdrop-blur-sm rounded-2xl border border-slate-200/90 dark:border-slate-700 shadow-xs"
                    >
                      <button
                        type="button"
                        role="tab"
                        aria-selected={searchMode === "new"}
                        onClick={() => switchMode("new")}
                        className={`px-5 py-2 text-sm font-semibold rounded-xl transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                          searchMode === "new"
                            ? "bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-sm"
                            : "text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
                        }`}
                      >
                        Sıfır Mağazalar
                      </button>
                      <button
                        type="button"
                        role="tab"
                        aria-selected={searchMode === "secondHand"}
                        onClick={() => switchMode("secondHand")}
                        className={`px-5 py-2 text-sm font-semibold rounded-xl transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                          searchMode === "secondHand"
                            ? "bg-gradient-to-r from-indigo-600 via-violet-600 to-rose-500 text-white shadow-sm"
                            : "text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
                        }`}
                      >
                        İkinci El Modu
                      </button>
                    </div>
                  </div>

                  <form
                    onSubmit={handleSearchSubmit}
                    className={`p-2.5 bg-white dark:bg-slate-900 border-2 rounded-2xl shadow-[0_14px_40px_rgba(15,23,42,0.08)] transition-all ${
                      searchMode === "secondHand"
                        ? "border-indigo-200 dark:border-indigo-700 focus-within:border-indigo-500"
                        : "border-emerald-200 dark:border-emerald-800 focus-within:border-emerald-500"
                    }`}
                  >
                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                      <div className="relative flex-1 flex items-center">
                        <Search
                          className={`w-5 h-5 ml-3.5 shrink-0 ${
                            searchMode === "secondHand" ? "text-indigo-500" : "text-emerald-600"
                          }`}
                          aria-hidden="true"
                        />
                        <input
                          ref={searchInputRef}
                          type="search"
                          value={searchInput}
                          onChange={(e) => setSearchInput(e.target.value)}
                          placeholder={
                            searchMode === "secondHand"
                              ? "Örn: PS5, PlayStation, iPhone 13, Gaming PC..."
                              : "Örn: iPhone 16 128 GB, Dyson V15 Detect, Sony WH-1000XM5..."
                          }
                          aria-label="Karşılaştırılacak ürün adını girin"
                          className="w-full px-3.5 py-3 text-base text-slate-900 dark:text-white placeholder:text-slate-400 bg-transparent focus:outline-none"
                        />
                      </div>

                      <button
                        type="submit"
                        className={`px-6 py-3.5 text-sm font-bold text-white rounded-xl transition-all whitespace-nowrap shrink-0 cursor-pointer shadow-sm ${
                          searchMode === "secondHand"
                            ? "bg-gradient-to-r from-indigo-600 via-violet-600 to-rose-500 hover:from-indigo-700 hover:to-rose-600"
                            : "bg-gradient-to-r from-emerald-600 via-teal-600 to-cyan-600 hover:from-emerald-700 hover:to-cyan-700"
                        }`}
                      >
                        {searchMode === "secondHand" ? "2. El En Ucuzunu Bul" : "En Ucuzunu Bul"}
                      </button>
                    </div>

                    {/* İkinci El Modu Bütçe Aralığı Çubuğu */}
                    {searchMode === "secondHand" && (
                      <div className="mt-2.5 pt-2.5 border-t border-indigo-100 dark:border-slate-800 px-2 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-semibold text-indigo-900 dark:text-indigo-300 whitespace-nowrap">
                            Fiyat Aralığı:
                          </span>
                          <input
                            type="number"
                            min={0}
                            step={500}
                            value={minPriceInput}
                            onChange={(e) => setMinPriceInput(e.target.value)}
                            placeholder="Min TL"
                            aria-label="Minimum ikinci el fiyatı"
                            className="w-28 px-2.5 py-1.5 text-xs font-mono-tabular bg-indigo-50/50 dark:bg-slate-800 border border-indigo-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:outline-none focus:border-indigo-600"
                          />
                          <span className="text-slate-400 text-xs">–</span>
                          <input
                            type="number"
                            min={0}
                            step={500}
                            value={maxPriceInput}
                            onChange={(e) => setMaxPriceInput(e.target.value)}
                            placeholder="Max TL"
                            aria-label="Maksimum ikinci el fiyatı"
                            className="w-28 px-2.5 py-1.5 text-xs font-mono-tabular bg-indigo-50/50 dark:bg-slate-800 border border-indigo-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:outline-none focus:border-indigo-600"
                          />
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5">
                          {[
                            { label: "10k – 20k", min: "10000", max: "20000" },
                            { label: "20k – 50k", min: "20000", max: "50000" },
                            { label: "50k+", min: "50000", max: "" },
                            { label: "Tümü", min: "", max: "" },
                          ].map((preset) => {
                            const active =
                              minPriceInput === preset.min && maxPriceInput === preset.max;
                            return (
                              <button
                                key={preset.label}
                                type="button"
                                onClick={() => {
                                  setMinPriceInput(preset.min);
                                  setMaxPriceInput(preset.max);
                                }}
                                className={`px-2.5 py-1 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                                  active
                                    ? "bg-indigo-600 text-white"
                                    : "bg-indigo-50 dark:bg-slate-800 text-indigo-800 dark:text-indigo-300 hover:bg-indigo-100 dark:hover:bg-slate-700"
                                }`}
                              >
                                {preset.label}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </form>

                  {/* Hızlı Aramalar */}
                  <div className="flex flex-wrap items-center justify-center gap-2 mt-5">
                    <span className="text-xs font-medium text-slate-500 dark:text-slate-400 mr-1">
                      {searchMode === "secondHand" ? "2. el hızlı aramalar:" : "Popüler aramalar:"}
                    </span>
                    {searchMode === "secondHand"
                      ? QUICK_SEARCH_SECOND_HAND.map((item) => (
                          <button
                            key={item.label}
                            type="button"
                            onClick={() =>
                              void runSecondHandSearch(item.query, item.min, item.max)
                            }
                            className="px-3 py-1.5 text-xs font-semibold text-indigo-800 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/50 hover:bg-indigo-100 dark:hover:bg-indigo-900/60 border border-indigo-200/70 dark:border-indigo-800/70 rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            {item.label}
                          </button>
                        ))
                      : QUICK_SEARCH_NEW.map((q) => (
                          <button
                            key={q}
                            type="button"
                            onClick={() => void runNewSearch(q)}
                            className="px-3 py-1.5 text-xs font-semibold text-emerald-900 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/50 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 border border-emerald-200/70 dark:border-emerald-800/70 rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            {q}
                          </button>
                        ))}
                  </div>

                  {/* Son Aramalar */}
                  {recentSearches.length > 0 && searchMode === "new" && (
                    <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 mt-4 text-xs text-slate-500 dark:text-slate-400">
                      <span>Son aramalarınız:</span>
                      {recentSearches.map((item) => (
                        <button
                          key={item}
                          type="button"
                          onClick={() => void runNewSearch(item)}
                          className="text-slate-700 dark:text-slate-300 font-medium hover:text-emerald-700 dark:hover:text-emerald-400 hover:underline underline-offset-4 transition-colors cursor-pointer"
                        >
                          {item}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </motion.div>
            </section>

            {/* Uygulama Vitrini: İkinci El 20k-50k & Sıfır Radar (Üretilen Görseller) */}
            {settings.showFeaturedSection && (
              <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-12">
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <div className="bg-gradient-to-br from-emerald-50 via-white to-sky-50 dark:from-emerald-950/40 dark:via-slate-900 dark:to-sky-950/35 border border-emerald-200/80 dark:border-emerald-800/60 rounded-2xl overflow-hidden shadow-xs grid grid-cols-1 sm:grid-cols-12 items-stretch">
                    {settings.showImages && (
                      <div className="sm:col-span-5 aspect-[4/3] sm:aspect-auto overflow-hidden">
                        <img
                          src="/src/assets/images/hero_price_radar_1797284296414.jpg"
                          alt="EnUcuzuBul akıllı fiyat radarında teknoloji ürünleri"
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      </div>
                    )}
                    <div className={`${settings.showImages ? "sm:col-span-7" : "sm:col-span-12"} p-6 flex flex-col justify-between gap-4`}>
                      <div>
                        <div className="text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                          Sıfır Mağaza Radarı
                        </div>
                        <h2 className="text-lg font-bold text-slate-900 dark:text-white mt-1">
                          Kargo Dahil En Ucuz Gerçek Fiyat
                        </h2>
                        <p className="text-xs text-slate-600 dark:text-slate-300 mt-1.5 leading-relaxed">
                          Amazon.com.tr, Hepsiburada, Trendyol, n11, Teknosa ve Letgo sıfır ilanlarını
                          geçmiş fiyat grafiğiyle tek ekranda kıyaslayın.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => void runNewSearch("iPhone 16 128 GB")}
                        className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 dark:text-emerald-400 hover:text-emerald-800 self-start cursor-pointer"
                      >
                        <span>Sıfır İlanları Karşılaştır</span>
                        <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>

                  <div className="bg-gradient-to-br from-indigo-50 via-white to-rose-50 dark:from-indigo-950/45 dark:via-slate-900 dark:to-rose-950/35 border border-indigo-200/80 dark:border-indigo-800/60 rounded-2xl overflow-hidden shadow-xs grid grid-cols-1 sm:grid-cols-12 items-stretch">
                    {settings.showImages && (
                      <div className="sm:col-span-5 aspect-[4/3] sm:aspect-auto overflow-hidden">
                        <img
                          src="/src/assets/images/featured_console_ps5_1797284296756.jpg"
                          alt="PlayStation 5 ve kontrolcü ikinci el fiyat karşılaştırması"
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      </div>
                    )}
                    <div className={`${settings.showImages ? "sm:col-span-7" : "sm:col-span-12"} p-6 flex flex-col justify-between gap-4`}>
                      <div>
                        <div className="text-xs font-bold uppercase tracking-wider text-indigo-700 dark:text-indigo-400">
                          İkinci El Modu · 20.000 – 50.000 TL
                        </div>
                        <h2 className="text-lg font-bold text-slate-900 dark:text-white mt-1">
                          PS5 & 2. El Fırsatlarını Yakala
                        </h2>
                        <p className="text-xs text-slate-600 dark:text-slate-300 mt-1.5 leading-relaxed">
                          Letgo 2. el, Sahibinden, Oyuncusundan.com, Getmobil, EasyCep ve Dolap
                          ilanlarını 20k – 50k TL bütçende en ucuzdan sırala.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => void runSecondHandSearch("PS5", 20000, 50000)}
                        className="inline-flex items-center gap-1.5 text-xs font-bold text-indigo-700 dark:text-indigo-400 hover:text-indigo-800 self-start cursor-pointer"
                      >
                        <span>20k – 50k PS5 İlanlarını Gör</span>
                        <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </div>
              </section>
            )}

            {/* Popüler Ürünler Vitrini */}
            {settings.showFeaturedSection && (
              <>
                <section id="populer" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
                  <div className="mb-8">
                    <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
                      Popüler Ürünlerde Canlı İlanları İnceleyin
                    </h2>
                    <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
                      En çok aranan ürünlerde güncel mağaza fiyatlarını ve indirim geçmişini tek tıkla görün.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                    {FEATURED_PRODUCTS.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => void runNewSearch(item.query)}
                        className="group text-left bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 hover:border-emerald-300 dark:hover:border-emerald-700 rounded-2xl overflow-hidden transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg cursor-pointer flex flex-col"
                      >
                        {settings.showImages && (
                          <div className="aspect-[4/3] w-full bg-gradient-to-br from-slate-50 to-emerald-50/40 dark:from-slate-800 dark:to-slate-800 overflow-hidden">
                            <img
                              src={item.image}
                              alt={item.title}
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                            />
                          </div>
                        )}
                        <div className="p-5 flex-1 flex flex-col justify-between">
                          <div>
                            <div className="text-xs font-medium text-teal-700 dark:text-teal-400">
                              {item.subtitle}
                            </div>
                            <h3 className="text-base font-bold text-slate-900 dark:text-white mt-1">
                              {item.title}
                            </h3>
                          </div>
                          <div className="mt-4 inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 dark:text-emerald-400 group-hover:text-emerald-800">
                            <span>Canlı İlanları Gör</span>
                            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                          </div>
                        </div>
                      </button>
                    ))}
                  </div>
                </section>

                {/* Renkli Kategoriler */}
                <section id="kategoriler" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-14">
                  <div className="bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-2xl p-6 sm:p-8 shadow-xs">
                    <div className="mb-6">
                      <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                        Kategorilere Göre Hızlı Keşif
                      </h2>
                      <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
                        Seçtiğiniz kategorideki öne çıkan ürün için canlı satıcı fiyatlarını açın.
                      </p>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5">
                      {CATEGORY_CARDS.map((cat) => {
                        const Icon = cat.Icon;
                        return (
                          <button
                            key={cat.name}
                            type="button"
                            onClick={() => void runNewSearch(cat.sample)}
                            className={`p-4 text-left bg-gradient-to-br border rounded-2xl transition-all hover:-translate-y-0.5 cursor-pointer ${cat.cardClass}`}
                          >
                            <div
                              className={`w-9 h-9 rounded-xl flex items-center justify-center mb-3 shadow-xs ${cat.iconClass}`}
                            >
                              <Icon className="w-4 h-4" aria-hidden="true" />
                            </div>
                            <div className="text-sm font-bold text-slate-900 dark:text-white">
                              {cat.name}
                            </div>
                            <div className="text-xs text-slate-600 dark:text-slate-400 mt-0.5 truncate">
                              {cat.sample}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </section>
              </>
            )}

            {/* Takip Listem */}
            <section id="takip-listem" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-14">
              <div className="bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-2xl p-6 sm:p-8 shadow-xs">
                <div className="flex items-center justify-between gap-4 mb-5">
                  <div>
                    <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                      Takip Listem
                    </h2>
                    <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
                      İzlediğiniz ürünlerin güncel fiyatlarını tek tıkla tekrar kontrol edin.
                    </p>
                  </div>
                  <div className="w-10 h-10 rounded-xl bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 flex items-center justify-center text-amber-600 dark:text-amber-400 shrink-0">
                    <Bookmark className="w-5 h-5" aria-hidden="true" />
                  </div>
                </div>

                {watchlist.length === 0 ? (
                  <div className="py-8 text-center border border-dashed border-slate-200 dark:border-slate-700 rounded-xl bg-slate-50/50 dark:bg-slate-800/30">
                    <p className="text-sm text-slate-600 dark:text-slate-400">
                      Henüz takip ettiğiniz bir ürün yok. Bir ürün arayıp &ldquo;Fiyatı Takip
                      Et&rdquo; butonuna tıklayarak buraya kaydedebilirsiniz.
                    </p>
                  </div>
                ) : (
                  <div className="divide-y divide-slate-100 dark:divide-slate-800">
                    {watchlist.map((item) => (
                      <div
                        key={item.id}
                        className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <div className="flex items-center gap-3.5 min-w-0">
                          {item.productImage ? (
                            <img
                              src={item.productImage}
                              alt={item.productTitle}
                              referrerPolicy="no-referrer"
                              className="w-11 h-11 rounded-lg object-contain bg-white border border-slate-100 p-1 shrink-0"
                            />
                          ) : (
                            <div className="w-11 h-11 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-100 dark:border-emerald-800 flex items-center justify-center shrink-0">
                              <ShoppingBag
                                className="w-4 h-4 text-emerald-600"
                                aria-hidden="true"
                              />
                            </div>
                          )}
                          <div className="min-w-0">
                            <div className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                              {item.productTitle}
                            </div>
                            <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                              {item.category} · Kayıtlı en ucuz:{" "}
                              <span className="font-mono-tabular font-bold text-emerald-700 dark:text-emerald-400">
                                {formatTRY(item.lastMinPrice)}
                              </span>{" "}
                              ({item.bestStore}) · {formatShortDateTR(item.savedAt)}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => void runNewSearch(item.query, item.productPath)}
                            className="px-3.5 py-2 text-xs font-semibold text-white bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 rounded-lg transition-all whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            Güncel İlanları Tara
                          </button>
                          <button
                            type="button"
                            onClick={() => removeWatchItem(item.id)}
                            aria-label={`${item.productTitle} ürününü takip listesinden kaldır`}
                            className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" aria-hidden="true" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </section>

            {/* Renkli Nasıl Çalışır Kartları */}
            <section id="nasil-calisir" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-16">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="bg-gradient-to-br from-emerald-50/80 to-white dark:from-emerald-950/40 dark:to-slate-900 border border-emerald-200/80 dark:border-emerald-800/70 rounded-2xl p-6 shadow-xs">
                  <div className="w-10 h-10 rounded-xl bg-emerald-600 flex items-center justify-center text-white mb-4 shadow-xs">
                    <Search className="w-4 h-4" aria-hidden="true" />
                  </div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">
                    01. Sıfır ve 2. El Doğru Bölmelerde
                  </h3>
                  <p className="text-sm text-slate-600 dark:text-slate-300 mt-2 leading-relaxed">
                    Amazon.com.tr, Hepsiburada, Trendyol, n11 ile Letgo/Oyuncusundan sıfır ilanları
                    Sıfır Mağazalarda; Letgo 2. el, Oyuncusundan, Getmobil, Sahibinden, EasyCep ve
                    Dolap ise İkinci El Modunda toplanır.
                  </p>
                </div>

                <div className="bg-gradient-to-br from-indigo-50/80 to-white dark:from-indigo-950/40 dark:to-slate-900 border border-indigo-200/80 dark:border-indigo-800/70 rounded-2xl p-6 shadow-xs">
                  <div className="w-10 h-10 rounded-xl bg-indigo-600 flex items-center justify-center text-white mb-4 shadow-xs">
                    <ShoppingBag className="w-4 h-4" aria-hidden="true" />
                  </div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">
                    02. Bütçe Aralığı ve En Ucuz Sıralama
                  </h3>
                  <p className="text-sm text-slate-600 dark:text-slate-300 mt-2 leading-relaxed">
                    Hem sıfırda kargo dahil gerçek tutar hem de 2. elde 20.000 – 50.000 TL gibi
                    özel bütçe filtreleriyle en ucuz ilanlar anında en üste sıralanır.
                  </p>
                </div>

                <div className="bg-gradient-to-br from-amber-50/80 to-white dark:from-amber-950/40 dark:to-slate-900 border border-amber-200/80 dark:border-amber-800/70 rounded-2xl p-6 shadow-xs">
                  <div className="w-10 h-10 rounded-xl bg-amber-500 flex items-center justify-center text-white mb-4 shadow-xs">
                    <LineChart className="w-4 h-4" aria-hidden="true" />
                  </div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">
                    03. Geçmiş Fiyat Analizi
                  </h3>
                  <p className="text-sm text-slate-600 dark:text-slate-300 mt-2 leading-relaxed">
                    30 gün, 90 gün ve 6 aylık fiyat grafiği ile mevcut indirimin gerçekten fırsat
                    olup olmadığını satın almadan önce doğrulayın.
                  </p>
                </div>
              </div>
            </section>
          </>
        )}
      </main>

      <footer className="bg-white dark:bg-slate-900 border-t border-slate-200/80 dark:border-slate-800 py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500 dark:text-slate-400">
          <div className="font-bold bg-gradient-to-r from-emerald-700 to-sky-700 dark:from-emerald-400 dark:to-sky-400 bg-clip-text text-transparent">
            EnUcuzuBul
          </div>
          <div>
            Mağaza ilanları ve fiyatlar ilgili sıfır ve ikinci el platformlardan anlık olarak derlenmektedir.
          </div>
        </div>
      </footer>

      <SettingsModal
        isOpen={isSettingsOpen}
        settings={settings}
        recentCount={recentSearches.length}
        watchlistCount={watchlist.length}
        onClose={() => setIsSettingsOpen(false)}
        onUpdate={updateSettings}
        onClearHistory={() => setRecentSearches([])}
        onResetDefaults={() => updateSettings(DEFAULT_SETTINGS)}
      />
    </div>
  );
}
