// Sample catalogue for the buyer app (docs/DESIGN_BUYER.md, from design/home_v3.html).
// Every object here is isSample: true and is illustrative: no backend, no live
// listings, no real verification. Photos are rendered as designed placeholders (no
// network) so the preview is deterministic and never implies a real listing image.
import type { Currency, FxTable, HomeCheck, SampleListing } from '../types';

// units of USD per 1 unit of the currency, with the date that makes the estimate honest.
export const FX: FxTable = {
  toUsd: { INR: 0.012, AED: 0.2723, GBP: 1.27, USD: 1 },
  date: '2026-01-15 (sample rate)',
};

export const CITIES: { slug: string; name: string; country: 'IN' | 'AE'; blurb: string }[] = [
  { slug: 'dubai', name: 'Dubai', country: 'AE', blurb: 'Freehold areas open to foreign buyers' },
  { slug: 'mumbai', name: 'Mumbai', country: 'IN', blurb: 'NRIs can buy homes here' },
  { slug: 'bengaluru', name: 'Bengaluru', country: 'IN', blurb: 'Tech-corridor homes' },
];

// [key, emoji, label]. A tag is a filter, not a claim about a real home.
export const CATEGORIES: [string, string, string][] = [
  ['all', '🏡', 'All homes'],
  ['verified', '🛡️', 'Checks complete'],
  ['sea', '🌊', 'Sea view'],
  ['metro', '🚇', 'Near metro'],
  ['visa', '🪪', 'Golden Visa'],
  ['villa', '🌴', 'Villas'],
  ['family', '👨‍👩‍👧', 'Family'],
  ['ready', '🔑', 'Ready to move'],
  ['offplan', '🏗️', 'Off-plan'],
  ['yield', '📈', 'Rental yield'],
  ['luxury', '✨', 'Luxury'],
];

// The seven checks a listing would carry once verified (names only; the verification
// pipeline is not wired, so each row is rendered from `status`, never asserted).
const CHECK_NAMES: [string, string][] = [
  ['title', 'The seller really owns it'],
  ['owner', 'The owner is who they say'],
  ['dues', 'No loans or dues on it'],
  ['permit', "It's approved and permitted"],
  ['agent', 'The agent is licensed'],
  ['price', 'The price makes sense'],
  ['photos', 'The photos are real'],
];

// Build a checks array from a passed count; the rest are 'in-progress' (never hidden).
function checks(passed: number): HomeCheck[] {
  return CHECK_NAMES.map(([key, name], i) => ({
    key,
    name,
    status: i < passed ? 'passed' : 'in-progress',
    source: i < passed ? 'Sample source label' : undefined,
    detail:
      i < passed
        ? 'Illustrative: shows what a verified check looks like.'
        : 'Illustrative: not yet run in this preview.',
  }));
}

interface Seed {
  id: string;
  slug: string;
  title: string;
  city: string;
  area: string;
  country: 'IN' | 'AE';
  currency: Currency;
  price: number;
  areaSqft: number;
  beds: number;
  baths: number;
  goldenVisa: boolean;
  categories: string[];
  checks: number;
  lat: number;
  lng: number;
}

