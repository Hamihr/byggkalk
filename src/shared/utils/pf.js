/**
 * Parser et tall fra streng eller nummer.
 * Støtter komma som desimaltegn (norsk format).
 * Returnerer 0 ved ugyldig input.
 */
export const pf = (v) => {
  if (typeof v === 'number') return isFinite(v) ? v : 0;
  if (!v || typeof v !== 'string') return 0;
  return parseFloat(v.replace(',', '.')) || 0;
};
