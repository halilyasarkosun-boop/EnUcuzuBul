import { useEffect, useMemo, useState } from "react";
import { TrendingDown, TrendingUp, Minus } from "lucide-react";
import type { HistoryAnalysis, PriceHistoryPoint } from "../types";
import { formatFullDateTR, formatShortDateTR, formatTRY } from "../utils/format";

interface PriceHistoryChartProps {
  history: PriceHistoryPoint[];
  analysis: HistoryAnalysis;
  currentMinPrice: number;
  defaultRange?: RangeKey;
}

export type RangeKey = "30d" | "90d" | "180d";

const RANGE_OPTIONS: Array<{ key: RangeKey; label: string; days: number }> = [
  { key: "30d", label: "30 Gün", days: 35 },
  { key: "90d", label: "90 Gün", days: 95 },
  { key: "180d", label: "6 Ay", days: 200 },
];

export function PriceHistoryChart({
  history,
  analysis,
  currentMinPrice,
  defaultRange = "180d",
}: PriceHistoryChartProps) {
  const [range, setRange] = useState<RangeKey>(defaultRange);
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  useEffect(() => {
    setRange(defaultRange);
  }, [defaultRange]);

  const visiblePoints = useMemo(() => {
    if (history.length <= 2) return history;
    const selectedRange = RANGE_OPTIONS.find((r) => r.key === range) ?? RANGE_OPTIONS[2];
    const latestTime = Date.parse(history[history.length - 1].date) || Date.now();
    const cutoff = latestTime - selectedRange.days * 24 * 60 * 60 * 1000;

    const filtered = history.filter((pt) => Date.parse(pt.date) >= cutoff);
    if (filtered.length >= 3) return filtered;
    return history.slice(Math.max(0, history.length - 4));
  }, [history, range]);

  const metrics = useMemo(() => {
    if (visiblePoints.length === 0) {
      return {
        min: currentMinPrice,
        max: currentMinPrice,
        avg: currentMinPrice,
        diffPercent: 0,
      };
    }
    const mins = visiblePoints.map((p) => p.minPrice);
    const min = Math.min(...mins);
    const max = Math.max(...mins);
    const avg = Math.round(mins.reduce((s, v) => s + v, 0) / mins.length);
    const diffPercent = avg > 0 ? Math.round(((currentMinPrice - avg) / avg) * 100) : 0;
    return { min, max, avg, diffPercent };
  }, [visiblePoints, currentMinPrice]);

  const chartDimensions = {
    width: 720,
    height: 240,
    padTop: 22,
    padRight: 20,
    padBottom: 34,
    padLeft: 74,
  };

  const innerW = chartDimensions.width - chartDimensions.padLeft - chartDimensions.padRight;
  const innerH = chartDimensions.height - chartDimensions.padTop - chartDimensions.padBottom;

  const { yMin, yMax, coords, avgY, minIdx } = useMemo(() => {
    const prices = visiblePoints.map((p) => p.minPrice);
    const rawMin = Math.min(...prices, metrics.avg);
    const rawMax = Math.max(...prices, metrics.avg);
    const spread = Math.max(rawMax - rawMin, rawMax * 0.08, 100);
    const paddedMin = Math.max(0, Math.floor((rawMin - spread * 0.18) / 10) * 10);
    const paddedMax = Math.ceil((rawMax + spread * 0.18) / 10) * 10;
    const denominator = Math.max(paddedMax - paddedMin, 1);

    const getX = (idx: number) => {
      if (visiblePoints.length <= 1) return chartDimensions.padLeft + innerW / 2;
      return chartDimensions.padLeft + (idx / (visiblePoints.length - 1)) * innerW;
    };

    const getY = (val: number) =>
      chartDimensions.padTop + innerH - ((val - paddedMin) / denominator) * innerH;

    const computed = visiblePoints.map((pt, idx) => ({
      ...pt,
      x: getX(idx),
      y: getY(pt.minPrice),
    }));

    let lowestIdx = 0;
    for (let i = 1; i < computed.length; i++) {
      if (computed[i].minPrice <= computed[lowestIdx].minPrice) {
        lowestIdx = i;
      }
    }

    return {
      yMin: paddedMin,
      yMax: paddedMax,
      coords: computed,
      avgY: getY(metrics.avg),
      minIdx: lowestIdx,
    };
  }, [visiblePoints, metrics.avg, innerW, innerH]);

  const linePath = useMemo(() => {
    if (coords.length === 0) return "";
    return coords
      .map((pt, idx) => `${idx === 0 ? "M" : "L"} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`)
      .join(" ");
  }, [coords]);

  const areaPath = useMemo(() => {
    if (coords.length === 0) return "";
    const baselineY = chartDimensions.padTop + innerH;
    const first = coords[0];
    const last = coords[coords.length - 1];
    return `${linePath} L ${last.x.toFixed(1)} ${baselineY.toFixed(1)} L ${first.x.toFixed(1)} ${baselineY.toFixed(1)} Z`;
  }, [coords, linePath, innerH]);

  const activePoint =
    hoveredIndex !== null && coords[hoveredIndex]
      ? coords[hoveredIndex]
      : coords[coords.length - 1];

  const yTicks = useMemo(() => {
    const mid = Math.round((yMin + yMax) / 2);
    return [yMax, mid, yMin];
  }, [yMin, yMax]);

  const verdictBadge = useMemo(() => {
    if (metrics.diffPercent <= -4 || currentMinPrice <= metrics.min * 1.01) {
      return {
        label:
          currentMinPrice <= metrics.min * 1.01
            ? "Seçili dönemin en düşük fiyatı"
            : `Dönem ortalamasının %${Math.abs(metrics.diffPercent)} altında`,
        toneClass:
          "text-emerald-800 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/50 border-emerald-200 dark:border-emerald-800",
        Icon: TrendingDown,
      };
    }
    if (metrics.diffPercent >= 4) {
      return {
        label: `Dönem ortalamasının %${metrics.diffPercent} üzerinde`,
        toneClass:
          "text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/50 border-amber-200 dark:border-amber-800",
        Icon: TrendingUp,
      };
    }
    return {
      label: analysis.verdictLabel || "Piyasa ortalamasına yakın seyrediyor",
      toneClass:
        "text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700",
      Icon: Minus,
    };
  }, [metrics, currentMinPrice, analysis.verdictLabel]);

  const VerdictIcon = verdictBadge.Icon;

  return (
    <section
      aria-labelledby="price-history-heading"
      className="bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-2xl p-6 shadow-[0_4px_20px_rgba(15,23,42,0.04)]"
    >
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 mb-5">
        <div>
          <h2 id="price-history-heading" className="text-lg font-bold text-slate-900 dark:text-white">
            Geçmiş Fiyat Değişimleri
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Mevcut indirimin gerçekliğini dönemsel en düşük ve ortalama piyasa fiyatıyla kıyaslayın.
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Fiyat geçmişi zaman aralığı"
          className="inline-flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg shrink-0 self-start"
        >
          {RANGE_OPTIONS.map((opt) => {
            const active = range === opt.key;
            return (
              <button
                key={opt.key}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  setRange(opt.key);
                  setHoveredIndex(null);
                }}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? "bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs"
                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* İndirim Değerlendirme Özeti */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 mb-5 border-b border-slate-100 dark:border-slate-800">
        <div
          className={`inline-flex items-center gap-2 px-3 py-2 rounded-lg border text-sm font-medium ${verdictBadge.toneClass}`}
        >
          <VerdictIcon className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{verdictBadge.label}</span>
        </div>

        <div className="grid grid-cols-3 gap-6 text-left lg:text-right">
          <div>
            <div className="text-xs text-slate-500 dark:text-slate-400">Dönem En Düşük</div>
            <div className="text-sm font-semibold text-slate-900 dark:text-white font-mono-tabular mt-0.5">
              {formatTRY(metrics.min)}
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-500 dark:text-slate-400">Dönem Ortalama</div>
            <div className="text-sm font-semibold text-slate-900 dark:text-white font-mono-tabular mt-0.5">
              {formatTRY(metrics.avg)}
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-500 dark:text-slate-400">Dönem En Yüksek</div>
            <div className="text-sm font-semibold text-slate-900 dark:text-white font-mono-tabular mt-0.5">
              {formatTRY(metrics.max)}
            </div>
          </div>
        </div>
      </div>

      {/* Aktif Nokta Okuma Şeridi */}
      {activePoint && (
        <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600 dark:text-slate-400 mb-3">
          <div className="flex items-center gap-2">
            <span className="font-medium text-slate-900 dark:text-white">
              {formatFullDateTR(activePoint.date)}
            </span>
            <span aria-hidden="true">·</span>
            <span>
              En düşük{" "}
              <strong className="font-mono-tabular text-emerald-700 dark:text-emerald-400">
                {formatTRY(activePoint.minPrice)}
              </strong>
            </span>
            <span aria-hidden="true">·</span>
            <span>
              Piyasa ort.{" "}
              <span className="font-mono-tabular text-slate-700 dark:text-slate-300">
                {formatTRY(activePoint.avgPrice)}
              </span>
            </span>
          </div>
          <div className="flex items-center gap-4 text-xs text-slate-500 dark:text-slate-400">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-0.5 bg-emerald-600 inline-block" aria-hidden="true" />
              <span>En düşük fiyat seyri</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span
                className="w-3 h-0 border-t border-dashed border-slate-400 inline-block"
                aria-hidden="true"
              />
              <span>Dönem ortalaması</span>
            </span>
          </div>
        </div>
      )}

      {/* Etkileşimli SVG Grafik */}
      <div className="w-full overflow-hidden">
        <svg
          viewBox={`0 0 ${chartDimensions.width} ${chartDimensions.height}`}
          className="w-full h-56 sm:h-64 select-none"
          role="img"
          aria-label="Seçili ürünün geçmiş fiyat değişim grafiği"
          onMouseLeave={() => setHoveredIndex(null)}
        >
          <defs>
            <linearGradient id="enucuzubul-area-grad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#10B981" stopOpacity="0.22" />
              <stop offset="100%" stopColor="#10B981" stopOpacity="0.01" />
            </linearGradient>
          </defs>

          {/* Yatay Izgara ve Y Eksen Etiketleri */}
          {yTicks.map((val, idx) => {
            const y =
              chartDimensions.padTop +
              (idx / Math.max(yTicks.length - 1, 1)) * innerH;
            return (
              <g key={`${val}-${idx}`}>
                <line
                  x1={chartDimensions.padLeft}
                  y1={y}
                  x2={chartDimensions.width - chartDimensions.padRight}
                  y2={y}
                  className="stroke-slate-100 dark:stroke-slate-800"
                  strokeWidth="1"
                />
                <text
                  x={chartDimensions.padLeft - 10}
                  y={y + 4}
                  textAnchor="end"
                  className="fill-slate-400 dark:fill-slate-500 text-[11px]"
                  style={{ fontFamily: "var(--font-mono)" }}
                >
                  {new Intl.NumberFormat("tr-TR").format(val)}
                </text>
              </g>
            );
          })}

          {/* Dönem Ortalaması Kesikli Çizgisi */}
          <line
            x1={chartDimensions.padLeft}
            y1={avgY}
            x2={chartDimensions.width - chartDimensions.padRight}
            y2={avgY}
            stroke="#94A3B8"
            strokeWidth="1.25"
            strokeDasharray="4 4"
          />

          {/* Alan ve Çizgi */}
          {areaPath && <path d={areaPath} fill="url(#enucuzubul-area-grad)" />}
          {linePath && (
            <path
              d={linePath}
              fill="none"
              stroke="#10B981"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}

          {/* Hover Dikey Çizgisi */}
          {activePoint && (
            <line
              x1={activePoint.x}
              y1={chartDimensions.padTop}
              x2={activePoint.x}
              y2={chartDimensions.padTop + innerH}
              className="stroke-slate-300 dark:stroke-slate-600"
              strokeWidth="1"
            />
          )}

          {/* Veri Noktaları ve Etkileşim Bölgeleri */}
          {coords.map((pt, idx) => {
            const isHovered = hoveredIndex === idx;
            const isLowest = idx === minIdx;
            const isLast = idx === coords.length - 1;
            const showDot = isHovered || isLowest || isLast;
            const hitWidth = innerW / Math.max(coords.length, 1);

            return (
              <g key={`${pt.date}-${idx}`}>
                {showDot && (
                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r={isHovered ? 5.5 : 4}
                    fill={isLowest ? "#10B981" : "#FFFFFF"}
                    stroke="#10B981"
                    strokeWidth="2"
                  />
                )}
                <rect
                  x={pt.x - hitWidth / 2}
                  y={chartDimensions.padTop}
                  width={Math.max(hitWidth, 24)}
                  height={innerH}
                  fill="transparent"
                  className="cursor-crosshair"
                  onMouseEnter={() => setHoveredIndex(idx)}
                  onFocus={() => setHoveredIndex(idx)}
                  tabIndex={0}
                  aria-label={`${formatFullDateTR(pt.date)}: ${formatTRY(pt.minPrice)}`}
                />
              </g>
            );
          })}

          {/* X Eksen Tarih Etiketleri */}
          {coords.map((pt, idx) => {
            const step = Math.max(1, Math.floor(coords.length / 5));
            const shouldShow =
              idx === 0 || idx === coords.length - 1 || idx % step === 0;
            if (!shouldShow) return null;
            return (
              <text
                key={`xlabel-${pt.date}-${idx}`}
                x={pt.x}
                y={chartDimensions.height - 10}
                textAnchor={
                  idx === 0
                    ? "start"
                    : idx === coords.length - 1
                      ? "end"
                      : "middle"
                }
                className="fill-slate-400 dark:fill-slate-500 text-[11px]"
              >
                {formatShortDateTR(pt.date)}
              </text>
            );
          })}
        </svg>
      </div>
    </section>
  );
}
