import { memo } from 'react';
import { WALL_NAMES, WALL_TYPES, ROOM_MAX_WALLS } from '../../constants/roomTypes.js';

function normalizeWalls(row) {
  const wallCount = Math.max(1, Math.min(ROOM_MAX_WALLS, Number(row?.wallCount) || 4));
  const source = Array.isArray(row?.walls) ? row.walls : [];
  return Array.from({ length: wallCount }, (_, idx) => {
    const prev = source[idx] || {};
    return {
      id:        prev.id        || `w${idx + 1}`,
      label:     prev.label     || WALL_NAMES[idx] || `Vegg ${idx + 1}`,
      type:      prev.type === 'Yttervegg' ? 'Yttervegg' : 'Innervegg',
      thickness: prev.thickness ?? '',
    };
  });
}

function resizeWalls(row, nextCount) {
  const count = Math.max(1, Math.min(ROOM_MAX_WALLS, Number(nextCount) || 4));
  const current = normalizeWalls(row);
  return Array.from({ length: count }, (_, idx) => ({
    ...(current[idx] || { id: `w${idx + 1}`, type: idx < 4 ? 'Yttervegg' : 'Innervegg', thickness: '' }),
    id:    (current[idx]?.id) || `w${idx + 1}`,
    label: WALL_NAMES[idx] || `Vegg ${idx + 1}`,
  }));
}

export const WallEditorInline = memo(function WallEditorInline({ row, onChange }) {
  const wallCount = Math.max(1, Math.min(ROOM_MAX_WALLS, Number(row?.wallCount) || 4));
  const walls = normalizeWalls(row);

  return (
    <div className="px-4 py-3 bg-gray-50 border-b border-gray-100">
      <div className="flex items-center justify-between mb-2">
        <span className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Veggkonfigurasjon</span>
        <div className="flex items-center gap-2">
          <span className="text-xs text-gray-400">Antall vegger</span>
          <select
            value={wallCount}
            onChange={e => onChange({ wallCount: Number(e.target.value), walls: resizeWalls(row, Number(e.target.value)) })}
            className="text-xs border border-gray-300 rounded px-1 py-0.5 bg-white"
          >
            {[1,2,3,4,5,6,7,8].map(n => <option key={n} value={n}>{n}</option>)}
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
        {walls.map((wall, idx) => (
          <div key={wall.id || idx} className="grid grid-cols-[1fr_110px_80px] gap-1.5 items-center bg-white border border-gray-200 rounded px-2 py-1.5">
            <span className="text-xs font-medium text-gray-700">{wall.label}</span>
            <select
              value={wall.type}
              onChange={e => {
                const next = walls.map((w, i) => i === idx ? { ...w, type: e.target.value } : w);
                onChange({ walls: next });
              }}
              className="text-xs border border-gray-200 rounded px-1 py-0.5 bg-gray-50"
            >
              {WALL_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
            </select>
            <input
              type="text"
              inputMode="decimal"
              value={wall.thickness ?? ''}
              onChange={e => {
                const next = walls.map((w, i) => i === idx ? { ...w, thickness: e.target.value } : w);
                onChange({ walls: next });
              }}
              placeholder="0.15"
              className="text-xs border border-gray-200 rounded px-1.5 py-0.5 bg-gray-50 w-full"
            />
          </div>
        ))}
      </div>
      <p className="text-[10px] text-gray-400 mt-2">
        Alle veggtykkelser angis manuelt per veggside (meter). Tom verdi regnes som 0 m.
      </p>
    </div>
  );
});

export { normalizeWalls, resizeWalls };
