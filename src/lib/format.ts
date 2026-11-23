export function formatRate(min: number | null, max: number | null, locale = "en") {
  if (min === null && max === null) return null;
  const format = (value: number) =>
    `$${new Intl.NumberFormat(locale, { maximumFractionDigits: 0 }).format(value)} USD`;
  if (min !== null && max !== null && min !== max) {
    return `${format(min)} – ${format(max)}`;
  }
  return format((min ?? max) as number);
}

export function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");
}
