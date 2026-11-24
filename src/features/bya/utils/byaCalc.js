import { pf } from '../../../shared/utils/pf.js';
import { roomByaFootprint } from '../../bra/utils/braCalc.js';
import { ETASJER } from '../../../constants/roomTypes.js';

/**
 * Beregner BYA for et BYA-tiltak.
 *
 * KORREKT PER NS 3940 §5-2:
 * Alle overbygde åpne arealer (carport, veranda, overbygd terrasse) teller
 * 100 % fullt inn i BYA — uavhengig av type eller innbygging.
 *
 * Den tidligere 50%-regelen i koden var FEIL og er fjernet.
 *
 * @param {string|number} l - Lengde i meter
 * @param {string|number} b - Bredde i meter
 * @returns {{ bya: number, netto: number, f: number }}
 */
export function byaBYA(l, b) {
  const netto = pf(l) * pf(b);
  return { bya: netto, netto, f: 1 };
}

/**
 * Beregner total BYA fra BYA-tiltak-listen.
 * Alle typer teller 100 %.
 */
export function calcExtraBYA(byaRows) {
  return (byaRows || []).reduce((sum, r) => {
    const { bya } = byaBYA(r.l, r.b);
    return sum + bya;
  }, 0);
}

/**
 * Beregner BYA fra rom-data (kun 1. etasje — BRA-i, BRA-b, BRA-e).
 *
 * FIX: Avvik 3 / P1-4 — Kjeller/loft (kl) er fjernet fra automatisk BYA-beregning.
 * Per NS 3940 §7.2 og Grad av utnytting §5-1 teller kjeller i BYA kun dersom
 * kjellergulv er ≤ 0,5 m under gjennomsnittlig planert terreng.
 * Dette kan ikke avgjøres automatisk — bruker registrerer manuelt i BYA-tiltak-seksjonen.
 */
export function calcByaFromAllRows(rI, rB, rE) {
  const firstFloor = [...(rI||[]), ...(rB||[]), ...(rE||[])]
    .filter(r => pf(r.l) > 0 && pf(r.b) > 0 && (r.etasje || ETASJER[0]) === ETASJER[0]);
  return firstFloor.reduce((sum, r) => sum + roomByaFootprint(r), 0);
}
