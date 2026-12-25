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
const ageFormat = new Intl.RelativeTimeFormat("en");
const integerFormat = new Intl.NumberFormat("en-US");

export const formatDate = (iso: string) => dateFormat.format(new Date(iso));
export const formatCompact = (value: number) => compactFormat.format(value);
export const formatInteger = (value: number) => integerFormat.format(value);

/** How long before `now` something happened, in the largest unit that fits: "2 years ago". */
export function formatAge(iso: string, now: string): string {
  const days = Math.max(0, Math.floor((Date.parse(now) - Date.parse(iso)) / 86_400_000));
  if (days === 0) return "Today";
  if (days < 60) return ageFormat.format(-days, "day");
  if (days < 730) return ageFormat.format(-Math.floor(days / 30.44), "month");
  return ageFormat.format(-Math.floor(days / 365), "year");
}

/** Decimal units, the same as Finder. */
export function formatSize(bytes: number): string {
  if (bytes >= 999_950_000) return `${(bytes / 1e9).toFixed(1)} GB`;
  const megabytes = bytes / 1e6;
  return `${megabytes < 10 ? megabytes.toFixed(1) : Math.round(megabytes)} MB`;
}