const SEEDS: Seed[] = [
  { id: 'dxb-1', slug: 'marina-view-apartment', title: 'Marina-view apartment', city: 'dubai', area: 'Dubai Marina', country: 'AE', currency: 'AED', price: 1950000, areaSqft: 1180, beds: 2, baths: 2, goldenVisa: true, categories: ['sea', 'metro', 'visa', 'ready', 'verified'], checks: 7, lat: 25.0805, lng: 55.1403 },
  { id: 'dxb-2', slug: 'beachfront-villa', title: 'Beachfront villa', city: 'dubai', area: 'Palm Jumeirah', country: 'AE', currency: 'AED', price: 14500000, areaSqft: 6400, beds: 5, baths: 6, goldenVisa: true, categories: ['sea', 'villa', 'visa', 'ready', 'luxury'], checks: 6, lat: 25.1124, lng: 55.139 },
  { id: 'dxb-3', slug: 'burj-view-1bed', title: 'Burj-view 1 bed', city: 'dubai', area: 'Downtown Dubai', country: 'AE', currency: 'AED', price: 1600000, areaSqft: 780, beds: 1, baths: 1, goldenVisa: false, categories: ['metro', 'ready', 'verified', 'yield'], checks: 7, lat: 25.1972, lng: 55.2744 },
  { id: 'dxb-4', slug: 'family-villa-pool', title: 'Family villa with pool', city: 'dubai', area: 'Dubai Hills', country: 'AE', currency: 'AED', price: 6200000, areaSqft: 4100, beds: 4, baths: 5, goldenVisa: true, categories: ['villa', 'family', 'visa', 'ready'], checks: 6, lat: 25.106, lng: 55.245 },
  { id: 'dxb-5', slug: 'offplan-2bed', title: 'Off-plan 2 bed', city: 'dubai', area: 'Business Bay', country: 'AE', currency: 'AED', price: 1750000, areaSqft: 1050, beds: 2, baths: 2, goldenVisa: false, categories: ['offplan', 'metro', 'yield'], checks: 5, lat: 25.186, lng: 55.265 },
  { id: 'bom-1', slug: '3bhk-carter-road', title: '3 BHK near Carter Road', city: 'mumbai', area: 'Bandra West', country: 'IN', currency: 'INR', price: 85000000, areaSqft: 1450, beds: 3, baths: 3, goldenVisa: false, categories: ['sea', 'ready', 'verified', 'family'], checks: 7, lat: 19.064, lng: 72.826 },
  { id: 'bom-2', slug: 'lake-view-2bhk', title: 'Lake-view 2 BHK', city: 'mumbai', area: 'Powai', country: 'IN', currency: 'INR', price: 24000000, areaSqft: 980, beds: 2, baths: 2, goldenVisa: false, categories: ['metro', 'ready', 'yield', 'family'], checks: 6, lat: 19.1176, lng: 72.906 },
  { id: 'bom-3', slug: 'sea-facing-4bhk', title: 'Sea-facing 4 BHK', city: 'mumbai', area: 'Worli', country: 'IN', currency: 'INR', price: 210000000, areaSqft: 2600, beds: 4, baths: 4, goldenVisa: false, categories: ['sea', 'luxury', 'ready', 'verified'], checks: 7, lat: 19.0176, lng: 72.8174 },
  { id: 'bom-4', slug: '2bhk-under-construction', title: '2 BHK, under construction', city: 'mumbai', area: 'Thane West', country: 'IN', currency: 'INR', price: 11500000, areaSqft: 760, beds: 2, baths: 2, goldenVisa: false, categories: ['offplan', 'metro', 'yield'], checks: 5, lat: 19.2183, lng: 72.9781 },
  { id: 'blr-1', slug: '3bhk-gated', title: '3 BHK in gated community', city: 'bengaluru', area: 'Whitefield', country: 'IN', currency: 'INR', price: 19000000, areaSqft: 1720, beds: 3, baths: 3, goldenVisa: false, categories: ['metro', 'family', 'ready', 'verified'], checks: 7, lat: 12.9698, lng: 77.75 },
  { id: 'blr-2', slug: 'garden-villa', title: 'Garden villa', city: 'bengaluru', area: 'Indiranagar', country: 'IN', currency: 'INR', price: 68000000, areaSqft: 3200, beds: 4, baths: 4, goldenVisa: false, categories: ['villa', 'family', 'luxury'], checks: 6, lat: 12.9784, lng: 77.6408 },
  { id: 'blr-3', slug: 'villa-with-pool', title: 'Villa with pool', city: 'bengaluru', area: 'Sarjapur Road', country: 'IN', currency: 'INR', price: 34000000, areaSqft: 3000, beds: 4, baths: 4, goldenVisa: false, categories: ['villa', 'family', 'ready', 'verified'], checks: 7, lat: 12.86, lng: 77.785 },
  { id: 'blr-4', slug: '2bhk-near-metro', title: '2 BHK near metro', city: 'bengaluru', area: 'Hebbal', country: 'IN', currency: 'INR', price: 13500000, areaSqft: 1100, beds: 2, baths: 2, goldenVisa: false, categories: ['metro', 'yield', 'ready'], checks: 6, lat: 13.0358, lng: 77.597 },
];

export const LISTINGS: SampleListing[] = SEEDS.map((s) => ({
  id: s.id,
  slug: s.slug,
  title: s.title,
  city: s.city,
  country: s.country,
  currency: s.currency,
  price: s.price,
  areaSqft: s.areaSqft,
  beds: s.beds,
  baths: s.baths,
  // India residential is leasehold/copyhold in general; the eligibility heuristic keys
  // on country, but `freehold` is kept honest (false) for Indian homes.
  freehold: s.country === 'AE',
  goldenVisa: s.goldenVisa,
  categories: s.categories,
  photos: [
    { url: '', alt: `${s.title} - sample interior photo 1 (placeholder)` },
    { url: '', alt: `${s.title} - sample living area photo 2 (placeholder)` },
    { url: '', alt: `${s.title} - sample exterior photo 3 (placeholder)` },
  ],
  checks: checks(s.checks),
  lat: s.lat,
  lng: s.lng,
  isSample: true,
}));

export function areaName(slug: string): string {
  const seed = SEEDS.find((s) => s.city === slug);
  return seed ? seed.area : '';
}

export function findListing(id: string): SampleListing | undefined {
  return LISTINGS.find((l) => l.id === id || l.slug === id);
}

export function cityName(slug: string): string {
  return CITIES.find((c) => c.slug === slug)?.name ?? slug;
}

// City-centroid lat/lng for the approximate map framing (never an exact address).
export const CITY_CENTERS: Record<string, { lat: number; lng: number; zoom: number }> = {
  dubai: { lat: 25.12, lng: 55.22, zoom: 11 },
  mumbai: { lat: 19.07, lng: 72.87, zoom: 11 },
  bengaluru: { lat: 12.97, lng: 77.62, zoom: 11 },
};
