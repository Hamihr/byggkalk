// NS 3940 / TEK17 normtall for parkering og arealklassifisering

// §5-7: Parkeringsareal (m² per plass)
export const PARK_SURFACE_M2 = 18;   // Utendørs overflateparkering
export const PARK_GARAGE_M2  = 25;   // Garasje/parkeringshus
export const PARK_HC_M2      = 27;   // HC-plass
export const PARK_SYKKEL_M2  = 2;    // Sykkelplass

// P-ROM / S-ROM klassifisering (NS 3940:2012/2023)
export const P_ROM_TYPES = ['Stue','Kjøkken','Soverom','Kontor','Hobbyrom'];
export const S_ROM_TYPES = ['Bad','Gang','Vaskerom','WC','Trapp','Annet',
  'Bod','Sportsbod','Lagerrom','Kjeller','Loft'];

/**
 * Klassifiserer romtype som P-ROM eller S-ROM.
 * @param {string} typeName
 * @returns {'P-ROM'|'S-ROM'}
 */
export function classifyRomType(typeName) {
  return P_ROM_TYPES.includes(typeName) ? 'P-ROM' : 'S-ROM';
}

// TEK17 § 12-7: Minste takhøyder
export const H_VARIG_MIN    = 2.4;  // Rom for varig opphold
export const H_IKKE_VARIG_MIN = 2.2; // Rom for ikke-varig opphold
export const H_MALEVERDIG   = 1.9;  // Minste måleverdig høyde (NS 3940)
export const BREDDE_MIN     = 0.6;  // Minste måleverdig bredde (NS 3940)

// Naboavstand (pbl §29-4)
export const NABO_MIN_M = 4.0; // Absolutt minimum avstand til nabogrense

/**
 * Beregner lovpålagt minsteavstand til nabogrense.
 * @param {number} gesims - Gesimshøyde i meter
 * @returns {number} Minsteavstand i meter
 */
export function minNaboavstand(gesims) {
  return Math.max(NABO_MIN_M, gesims / 2);
}

// Tom parkering-state
export function emptyParkering() {
  return { stdUte: '', stdGarasje: '', hc: '', sykkel: '' };
}

/**
 * Beregner total parkerings-BYA.
 * @param {{stdUte:string, stdGarasje:string, hc:string, sykkel:string}} p
 * @returns {number}
 */
export function calcParkBYA(p) {
  const n = v => Math.max(0, Math.round(parseFloat(String(v).replace(',','.')) || 0));
  return n(p.stdUte)    * PARK_SURFACE_M2
       + n(p.stdGarasje) * PARK_GARAGE_M2
       + n(p.hc)         * PARK_HC_M2
       + n(p.sykkel)     * PARK_SYKKEL_M2;
}
