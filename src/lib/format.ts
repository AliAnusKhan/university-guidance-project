export function formatMoney(value: number | null | undefined) {
  if (value === null || value === undefined) return "—";
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(value);
}

export function formatDate(value: string | null | undefined, withTime = false) {
  if (!value) return "—";
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    ...(withTime ? { hour: "2-digit", minute: "2-digit" } : {}),
  }).format(new Date(value));
}

/** "20 Nov" (adds the year only when it differs from the current one). */
export function formatShortDate(value: string | null | undefined, now = new Date()) {
  if (!value) return "—";
  const d = new Date(value);
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    ...(d.getFullYear() !== now.getFullYear() ? { year: "numeric" } : {}),
  }).format(d);
}

export function formatBytes(bytes: number | null | undefined) {
  if (!bytes) return "";
  const units = ["B", "KB", "MB", "GB"];
  const i = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  return `${(bytes / 1024 ** i).toFixed(i ? 1 : 0)} ${units[i]}`;
}

export function displayName(p: { full_name: string | null; email?: string } | null | undefined) {
  if (!p) return "Unknown";
  return p.full_name || p.email || "Unknown";
}

/** Make a filename safe for a storage object key. */
export function storageKey(prefix: string, fileName: string) {
  const clean = fileName.normalize("NFKD").replace(/[^\w.\-]+/g, "_").slice(-100);
  return `${prefix}/${crypto.randomUUID()}-${clean}`;
}
