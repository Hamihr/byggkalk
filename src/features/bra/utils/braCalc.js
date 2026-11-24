import { pf } from '../../../shared/utils/pf.js';
import { ROOM_MAX_WALLS, WALL_NAMES } from '../../../constants/roomTypes.js';
import { H_MALEVERDIG, BREDDE_MIN } from '../../../constants/norms.js';

// ─── Vegghåndtering ───────────────────────────────────────────────────────────

export function getWallName(idx) {
  return WALL_NAMES[idx] || `Vegg ${idx + 1}`;
}

export function buildDefaultWalls(count = 4) {
  return Array.from({ length: Math.max(1, Math.min(ROOM_MAX_WALLS, Number(count) || 4)) }, (_, idx) => ({
    id: `w${idx + 1}`,
    label: getWallName(idx),
    type: idx < 4 ? 'Yttervegg' : 'Innervegg',
    thickness: '',
  }));
}

export function normalizeWalls(row) {
  const wallCount = Math.max(1, Math.min(ROOM_MAX_WALLS, Number(row?.wallCount) || 4));
  const source = Array.isArray(row?.walls) ? row.walls : [];
  return Array.from({ length: wallCount }, (_, idx) => {
    const prev = source[idx] || {};
    return {
      id:        prev.id        || `w${idx + 1}`,
      label:     prev.label     || getWallName(idx),
      type:      prev.type === 'Yttervegg' ? 'Yttervegg' : 'Innervegg',
      thickness: prev.thickness ?? '',
    };
  });
}

export function resolveWallThickness(row, wall) {
  const direct = pf(wall?.thickness);
  return direct > 0 ? direct : 0;
}

export function ensureRoomWalls(row) {
  if (!row) return row;
  const wallCount = Math.max(1, Math.min(ROOM_MAX_WALLS, Number(row.wallCount) || 4));
  const walls = normalizeWalls(row).map(w => ({ ...w, thickness: w.thickness ?? '' }));
  return { ...row, wallCount, walls };
}

// ─── Veggsum-beregning ────────────────────────────────────────────────────────

export function getWallSideData(row) {
  const walls = normalizeWalls(row);
  const get = (idx) => {
    const wall = walls[idx] || {};
    const thickness = resolveWallThickness(row, wall);
    return { ...wall, thickness };
  };
  return { north: get(0), east: get(1), south: get(2), west: get(3), walls };
}

export function getWallSums(row) {
  const s = getWallSideData(row);
  const outerN = s.north.type === 'Yttervegg' ? s.north.thickness : 0;
  const outerE = s.east.type  === 'Yttervegg' ? s.east.thickness  : 0;
  const outerS = s.south.type === 'Yttervegg' ? s.south.thickness : 0;
  const outerW = s.west.type  === 'Yttervegg' ? s.west.thickness  : 0;
  return {
    outer: { north: outerN, east: outerE, south: outerS, west: outerW, total: outerN+outerE+outerS+outerW },
    all:   { north: s.north.thickness, east: s.east.thickness, south: s.south.thickness, west: s.west.thickness,
              total: s.north.thickness+s.east.thickness+s.south.thickness+s.west.thickness },
    raw: s,
  };
}

// ─── Arealmåling per NS 3940 ─────────────────────────────────────────────────

/**
 * Sjekker om rommet er måleverdig (NS 3940):
 * - Fri høyde ≥ 1,90 m (eller ikke oppgitt)
 * - Minste mål ≥ 0,60 m
 */
export function isRoomMeasurable(row) {
  if (!row) return false;
  const h = pf(row.h);
  const l = pf(row.l);
  const b = pf(row.b);
  return l > 0 && b > 0 && (h === 0 || h >= H_MALEVERDIG) && Math.min(l, b) >= BREDDE_MIN;
}

