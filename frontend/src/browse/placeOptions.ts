import countryOptionsData from '../data/country-options.json';

export interface CountryOption {
  code: string;
  name: string;
  continent: string;
}

export interface CityOption {
  name: string;
  is_capital: boolean;
}

interface CityChunk {
  cities_by_country: Record<string, CityOption[]>;
}

export const COUNTRY_OPTIONS: CountryOption[] = countryOptionsData.countries;
export const PLACE_DATA_SOURCE = countryOptionsData.source;

const cityChunkLoaders = import.meta.glob<{ default: CityChunk }>('../data/city-options/*.json');
const countryCityCache = new Map<string, Promise<CityOption[]>>();

export function loadCityOptions(countryCode: string): Promise<CityOption[]> {
  const code = countryCode.trim().toUpperCase();
  const country = COUNTRY_OPTIONS.find((option) => option.code === code);
  if (!country) return Promise.resolve([]);

  const cached = countryCityCache.get(code);
  if (cached) return cached;

  const chunkPath = `../data/city-options/${country.continent}.json`;
  const loadChunk = cityChunkLoaders[chunkPath];
  if (!loadChunk) return Promise.resolve([]);

  const pending = loadChunk().then((module) => module.default.cities_by_country[code] ?? []);
  countryCityCache.set(code, pending);
  void pending.catch(() => countryCityCache.delete(code));
  return pending;
}
