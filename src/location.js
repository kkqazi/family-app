/* Opt-in "last seen" location. Only runs while the app is open, only for people who switched it on.
 * Saved on the person's own access record, which only they and the family admins can read. */
const PREC = { city: 2, exact: 4 };   // decimal places kept: 2 ≈ 1 km, 4 ≈ 10 m

export function getPosition() {
  return new Promise((res, rej) => {
    if (!navigator.geolocation) return rej(Object.assign(new Error('This device has no location service'), { code: 'none' }));
    navigator.geolocation.getCurrentPosition(p => res(p.coords), e => rej(Object.assign(new Error(e.message), { code: e.code === 1 ? 'denied' : 'unavailable' })),
      { enableHighAccuracy: false, timeout: 15000, maximumAge: 5 * 60000 });
  });
}

// Place name from OpenStreetMap (free, no key)
async function placeName(lat, lon, prec) {
  try {
    const r = await fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lon}&zoom=${prec === 'exact' ? 16 : 10}&addressdetails=1&accept-language=en`);
    const a = (await r.json()).address || {};
    const town = a.city || a.town || a.village || a.municipality || a.county || a.state || '';
    const near = prec === 'exact' ? (a.road ? a.road + ', ' : '') + (a.suburb || a.quarter || a.neighbourhood || '') : '';
    return [near.replace(/, $/, ''), town, a.country].filter(Boolean).join(', ');
  } catch (e) { return ''; }
}

export async function currentLocation(prec = 'city') {
  const c = await getPosition(), d = PREC[prec] || 2;
  const lat = +c.latitude.toFixed(d), lon = +c.longitude.toFixed(d);
  return { lat, lon, prec, label: (await placeName(lat, lon, prec)) || `${lat}, ${lon}` };
}
export const mapLink = loc => `https://www.google.com/maps/search/?api=1&query=${loc.lat},${loc.lon}`;
