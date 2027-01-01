import { t } from '@/i18n';
import { cityById, isKnownCity, type CityId } from './cities';
import type { PrayerLocation } from './settings';

export const cityName = (id: CityId) => isKnownCity(id) ? t(`prayers.cities.${id}`) : cityById(id).commune!.name;
export const countryName = (id: CityId) => t(`prayers.countries.${cityById(id).country}`);
/** What tells a city from another of its name: its province, or its country abroad; nothing for a known Moroccan city. */
export const cityDetail = (id: CityId) => { const { commune, country } = cityById(id); return commune?.province ?? (country === 'MA' ? undefined : countryName(id)); };

/** The place's name: its city, near a city, or "my location". */
export function placeName(location: PrayerLocation): string {
  if (location.city) return cityName(location.city);
  if (location.near) return t('prayers.location.near', { city: cityName(location.near) });
  return location.name ?? t('prayers.location.current');
}
