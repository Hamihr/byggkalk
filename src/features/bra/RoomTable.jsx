import { memo, useState, useEffect, useMemo, useRef } from 'react';
import { pf } from '../../shared/utils/pf.js';
import { validateLength, validateHeight } from '../../shared/utils/validation.js';
import { InlineError, inputCls } from '../../shared/components/ui/InlineError.jsx';
import { WallEditorInline, normalizeWalls, resizeWalls } from '../../shared/components/WallEditorInline.jsx';
import { roomBraNet, roomGrossArea } from './utils/braCalc.js';
import { classifyRomType } from '../../constants/norms.js';
import { ETASJER, ENHETER, VARIG_OPPHOLD, IKKE_VARIG } from '../../constants/roomTypes.js';

const P_ROM_BADGE = 'bg-blue-100 text-blue-700';
const S_ROM_BADGE = 'bg-gray-100 text-gray-600';

function HelpButton({ content }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    const handler = e => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    if (open) document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [open]);

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen(o => !o)}
        className="w-5 h-5 rounded-full bg-blue-100 text-blue-600 text-xs font-bold flex items-center justify-center hover:bg-blue-200 transition-colors flex-shrink-0"
        title="Hjelp"
      >?</button>
      {open && (
        <div className="absolute left-0 top-7 z-20 w-72 bg-white border border-blue-200 rounded-xl shadow-lg p-3 text-xs text-gray-700 space-y-2">
          {content}
        </div>
      )}
    </div>
  );
}

// ─── Enkelt rom-rad ──────────────────────────────────────────────────────────
const RomKlasseBadge = ({ klasse }) => (
  <span className={`text-[10px] px-1.5 py-0.5 rounded border font-medium ${klasse === 'P-ROM' ? P_ROM_BADGE + ' border-blue-200' : S_ROM_BADGE + ' border-gray-200'}`}>
    {klasse}
  </span>
);

