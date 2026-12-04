import { clsx, type ClassValue } from "clsx";

export function cn(...inputs: ClassValue[]) {
  return clsx(inputs);
}

// Currency configuration - can be extended per-outlet when backend supports it
export interface CurrencyConfig {
  code: string;
  locale: string;
}

export const DEFAULT_CURRENCY: CurrencyConfig = {
  code: "NPR",
  locale: "en-NP",
};

let activeCurrency: CurrencyConfig = DEFAULT_CURRENCY;

export function setActiveCurrency(config: CurrencyConfig) {
  activeCurrency = config;
}

export function getActiveCurrency(): CurrencyConfig {
  return activeCurrency;
}

export function formatCurrency(
  amount: string | number,
  currency?: CurrencyConfig,
): string {
  const value = typeof amount === "string" ? Number.parseFloat(amount) : amount;
  const cfg = currency ?? activeCurrency;
  return new Intl.NumberFormat(cfg.locale, {
    style: "currency",
    currency: cfg.code,
    currencyDisplay: "narrowSymbol",
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(Number.isFinite(value) ? value : 0);
}

export function formatDate(value: string | Date | null | undefined): string {
  if (!value) return "-";
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return "-";
  return date.toLocaleString();
}

export function formatCompactCurrency(
  amount: string | number,
  currency?: CurrencyConfig,
): string {
  const value = typeof amount === "string" ? Number.parseFloat(amount) : amount;
  const cfg = currency ?? activeCurrency;
  if (!Number.isFinite(value)) return `${cfg.code} 0`;
  return new Intl.NumberFormat(cfg.locale, {
    style: "currency",
    currency: cfg.code,
    currencyDisplay: "narrowSymbol",
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(value);
}
