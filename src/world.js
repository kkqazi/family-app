/* Countries of the world for the flag games: ISO 3166-1 alpha-2 codes grouped by region.
 * 193 UN members plus Vatican City, Palestine and Taiwan, and Scotland, England and Wales
 * (the family lives in Scotland). Names come from the device (Intl.DisplayNames), with a few
 * friendlier overrides. Flags are emoji: iPhone, iPad, Android and Mac show them; Windows shows letters. */

export const REGIONS = {
  europe: { name: 'Europe', weight: 3, cc: ['AL', 'AD', 'AT', 'BY', 'BE', 'BA', 'BG', 'HR', 'CY', 'CZ', 'DK', 'EE', 'FI', 'FR', 'DE', 'GR', 'HU', 'IS', 'IE', 'IT', 'LV', 'LI', 'LT', 'LU', 'MT', 'MD', 'MC', 'ME', 'NL', 'MK', 'NO', 'PL', 'PT', 'RO', 'RU', 'SM', 'RS', 'SK', 'SI', 'ES', 'SE', 'CH', 'UA', 'GB', 'VA', 'GB-SCT', 'GB-ENG', 'GB-WLS'] },
  namerica: { name: 'North & Central America', short: 'N. America', weight: 3, cc: ['US', 'CA', 'MX', 'GT', 'BZ', 'SV', 'HN', 'NI', 'CR', 'PA', 'CU', 'JM', 'HT', 'DO', 'BS', 'BB', 'TT', 'AG', 'DM', 'GD', 'KN', 'LC', 'VC'] },
  samerica: { name: 'South America', short: 'S. America', weight: 3, cc: ['AR', 'BO', 'BR', 'CL', 'CO', 'EC', 'GY', 'PY', 'PE', 'SR', 'UY', 'VE'] },
  africa: { name: 'Africa', weight: 3, cc: ['DZ', 'AO', 'BJ', 'BW', 'BF', 'BI', 'CV', 'CM', 'CF', 'TD', 'KM', 'CG', 'CD', 'CI', 'DJ', 'EG', 'GQ', 'ER', 'SZ', 'ET', 'GA', 'GM', 'GH', 'GN', 'GW', 'KE', 'LS', 'LR', 'LY', 'MG', 'MW', 'ML', 'MR', 'MU', 'MA', 'MZ', 'NA', 'NE', 'NG', 'RW', 'ST', 'SN', 'SC', 'SL', 'SO', 'ZA', 'SS', 'SD', 'TZ', 'TG', 'TN', 'UG', 'ZM', 'ZW'] },
  asia: { name: 'Asia & Middle East', short: 'Asia', weight: 1, cc: ['AF', 'AM', 'AZ', 'BH', 'BD', 'BT', 'BN', 'KH', 'CN', 'GE', 'IN', 'ID', 'IR', 'IQ', 'IL', 'JP', 'JO', 'KZ', 'KW', 'KG', 'LA', 'LB', 'MY', 'MV', 'MN', 'MM', 'NP', 'KP', 'OM', 'PK', 'PS', 'PH', 'QA', 'SA', 'SG', 'KR', 'LK', 'SY', 'TW', 'TJ', 'TH', 'TL', 'TR', 'TM', 'AE', 'UZ', 'VN', 'YE'] },
  oceania: { name: 'Oceania', weight: 1, cc: ['AU', 'FJ', 'KI', 'MH', 'FM', 'NR', 'NZ', 'PW', 'PG', 'WS', 'SB', 'TO', 'TV', 'VU'] },
};
export const ALL = Object.values(REGIONS).flatMap(r => r.cc);
export const regionOf = cc => Object.keys(REGIONS).find(k => REGIONS[k].cc.includes(cc)) || 'asia';

const SUB = { 'GB-SCT': ['gbsct', 'Scotland'], 'GB-ENG': ['gbeng', 'England'], 'GB-WLS': ['gbwls', 'Wales'] };
const NAMES = { CD: 'DR Congo', CG: 'Republic of the Congo', MM: 'Myanmar', PS: 'Palestine', CZ: 'Czech Republic', FM: 'Micronesia', VA: 'Vatican City', KP: 'North Korea', KR: 'South Korea', US: 'United States', GB: 'United Kingdom', CI: 'Ivory Coast', TL: 'East Timor', SZ: 'Eswatini', MK: 'North Macedonia', BA: 'Bosnia and Herzegovina', ST: 'São Tomé and Príncipe' };

export function flagOf(cc) {
  if (SUB[cc]) return String.fromCodePoint(0x1F3F4, ...[...SUB[cc][0]].map(c => 0xE0000 + c.charCodeAt(0)), 0xE007F);
  return String(cc).toUpperCase().replace(/./g, ch => String.fromCodePoint(127397 + ch.charCodeAt(0)));
}
let dn = null;
export function countryName(cc) {
  if (SUB[cc]) return SUB[cc][1];
  if (NAMES[cc]) return NAMES[cc];
  try { dn = dn || new Intl.DisplayNames(['en-GB'], { type: 'region' }); return dn.of(cc) || cc; } catch (e) { return cc; }
}

const shuffle = a => { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };

// A round of n countries. 'world' mixes regions by weight (Europe, the Americas and Africa first).
export function pickCountries(region, n) {
  if (region !== 'world') return shuffle(REGIONS[region].cc).slice(0, n);
  const pool = []; Object.values(REGIONS).forEach(r => r.cc.forEach(cc => pool.push({ cc, w: r.weight * Math.random() })));
  return pool.sort((a, b) => b.w - a.w).slice(0, n).map(x => x.cc);
}
// Wrong answers from the same region make it harder; GB and its nations never appear together
export function distractors(cc, k, sameRegion = true) {
  const uk = c => c === 'GB' || c.startsWith('GB-');
  const pool = (sameRegion ? REGIONS[regionOf(cc)].cc : ALL).filter(c => c !== cc && !(uk(c) && uk(cc)));
  return shuffle(pool).slice(0, k);
}