/**
 * Beregner måleverdig bredde under skråtak per NS 3940 §6.3.2.
 *
 * Matematisk modell (symmetrisk saltak):
 *   - Koordinat d: avstand fra mønet (senter), d=0 ved mønet, d=B/2 ved kneveggen
 *   - Høyde: h(d) = møneh − (møneh − kneh) × (d / (B/2))
 *   - Finner d₁₉₀ der h = 1,90 m
 *   - Måleverdig per side: d₁₉₀ + 0,60 m (NS 3940-tillegget), maks B/2
 *   - Total måleverdig bredde = 2 × måleverdig per side
 *
 * @param {number|string} b       - Total bredde (yttermål)
 * @param {number|string} moneh   - Mønehøyde (ridge)
 * @param {number|string} kneh    - Knehøyde (knevegg)
 * @returns {number} Måleverdig bredde i meter
 */
export function calcSkraatakMålbarBredde(b, moneh, kneh) {
  const B  = pf(b);
  const Mh = pf(moneh);
  const Kh = pf(kneh);

  if (B <= 0 || Mh <= 0) return 0;
  if (Mh < H_MALEVERDIG) return 0;       // Mønet er lavere enn 1,90 m — ikke måleverdig
  if (Kh >= H_MALEVERDIG) return B;       // Kneveggen er ≥ 1,90 m — hele bredden er måleverdig
  if (Mh <= Kh) return 0;                 // Ugyldig geometri

  const halfB = B / 2;

  // Avstand fra mønet til 1,90 m-linjen
  // h(d) = Mh − (Mh − Kh) × (d / halfB) = 1,90
  // d₁₉₀ = (Mh − 1,90) / (Mh − Kh) × halfB
  const d190 = ((Mh - H_MALEVERDIG) / (Mh - Kh)) * halfB;

  // Måleverdig per side: d₁₉₀ + 0,60 m (NS 3940 §6.3.2), aldri mer enn halfB
  const målbarPerSide = Math.min(halfB, d190 + BREDDE_MIN);

  const total = 2 * målbarPerSide;
  return total < BREDDE_MIN ? 0 : total;
}

/**
 * Beregner måleverdig bredde via knehøyde og takvinkel (NS 3940 §6.3.2).
 * x = (1,90 − hKnev) / tan(α)  →  bMV = B − sides × x
 */
export function slopeCalcAngle(bTot, hKnev, alphaDeg, roofSide = 'begge') {
  const B  = pf(bTot);
  const hk = pf(hKnev);
  const al = pf(alphaDeg);
  if (B <= 0) return { bMV: 0, xPerSide: 0, effectiveX: 0 };
  if (al <= 0 || hk >= H_MALEVERDIG) return { bMV: B, xPerSide: 0, effectiveX: 0 };
  const tanA = Math.tan((al * Math.PI) / 180);
  if (tanA <= 0) return { bMV: B, xPerSide: 0, effectiveX: 0 };

  // x = horisontal avstand fra vegg til 1,90 m-linjen
  const x = (H_MALEVERDIG - hk) / tanA;
  const sides = roofSide === 'en' ? 1 : 2;

  // NS 3940 §6.3.2: inntil 0,60 m utenfor 1,90 m-linjen medregnes.
  // effectiveX = virkelig ikke-måleverdig sone per side (etter 0,60 m-tillegget)
  const effectiveX = Math.max(0, x - BREDDE_MIN);

  const raw = Math.max(0, B - sides * effectiveX);
  return { bMV: raw >= BREDDE_MIN ? raw : 0, xPerSide: x, effectiveX };
}

/**
 * BRA-i (netto): Areal målt fra innside yttervegg.
 * Trekker fra ytterveggtykkelsene i alle fire retninger.
 *
 * For Loft-rom med mønehøyde og knehøyde: bruker skråtak-formel per NS 3940 §6.3.2.
 */
