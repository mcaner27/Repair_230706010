const currencyFormatter = new Intl.NumberFormat('tr-TR', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function formatCurrency(amount: number | null | undefined): string {
  if (amount === null || amount === undefined || Number.isNaN(amount)) {
    return '—';
  }
  return `${currencyFormatter.format(amount)} ₺`;
}

function parseLocalDateTime(value: string): Date | null {
  if (!value) return null;
  // Support both YYYY-MM-DD and YYYY-MM-DDTHH:mm:ss without timezone shifting
  const dateOnlyMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value.trim());
  if (dateOnlyMatch) {
    const [, y, m, d] = dateOnlyMatch;
    return new Date(Number(y), Number(m) - 1, Number(d));
  }
  const dateTimeMatch = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?/.exec(value.trim());
  if (dateTimeMatch) {
    const [, y, m, d, hh, mm, ss] = dateTimeMatch;
    return new Date(Number(y), Number(m) - 1, Number(d), Number(hh), Number(mm), Number(ss ?? 0));
  }
  const fallback = new Date(value);
  return Number.isNaN(fallback.getTime()) ? null : fallback;
}

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

/**
 * Formats an ISO date or datetime string as DD.MM.YYYY (e.g., 27.12.2026).
 */
export function formatDate(value: string | null | undefined): string {
  if (!value) return '—';
  const date = parseLocalDateTime(value);
  if (!date) return value;
  return `${pad2(date.getDate())}.${pad2(date.getMonth() + 1)}.${date.getFullYear()}`;
}

/**
 * Formats an ISO datetime string as DD.MM.YYYY HH:mm (e.g., 27.12.2026 14:30).
 */
export function formatDateTime(value: string | null | undefined): string {
  if (!value) return '—';
  const date = parseLocalDateTime(value);
  if (!date) return value;
  return `${pad2(date.getDate())}.${pad2(date.getMonth() + 1)}.${date.getFullYear()} ${pad2(date.getHours())}:${pad2(date.getMinutes())}`;
}

/**
 * Formats an ISO date string as DD.MM (useful for chart axes).
 */
export function formatShortDate(value: string): string {
  const date = parseLocalDateTime(value);
  if (!date) return value;
  return `${pad2(date.getDate())}.${pad2(date.getMonth() + 1)}`;
}

/**
 * Returns local today's date in YYYY-MM-DD format.
 */
export function getTodayIsoDate(): string {
  const now = new Date();
  return `${now.getFullYear()}-${pad2(now.getMonth() + 1)}-${pad2(now.getDate())}`;
}

/**
 * Returns local current timestamp in YYYY-MM-DDTHH:mm:ss format (per contract 1.2).
 */
export function getNowLocalIso(): string {
  const now = new Date();
  return `${now.getFullYear()}-${pad2(now.getMonth() + 1)}-${pad2(now.getDate())}T${pad2(now.getHours())}:${pad2(now.getMinutes())}:${pad2(now.getSeconds())}`;
}

/**
 * Adds N days to today and returns YYYY-MM-DD.
 */
export function addDaysIsoDate(days: number): string {
  const target = new Date();
  target.setDate(target.getDate() + days);
  return `${target.getFullYear()}-${pad2(target.getMonth() + 1)}-${pad2(target.getDate())}`;
}

/**
 * Formats Turkish phone number cleanly for display if 11 digits starting with 0.
 */
export function formatPhone(phone: string | null | undefined): string {
  if (!phone) return '—';
  const digits = phone.replace(/\D/g, '');
  if (digits.length === 11 && digits.startsWith('0')) {
    return `${digits.slice(0, 4)} ${digits.slice(4, 7)} ${digits.slice(7, 9)} ${digits.slice(9)}`;
  }
  return phone;
}
