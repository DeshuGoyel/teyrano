export function ogImageUrl(title: string, kicker?: string): string {
  const params = new URLSearchParams({ title });
  if (kicker) params.set("kicker", kicker);
  return `/api/og?${params.toString()}`;
}
