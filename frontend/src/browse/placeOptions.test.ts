import { describe, expect, it } from 'vitest';
import { COUNTRY_OPTIONS, PLACE_DATA_SOURCE, loadCityOptions } from './placeOptions';

describe('country and city filter options', () => {
  it('includes the GeoNames country/area list without treating it as inventory coverage', () => {
    expect(COUNTRY_OPTIONS.length).toBeGreaterThanOrEqual(240);
    expect(new Set(COUNTRY_OPTIONS.map((country) => country.code)).size).toBe(COUNTRY_OPTIONS.length);
    expect(COUNTRY_OPTIONS.find((country) => country.code === 'IN')?.name).toBe('India');
    expect(PLACE_DATA_SOURCE.name).toBe('GeoNames');
    expect(PLACE_DATA_SOURCE.license_url).toBe('https://creativecommons.org/licenses/by/4.0/');
  });

  it('loads city suggestions for only the selected country', async () => {
    const india = await loadCityOptions('IN');
    expect(india.some((city) => city.name === 'Mumbai')).toBe(true);
    expect(india.some((city) => city.name === 'New Delhi' && city.is_capital)).toBe(true);
    expect(india.some((city) => city.name === 'Dubai')).toBe(false);

    const emirates = await loadCityOptions('AE');
    expect(emirates.some((city) => city.name === 'Dubai')).toBe(true);
    expect(emirates.some((city) => city.name === 'Mumbai')).toBe(false);
  });

  it('returns an empty option list for an unknown code or a source with no major city names', async () => {
    expect(await loadCityOptions('ZZ')).toEqual([]);
    expect(await loadCityOptions('AQ')).toEqual([]);
  });
});
