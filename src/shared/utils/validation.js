import { pf } from './pf.js';

const MAX_REALISTIC_M = 100; // Maks realistisk mål i meter

/**
 * Validerer et lengde/bredde-felt (meter).
 * @param {string|number} value
 * @param {string} [label='Verdien']
 * @returns {string|null} Feilmelding eller null
 */
export function validateLength(value, label = 'Verdien') {
  const raw = String(value ?? '').trim();
  if (raw === '' || raw === '0') return null; // Tom/null er OK (ikke utfylt)
  const n = pf(raw);
  if (isNaN(n) || (raw !== '' && !/^-?[\d.,]+$/.test(raw))) {
    return `${label} er ugyldig — bruk tall med punktum eller komma`;
  }
  if (n < 0) return `${label} kan ikke være negativ`;
  if (n > MAX_REALISTIC_M) return `${label} overstiger 100 m — sjekk verdien`;
  return null;
}

/**
 * Validerer en takhøyde (meter).
 * @param {string|number} value
 * @returns {string|null}
 */
export function validateHeight(value) {
  const raw = String(value ?? '').trim();
  if (raw === '') return null;
  const n = pf(raw);
  if (n < 0) return 'Takhøyde kan ikke være negativ';
  if (n > 20) return 'Takhøyde overstiger 20 m — sjekk verdien';
  return null;
}

/**
 * Validerer et areal/tomtestørrelsesfelt (m²).
 * @param {string|number} value
 * @param {string} [label]
 * @returns {string|null}
 */
export function validateArea(value, label = 'Arealet') {
  const raw = String(value ?? '').trim();
  if (raw === '') return null;
  const n = pf(raw);
  if (n < 0) return `${label} kan ikke være negativt`;
  if (n > 100000) return `${label} overstiger 100 000 m² — sjekk verdien`;
  return null;
}

/**
 * Validerer et positivt heltall (antall plasser).
 */
export function validateCount(value, label = 'Antall') {
  const raw = String(value ?? '').trim();
  if (raw === '') return null;
  const n = parseInt(raw, 10);
  if (isNaN(n) || n < 0) return `${label} må være et positivt heltall`;
  if (n > 9999) return `${label} overstiger 9999 — sjekk verdien`;
  return null;
}
