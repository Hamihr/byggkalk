// Saniterer romtype: fjerner ugyldige verdier som CSS-klassenavn (f.eks. 'blur', 'hidden')
// som kan ha blitt lagret i eldre versjoner av appen.
const CSS_KLASSER = new Set(['blur', 'hidden', 'visible', 'flex', 'grid', 'block', 'inline', 'none']);

export function sanitertType(type) {
  if (!type || typeof type !== 'string') return 'Ukjent romtype';
  const t = type.trim();
  if (t.length === 0 || CSS_KLASSER.has(t.toLowerCase())) return 'Generelt rom';
  return t;
}