const RoomRow = memo(function RoomRow({ row, types, onCommit, onDelete, canDelete, showHeight, showFloor, allowRomKlasseEdit = false, fixedRomKlasse }) {
  const [tp,  setTp]  = useState(row.type);
  const [lt,  setLt]  = useState(row.l);
  const [bt,  setBt]  = useState(row.b);
  const [ht,  setHt]  = useState(row.h || '');
  const [et,  setEt]  = useState(row.etasje || ETASJER[0]);
  const [romKlasse, setRomKlasse] = useState(row.romKlasse || classifyRomType(row.type));
  const [wallCount, setWallCount] = useState(Math.max(1, Math.min(8, Number(row.wallCount) || 4)));
  const [walls,     setWalls]     = useState(normalizeWalls(row));

  const [errL, setErrL] = useState(null);
  const [errB, setErrB] = useState(null);
  const [errH, setErrH] = useState(null);

  useEffect(() => {
    setTp(row.type); setLt(row.l); setBt(row.b); setHt(row.h || '');
    setEt(row.etasje || ETASJER[0]);
    setRomKlasse(row.romKlasse || classifyRomType(row.type));
    setWallCount(Math.max(1, Math.min(8, Number(row.wallCount) || 4)));
    setWalls(normalizeWalls(row));
  }, [row.id]);

  const emit = (extra = {}) => onCommit(
    row.id, tp, lt, bt, '', ht, et, row.unit || 'Felles',
    { wallCount, walls, romKlasse, ...extra }
  );

  const handleTypeChange = (newType) => {
    const newKlasse = classifyRomType(newType);
    setTp(newType); setRomKlasse(newKlasse);
    onCommit(row.id, newType, lt, bt, '', ht, et, row.unit || 'Felles',
      { wallCount, walls, romKlasse: newKlasse });
  };

  const hVal   = pf(ht);
  const hLow   = showHeight && hVal > 0 && hVal < 1.9;
  const hWarn24 = showHeight && VARIG_OPPHOLD.includes(tp) && hVal > 0 && hVal < 2.4;
  const hWarn22 = showHeight && IKKE_VARIG.includes(tp)   && hVal > 0 && hVal < 2.2;
  const bra    = roomBraNet({ ...row, type: tp, l: lt, b: bt, h: ht, etasje: et, wallCount, walls });

  const rowBg = hLow ? 'bg-red-50' : (hWarn24 || hWarn22) ? 'bg-amber-50' : 'bg-white';

  return (
    <div className={`border-b border-gray-100 ${rowBg} transition-colors`}>
      {/* Desktop grid */}
      <div className="hidden sm:grid gap-2 px-4 py-2.5 items-start"
        style={{ gridTemplateColumns: showFloor
          ? (showHeight ? '150px 100px 1fr 1fr 70px 70px auto' : '150px 100px 1fr 1fr auto auto')
          : (showHeight ? '160px 1fr 1fr 70px 70px auto' : '160px 1fr 1fr auto auto') }}>

        {/* Romtype + P/S-ROM */}
        <div className="flex flex-col gap-1">
          <select value={tp} onChange={e => handleTypeChange(e.target.value)}
            className="input-field text-xs py-1.5">
            {types.map(t => <option key={t}>{t}</option>)}
          </select>
          {allowRomKlasseEdit ? (
            <select value={romKlasse} onChange={e => { setRomKlasse(e.target.value); emit({ romKlasse: e.target.value }); }}
              className={`text-[10px] px-1.5 py-0.5 rounded border font-medium ${romKlasse === 'P-ROM' ? P_ROM_BADGE + ' border-blue-200' : S_ROM_BADGE + ' border-gray-200'}`}>
              <option value="P-ROM">P-ROM</option>
              <option value="S-ROM">S-ROM</option>
            </select>
          ) : (
            <RomKlasseBadge klasse={fixedRomKlasse || 'S-ROM'} />
          )}
        </div>

        {showFloor && (
          <select value={et} onChange={e => { setEt(e.target.value); onCommit(row.id, tp, lt, bt, '', ht, e.target.value, row.unit || 'Felles', { wallCount, walls, romKlasse }); }}
            className="input-field text-xs py-1.5">
            {ETASJER.map(e => <option key={e}>{e}</option>)}
          </select>
        )}

        <div>
          <input type="text" inputMode="decimal" value={lt}
            onChange={e => { setLt(e.target.value); setErrL(validateLength(e.target.value, 'Lengde')); }}
            onBlur={emit} placeholder="0.00"
            className={inputCls(errL, 'text-xs py-1.5')} />
          <InlineError error={errL} />
        </div>

        <div>
          <input type="text" inputMode="decimal" value={bt}
            onChange={e => { setBt(e.target.value); setErrB(validateLength(e.target.value, 'Bredde')); }}
            onBlur={emit} placeholder="0.00"
            className={inputCls(errB, 'text-xs py-1.5')} />
          <InlineError error={errB} />
        </div>

        {showHeight && (
          <div>
            <input type="text" inputMode="decimal" value={ht}
              onChange={e => { setHt(e.target.value); setErrH(validateHeight(e.target.value)); }}
              onBlur={emit} placeholder="2.40"
              className={inputCls(errH || (hLow || hWarn24 || hWarn22) ? 'border-amber-400' : null, 'text-xs py-1.5')} />
            <InlineError error={errH} />
          </div>
        )}

        <div className="text-right text-sm font-bold text-blue-700 pt-1">
          {bra > 0 ? bra.toFixed(2) : ''}
        </div>

        <button onClick={() => onDelete(row.id)} disabled={!canDelete}
          className="text-gray-300 hover:text-red-500 disabled:opacity-30 transition-colors text-xl leading-none pt-0.5">×</button>
      </div>

      {/* Mobile layout */}
      <div className="sm:hidden px-4 py-3">
        <div className="flex justify-between items-start mb-2">
          <div className="flex flex-col gap-1 flex-1 mr-2">
            <select value={tp} onChange={e => handleTypeChange(e.target.value)} className="input-field text-xs py-1.5">
              {types.map(t => <option key={t}>{t}</option>)}
            </select>
            {allowRomKlasseEdit ? (
              <select value={romKlasse} onChange={e => { setRomKlasse(e.target.value); emit({ romKlasse: e.target.value }); }}
                className={`text-[10px] px-1.5 py-0.5 rounded border font-medium w-fit ${romKlasse === 'P-ROM' ? P_ROM_BADGE + ' border-blue-200' : S_ROM_BADGE + ' border-gray-200'}`}>
                <option value="P-ROM">P-ROM</option>
                <option value="S-ROM">S-ROM</option>
              </select>
            ) : (
              <RomKlasseBadge klasse={fixedRomKlasse || 'S-ROM'} />
            )}
          </div>
          <button onClick={() => onDelete(row.id)} disabled={!canDelete}
            className="text-gray-300 hover:text-red-500 disabled:opacity-30 text-xl">×</button>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <div><label className="text-[10px] text-gray-400 font-semibold uppercase">L (m)</label>
            <input type="text" inputMode="decimal" value={lt}
              onChange={e => { setLt(e.target.value); setErrL(validateLength(e.target.value, 'Lengde')); }}
              onBlur={emit} placeholder="0.00" className={inputCls(errL)} />
            <InlineError error={errL} />
          </div>
          <div><label className="text-[10px] text-gray-400 font-semibold uppercase">B (m)</label>
            <input type="text" inputMode="decimal" value={bt}
              onChange={e => { setBt(e.target.value); setErrB(validateLength(e.target.value, 'Bredde')); }}
              onBlur={emit} placeholder="0.00" className={inputCls(errB)} />
            <InlineError error={errB} />
          </div>
        </div>
        <div className="text-right text-sm font-bold text-blue-700 mt-2">
          BRA: {bra > 0 ? `${bra.toFixed(2)} m²` : ''}
        </div>
      </div>

      <WallEditorInline row={{ ...row, wallCount, walls }} onChange={updates => {
        const nc = updates.wallCount ?? wallCount;
        const nw = updates.walls ?? walls;
        setWallCount(nc); setWalls(nw);
        onCommit(row.id, tp, lt, bt, '', ht, et, row.unit || 'Felles', { wallCount: nc, walls: nw, romKlasse });
      }} />

      {showHeight && hLow && <div className="px-4 pb-2 text-xs text-red-600 font-medium">⚠ Arealet er ikke måleverdig — takhøyde under 1,9 m</div>}
      {showHeight && !hLow && hWarn24 && <div className="px-4 pb-2 text-xs text-amber-600 font-medium">⚠ Minstekrav for varig opphold er 2,4 m (TEK17)</div>}
      {showHeight && !hLow && hWarn22 && <div className="px-4 pb-2 text-xs text-amber-600 font-medium">⚠ Minstekrav for {tp.toLowerCase()} er 2,2 m (TEK17)</div>}
      {pf(bt) > 0 && pf(bt) < 0.6 && <div className="px-4 pb-2 text-xs text-red-600 font-medium">⚠ Bredden er under 0,6 m — arealet er ikke måleverdig</div>}
      {et === 'Loft' && romKlasse === 'P-ROM' && (
        <div className="px-4 pb-2 text-xs text-amber-700 font-medium bg-amber-50 border-t border-amber-100">
          ⚠ Husk: Loft er P-ROM kun hvis takhøyden er ≥ 1,9 m over min. 0,6 m bredde (NS 3940 § 5-1)
        </div>
      )}
    </div>
  );
});

