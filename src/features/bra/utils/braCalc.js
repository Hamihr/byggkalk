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
 * BRA-i (netto): Areal målt fra innside yttervegg.
 * Trekker fra ytterveggtykkelsene i alle fire retninger.
 */
export function roomBraNet(row) {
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
