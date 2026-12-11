// Small astronomy helpers for the personalised star map.
// Star positions are J2000; precession is ignored, which is well under a
// degree for any date in the last couple of centuries and invisible on a poster.

const DEG = Math.PI / 180

export function julianDate(utcMs: number): number {
  return utcMs / 86400000 + 2440587.5
}

/** Local sidereal time in degrees for a UTC instant and east longitude. */
export function localSiderealTime(utcMs: number, lonDeg: number): number {
  const jd = julianDate(utcMs)
  const t = (jd - 2451545.0) / 36525
  let gmst =
    280.46061837 +
    360.98564736629 * (jd - 2451545.0) +
    0.000387933 * t * t -
    (t * t * t) / 38710000
  gmst = ((gmst % 360) + 360) % 360
  return (((gmst + lonDeg) % 360) + 360) % 360
}

/** Altitude and azimuth (degrees; azimuth from north through east). */
export function altAz(raDeg: number, decDeg: number, latDeg: number, lstDeg: number) {
  const h = (lstDeg - raDeg) * DEG
  const dec = decDeg * DEG
  const lat = latDeg * DEG
  const sinAlt = Math.sin(dec) * Math.sin(lat) + Math.cos(dec) * Math.cos(lat) * Math.cos(h)
  const alt = Math.asin(Math.max(-1, Math.min(1, sinAlt)))
  const y = -Math.sin(h) * Math.cos(dec)
  const x = Math.sin(dec) * Math.cos(lat) - Math.cos(dec) * Math.sin(lat) * Math.cos(h)
  const az = Math.atan2(y, x)
  return { alt: alt / DEG, az: (((az / DEG) % 360) + 360) % 360 }
}

/**
 * Stereographic projection centred on the zenith, as if lying on your back
 * with north at the top: east is on the left. The horizon maps to radius 1.
 */
export function project(alt: number, az: number): { x: number; y: number; r: number } {
  const zenithDist = (90 - alt) * DEG
  const r = Math.tan(zenithDist / 2) // tan(45deg) = 1 at the horizon
  const a = az * DEG
  return { x: -r * Math.sin(a), y: -r * Math.cos(a), r }
}

/** Offset of a time zone from UTC, in ms, at a given UTC instant. */
function tzOffsetMs(utcMs: number, timeZone: string): number {
  const fmt = new Intl.DateTimeFormat('en-US', {
    timeZone,
    hourCycle: 'h23',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  })
  const parts: Record<string, number> = {}
  for (const p of fmt.formatToParts(new Date(utcMs))) {
    if (p.type !== 'literal') parts[p.type] = Number(p.value)
  }
  const asUtc = Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute, parts.second)
  return asUtc - Math.floor(utcMs / 1000) * 1000
}

export function isValidTimeZone(timeZone: string): boolean {
  try {
    new Intl.DateTimeFormat('en-US', { timeZone })
    return true
  } catch {
    return false
  }
}

/** Convert a wall-clock date ("YYYY-MM-DD") and time ("HH:MM") in a time zone to a UTC instant. */
export function zonedTimeToUtc(date: string, time: string, timeZone: string): number {
  const [y, m, d] = date.split('-').map(Number)
  const [hh, mm] = time.split(':').map(Number)
  const wall = Date.UTC(y, m - 1, d, hh, mm)
  let utc = wall - tzOffsetMs(wall, timeZone)
  // Second pass settles instants near a daylight-saving change.
  utc = wall - tzOffsetMs(utc, timeZone)
  return utc
}