// ─── Tabell-komponent ────────────────────────────────────────────────────────
export const RoomTable = memo(function RoomTable({
  rows, onCommit, onDelete, onAdd, types, label, showHeight = false, showFloor = false,
  allowRomKlasseEdit = false, fixedRomKlasse, helpContent,
}) {
  const total = useMemo(() => rows.reduce((s, r) => s + roomBraNet(r), 0), [rows]);

  const colLabels = showFloor
    ? (showHeight
        ? ['Romtype / Klasse', 'Etasje', 'L (m)', 'B (m)', 'H (m)', 'BRA (m²)', '']
        : ['Romtype / Klasse', 'Etasje', 'L (m)', 'B (m)', 'BRA (m²)', ''])
    : (showHeight
        ? ['Romtype / Klasse', 'L (m)', 'B (m)', 'H (m)', 'BRA (m²)', '']
        : ['Romtype / Klasse', 'L (m)', 'B (m)', 'BRA (m²)', '']);

  return (
    <div className="card overflow-hidden mb-5">
      {/* Tabellhode */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100 bg-gray-50">
        <div className="flex items-center gap-2">
          <h3 className="text-sm font-semibold text-gray-700">{label}</h3>
          {helpContent && <HelpButton content={helpContent} />}
        </div>
        <span className="text-sm font-bold text-blue-700">
          {total > 0 ? `${total.toFixed(2)} m²` : ''}
        </span>
      </div>

      {/* Kolonneoverskrifter (desktop) */}
      <div className="hidden sm:grid gap-2 px-4 py-1.5 bg-gray-50 border-b border-gray-100 text-[10px] font-semibold text-gray-400 uppercase tracking-wide"
        style={{ gridTemplateColumns: showFloor
          ? (showHeight ? '150px 100px 1fr 1fr 70px 70px auto' : '150px 100px 1fr 1fr auto auto')
          : (showHeight ? '160px 1fr 1fr 70px 70px auto' : '160px 1fr 1fr auto auto') }}>
        {colLabels.map((l, i) => <span key={i} className={i >= colLabels.length - 2 ? 'text-right' : ''}>{l}</span>)}
      </div>

      {/* Rader */}
      {rows.length === 0 ? (
        <div className="px-4 py-8 text-center text-sm text-gray-400 italic">
          Ingen rom lagt til ennå. Klikk «+ Legg til» nedenfor.
        </div>
      ) : (
        rows.map(row => (
          <RoomRow
            key={row.id} row={row} types={types}
            onCommit={onCommit} onDelete={onDelete}
            canDelete={rows.length > 1}
            showHeight={showHeight} showFloor={showFloor}
            allowRomKlasseEdit={allowRomKlasseEdit}
            fixedRomKlasse={fixedRomKlasse}
          />
        ))
      )}

      {/* Bunntekst */}
      <div className="flex items-center justify-between px-4 py-2.5 border-t border-gray-100 bg-gray-50">
        <button onClick={onAdd} className="btn-secondary text-xs py-1.5 px-3">
          + Legg til rom
        </button>
        {total > 0 && (
          <span className="text-xs text-gray-500">
            Sum: <span className="font-bold text-gray-900">{total.toFixed(2)} m²</span>
          </span>
        )}
      </div>
    </div>
  );
});
