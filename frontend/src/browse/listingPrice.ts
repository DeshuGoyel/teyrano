import { formatCatalogueAmount, type PublicCatalogueCard } from './publicCatalogue';

export type CataloguePriceKind = 'sale' | 'rental' | 'unknown';

export interface CataloguePricePresentation {
  kind: CataloguePriceKind;
  label: string;
  amount: string;
  showAllInEstimate: boolean;
}

type CataloguePriceInput = Pick<PublicCatalogueCard, 'listing_type' | 'rent_frequency' | 'price' | 'currency'>
  & Partial<Pick<PublicCatalogueCard, 'all_in'>>;

const RENTAL_LABELS: Record<string, string> = {
  rent: 'Rent',
  lease: 'Lease',
  co_living: 'Co-living rent',
  short_term: 'Short-term rent',
};

const FREQUENCY_UNITS: Record<string, string> = {
  day: 'day',
  daily: 'day',
  week: 'week',
  weekly: 'week',
  month: 'month',
  monthly: 'month',
  quarter: 'quarter',
  quarterly: 'quarter',
  year: 'year',
  yearly: 'year',
  annual: 'year',
  annually: 'year',
};

function formatRentalAmount(amount: number, currency: string): string {
  const code = currency.toUpperCase();
  const locale = code === 'INR' ? 'en-IN' : 'en';
  const number = new Intl.NumberFormat(locale, { maximumFractionDigits: 20 }).format(amount);
  return code === 'INR' ? `₹${number}` : `${code} ${number}`;
}

function explicitFrequencyUnit(value: string | null | undefined): string | null {
  if (typeof value !== 'string') return null;
  return FREQUENCY_UNITS[value.trim().toLowerCase()] ?? null;
}

export function getCataloguePricePresentation(listing: CataloguePriceInput): CataloguePricePresentation {
  const type = typeof listing.listing_type === 'string' ? listing.listing_type.trim().toLowerCase() : '';
  if (type === 'sale') {
    return {
      kind: 'sale',
      label: 'List price',
      amount: formatCatalogueAmount(listing.price, listing.currency),
      showAllInEstimate: listing.all_in?.total !== null,
    };
  }

  const rentalLabel = RENTAL_LABELS[type];
  if (rentalLabel) {
    const unit = explicitFrequencyUnit(listing.rent_frequency);
    return {
      kind: 'rental',
      label: unit ? rentalLabel : `${rentalLabel} · period not stated`,
      amount: `${formatRentalAmount(listing.price, listing.currency)}${unit ? `/${unit}` : ''}`,
      showAllInEstimate: false,
    };
  }

  return {
    kind: 'unknown',
    label: 'Price as listed',
    amount: formatCatalogueAmount(listing.price, listing.currency),
    showAllInEstimate: false,
  };
}
