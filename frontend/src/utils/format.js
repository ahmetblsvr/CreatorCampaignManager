const CURRENCY_META = {
  TRY: { symbol: "TL", locale: "tr-TR", prefix: false },
  USD: { symbol: "$", locale: "en-US", prefix: true },
  EUR: { symbol: "€", locale: "de-DE", prefix: true }
};

export function formatMoney(amount, currency = "TRY") {
  const meta = CURRENCY_META[currency] || CURRENCY_META.TRY;
  const num = Number(amount || 0).toLocaleString(meta.locale, {
    maximumFractionDigits: 2
  });
  return meta.prefix ? `${meta.symbol}${num}` : `${num} ${meta.symbol}`;
}

export function formatCompactNumber(value) {
  const num = Number(value || 0);
  if (num >= 1_000_000) return `${(num / 1_000_000).toFixed(1)}M`;
  if (num >= 1_000) return `${(num / 1_000).toFixed(1)}B`;
  return String(num);
}

export function formatDateTime(isoString) {
  if (!isoString) return "";
  try {
    return new Date(isoString).toLocaleString("tr-TR", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit"
    });
  } catch {
    return isoString;
  }
}

export function daysUntil(dateString) {
  if (!dateString) return null;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const target = new Date(`${dateString}T00:00:00`);
  if (Number.isNaN(target.getTime())) return null;
  return Math.round((target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
}
