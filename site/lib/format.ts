const dateFormat = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});
const compactFormat = new Intl.NumberFormat("en-US", {
  notation: "compact",
  maximumFractionDigits: 1,
});
const integerFormat = new Intl.NumberFormat("en-US");

export const formatDate = (iso: string) => dateFormat.format(new Date(iso));
export const formatCompact = (value: number) => compactFormat.format(value);
export const formatInteger = (value: number) => integerFormat.format(value);

/** Decimal units, the same as Finder. */
export function formatSize(bytes: number): string {
  if (bytes >= 999_950_000) return `${(bytes / 1e9).toFixed(1)} GB`;
  const megabytes = bytes / 1e6;
  return `${megabytes < 10 ? megabytes.toFixed(1) : Math.round(megabytes)} MB`;
}
