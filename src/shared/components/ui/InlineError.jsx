/**
 * InlineError — viser feilmelding under et inputfelt.
 * Brukes med validateLength / validateHeight fra validation.js.
 */
export function InlineError({ error }) {
  if (!error) return null;
  return (
    <p className="text-red-600 text-xs mt-1 flex items-center gap-1">
      <span>⚠</span>
      <span>{error}</span>
    </p>
  );
}

/**
 * Returnerer className for et inputfelt basert på om det har feil.
 */
export function inputCls(error, extra = '') {
  const base = 'input-field';
  const err  = error ? 'input-error' : '';
  return [base, err, extra].filter(Boolean).join(' ');
}
