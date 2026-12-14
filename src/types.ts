export interface Offer {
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

export interface ProductSpec {
  label: string;
  value: string;
}

export interface ProductVariant {
  label: string;
  priceText?: string;
  path: string;
  image?: string;
  active: boolean;
}

export interface MatchingProduct {
  id: string;
  title: string;
  brand: string;
  minPrice: number;
  offerCount: number;
  image: string;
  path: string;
}

export interface PriceStats {
  minPrice: number;
  maxPrice: number;
  avgPrice: number;
  savingsAmount: number;
  savingsPercent: number;
  offerCount: number;
  totalMarketOffers: number;
}

export interface PriceHistoryPoint {
  date: string;
  minPrice: number;
  avgPrice: number;
}

export interface HistoryAnalysis {
  periodMin: number;
  periodMax: number;
  periodAvg: number;
  diffFromAvgPercent: number;
  verdictLabel: string;
  verdictTone: "great" | "neutral" | "high";
}

export interface NewMarketplaceShortcut {
  platform: string;
  label: string;
  description: string;
  url: string;
}

export interface ComparisonResult {
  query: string;
  productTitle: string;
  productImage: string;
  productUrl: string;
  brand: string;
  category: string;
  summary: string;
  specs: ProductSpec[];
  capacityVariants: ProductVariant[];
  colorVariants: ProductVariant[];
  matchingProducts: MatchingProduct[];
  priceStats: PriceStats;
  priceHistory: PriceHistoryPoint[];
  historyAnalysis: HistoryAnalysis;
  offers: Offer[];
  newMarketplaceShortcuts: NewMarketplaceShortcut[];
  alternatives: string[];
  dataSourceLabel: string;
  searchedAt: string;
}

export interface SecondHandListing {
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

export interface SecondHandShortcut {
  platform: string;
  label: string;
  description: string;
  url: string;
}

export interface SecondHandResult {
  query: string;
  minPrice: number | null;
  maxPrice: number | null;
  listings: SecondHandListing[];
  shortcuts: SecondHandShortcut[];
  stats: {
    totalFound: number;
    minPrice: number | null;
    maxPrice: number | null;
    avgPrice: number | null;
  };
  searchedAt: string;
}

export interface WatchedProduct {
  id: string;
  query: string;
  productPath?: string;
  productTitle: string;
  productImage?: string;
  category: string;
  lastMinPrice: number;
  bestStore: string;
  savedAt: string;
}

export interface FeaturedProduct {
  id: string;
  title: string;
  subtitle: string;
  category: string;
  query: string;
  image: string;
}

export interface AppSettings {
  theme: "light" | "dark";
  defaultMode: "new" | "secondHand";
  defaultMinPrice: string;
  defaultMaxPrice: string;
  defaultSortMode: "cheapest" | "freeShipping" | "inStockFirst";
  defaultOnlyInStock: boolean;
  defaultChartRange: "30d" | "90d" | "180d";
  showPriceDiff: boolean;
  saveSearchHistory: boolean;
  compactMode: boolean;
  showImages: boolean;
  showPriceHistoryChart: boolean;
  maxOfferCount: 8 | 16 | 0;
  showFeaturedSection: boolean;
  onlyOnlinePaymentSecondHand: boolean;
}


