export function formatTRY(amount: number): string {
  const hasCents = Math.abs(amount - Math.round(amount)) >= 0.01;
  return (
    new Intl.NumberFormat("tr-TR", {
      style: "decimal",
      minimumFractionDigits: hasCents ? 2 : 0,
      maximumFractionDigits: hasCents ? 2 : 0,
    }).format(amount) + " TL"
  );
}

export function formatShortDateTR(isoDate: string): string {
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return new Intl.DateTimeFormat("tr-TR", {
    day: "numeric",
    month: "short",
  }).format(parsed);
}

export function formatFullDateTR(isoDate: string): string {
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return new Intl.DateTimeFormat("tr-TR", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(parsed);
}

export function getStoreMonogram(storeName: string): {
  initials: string;
  bgClass: string;
  textClass: string;
  borderClass: string;
} {
  const lower = storeName.toLowerCase();
  if (lower.includes("amazon")) {
    return {
      initials: "AMZ",
      bgClass: "bg-slate-900",
      textClass: "text-amber-400",
      borderClass: "border-amber-400/30",
    };
  }
  if (lower.includes("hepsiburada")) {
    return {
      initials: "HB",
      bgClass: "bg-orange-500",
      textClass: "text-white",
      borderClass: "border-orange-300",
    };
  }
  if (lower.includes("trendyol")) {
    return {
      initials: "TY",
      bgClass: "bg-amber-500",
      textClass: "text-white",
      borderClass: "border-amber-300",
    };
  }
  if (lower.includes("n11")) {
    return {
      initials: "N11",
      bgClass: "bg-indigo-600",
      textClass: "text-white",
      borderClass: "border-indigo-300",
    };
  }
  if (lower.includes("teknosa")) {
    return {
      initials: "TK",
      bgClass: "bg-sky-600",
      textClass: "text-white",
      borderClass: "border-sky-300",
    };
  }
  if (lower.includes("mediamarkt")) {
    return {
      initials: "MM",
      bgClass: "bg-rose-600",
      textClass: "text-white",
      borderClass: "border-rose-300",
    };
  }
  if (lower.includes("vatan")) {
    return {
      initials: "VT",
      bgClass: "bg-blue-700",
      textClass: "text-white",
      borderClass: "border-blue-300",
    };
  }
  if (lower.includes("pazarama")) {
    return {
      initials: "PZ",
      bgClass: "bg-emerald-600",
      textClass: "text-white",
      borderClass: "border-emerald-300",
    };
  }
  if (lower.includes("idefix")) {
    return {
      initials: "ID",
      bgClass: "bg-cyan-600",
      textClass: "text-white",
      borderClass: "border-cyan-300",
    };
  }
  if (lower.includes("pttavm")) {
    return {
      initials: "PT",
      bgClass: "bg-yellow-400",
      textClass: "text-slate-950",
      borderClass: "border-yellow-300",
    };
  }
  if (lower.includes("letgo")) {
    return {
      initials: "LG",
      bgClass: "bg-rose-500",
      textClass: "text-white",
      borderClass: "border-rose-300",
    };
  }
  if (lower.includes("oyuncusundan")) {
    return {
      initials: "OY",
      bgClass: "bg-violet-600",
      textClass: "text-white",
      borderClass: "border-violet-300",
    };
  }
  if (lower.includes("sahibinden")) {
    return {
      initials: "SH",
      bgClass: "bg-amber-400",
      textClass: "text-slate-950",
      borderClass: "border-amber-300",
    };
  }
  if (lower.includes("getmobil")) {
    return {
      initials: "GM",
      bgClass: "bg-emerald-600",
      textClass: "text-white",
      borderClass: "border-emerald-300",
    };
  }
  if (lower.includes("easycep")) {
    return {
      initials: "EC",
      bgClass: "bg-cyan-600",
      textClass: "text-white",
      borderClass: "border-cyan-300",
    };
  }
  if (lower.includes("dolap")) {
    return {
      initials: "DL",
      bgClass: "bg-teal-500",
      textClass: "text-white",
      borderClass: "border-teal-300",
    };
  }
  if (lower.includes("gürgençler") || lower.includes("gurgenc")) {
    return {
      initials: "GG",
      bgClass: "bg-slate-800",
      textClass: "text-white",
      borderClass: "border-slate-300",
    };
  }
  if (lower.includes("troy")) {
    return {
      initials: "TR",
      bgClass: "bg-slate-800",
      textClass: "text-white",
      borderClass: "border-slate-300",
    };
  }
  const clean = storeName.replace(/[^a-zA-Z0-9]/g, "").slice(0, 2).toUpperCase() || "MG";
  return {
    initials: clean,
    bgClass: "bg-teal-600",
    textClass: "text-white",
    borderClass: "border-teal-300",
  };
}