export function roomBraNet(row) {
  // ⌂ Skråtak-toggle (alle romtyper — hKnev+α eller direkte bMV)
  if (row?.slopedRoof) {
    const l = pf(row?.l);
    const bMV = row.slopeMode === 'direct'
      ? pf(row?.bMV)
      : slopeCalcAngle(row.b, row.hKnev, row.alpha, row.roofSide).bMV;
    if (l <= 0 || bMV <= 0 || l < BREDDE_MIN || bMV < BREDDE_MIN) return 0;
    const sums = getWallSums(row).outer;
    return Math.max(0, l - sums.west - sums.east) * Math.max(0, bMV - sums.north - sums.south);
  }

  // FIX: Avvik 4 — Skråtak-logikk for Loft-rom med mønehøyde/knehøyde
  if (row?.type === 'Loft' && pf(row?.moneh) > 0) {
    const l = pf(row?.l);
    const b = pf(row?.b);
    if (l <= 0 || b <= 0 || l < BREDDE_MIN) return 0;

    const målbarBredde = calcSkraatakMålbarBredde(b, row.moneh, row.kneh);
    if (målbarBredde <= 0) return 0;

    const sums = getWallSums(row).outer;
    const innerL = Math.max(0, l - sums.west - sums.east);
    const innerB = Math.max(0, målbarBredde - sums.north - sums.south);
    return innerL * innerB;
  }

  // Standard sti for alle andre rom
  if (!isRoomMeasurable(row)) return 0;
  const l = pf(row?.l);
  const b = pf(row?.b);
  const sums = getWallSums(row).outer;
  const innerL = Math.max(0, l - sums.west - sums.east);
  const innerB = Math.max(0, b - sums.north - sums.south);
  return innerL * innerB;
}

/**
 * BTA (brutto): Romets ytre areal inkludert alle vegger.
 * Måles fra utsiden av yttervegg.
 */
export function roomGrossArea(row) {
  const l = pf(row?.l);
  const b = pf(row?.b);
  if (l <= 0 || b <= 0) return 0;
  const sums = getWallSums(row).all;
  return Math.max(0, (l + sums.west + sums.east) * (b + sums.north + sums.south));
}

export function roomBruttoNS(row) {
  return isRoomMeasurable(row) ? roomGrossArea(row) : 0;
}

/**
 * BYA-fotavtrykk fra rom-data.
 */
export function roomByaFootprint(row) {
  const l = pf(row?.l);
  const b = pf(row?.b);
  if (l <= 0 || b <= 0) return 0;
  const sums = getWallSums(row).all;
  return Math.max(0, (l + sums.west + sums.east) * (b + sums.north + sums.south));
}

/**
 * Total BRA for en liste med rom.
 */
export function calcBraForRows(rows) {
  return (rows || []).reduce((sum, row) => sum + roomBraNet(row), 0);
}

/**
 * FIX: P1-5 — resizeWalls eksporteres herfra som 'Single Source of Truth'.
 * WallEditorInline importerer denne i stedet for å duplisere logikken.
 */
export function resizeWalls(row, nextCount) {
  const count = Math.max(1, Math.min(ROOM_MAX_WALLS, Number(nextCount) || 4));
  const current = normalizeWalls(row);
  return Array.from({ length: count }, (_, idx) => ({
    ...(current[idx] || { id: `w${idx + 1}`, type: idx < 4 ? 'Yttervegg' : 'Innervegg', thickness: '' }),
    id:    current[idx]?.id    || `w${idx + 1}`,
    label: current[idx]?.label || getWallName(idx),
  }));
}

/**
 * Total BYA fra 1. etasje rom.
 */
export function calcByaFromRooms(rows) {
  const firstFloor = (rows || []).filter(r => pf(r.l) > 0 && pf(r.b) > 0);
  return firstFloor.reduce((sum, r) => sum + roomByaFootprint(r), 0);
}

// ─── Tekstsammendrag ─────────────────────────────────────────────────────────

export function wallSummary(row) {
  const walls = normalizeWalls(row);
  return walls.map((wall, idx) => {
    const t = resolveWallThickness(row, wall);
    return `${wall.label || getWallName(idx)}: ${wall.type}${t > 0 ? ` (${t.toFixed(2)} m)` : ' (mangler tykkelse)'}`;
  }).join(' · ');
}

export function outerWallSummary(row) {
  const walls = normalizeWalls(row).filter(w => w.type === 'Yttervegg');
  if (!walls.length) return 'Ingen yttervegger markert';
  return walls.map(w => {
    const t = resolveWallThickness(row, w);
    return `${w.label}: ${t > 0 ? `${t.toFixed(2)} m` : 'mangler tykkelse'}`;
  }).join(' · ');
}
