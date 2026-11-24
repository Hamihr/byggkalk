import { memo, useState, useEffect, useMemo, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { pf } from '../../shared/utils/pf.js';
import { validateLength, validateHeight } from '../../shared/utils/validation.js';
import { InlineError, inputCls } from '../../shared/components/ui/InlineError.jsx';
import { WallEditorInline, normalizeWalls, resizeWalls } from '../../shared/components/WallEditorInline.jsx';
import { roomBraNet, roomGrossArea, calcSkraatakMålbarBredde, slopeCalcAngle } from './utils/braCalc.js';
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

// ─── SVG Skråtak tverrsnitt ──────────────────────────────────────────────────
// Viser tre soner: rød=ikke-måleverdig, lys blå=0,60 m-tillegg (NS 3940), blå=h≥1,90 m
function SkraatakDiagram({ bTot, hKnev, alpha, roofSide, bMV, xPerSide, effectiveX }) {
  const W = 240, H = 110;
  const pad = { l: 8, r: 36, t: 10, b: 28 };
  const innerW = W - pad.l - pad.r;
  const innerH = H - pad.t - pad.b;
  const tanA = Math.tan((alpha * Math.PI) / 180);
  const isEn = roofSide === 'en';
  const ridgeH = isEn ? hKnev + bTot * tanA : hKnev + (bTot / 2) * tanA;
  const maxH = Math.max(ridgeH + 0.4, 2.5);
  const sx = innerW / bTot;
  const sy = innerH / maxH;
  const x0 = pad.l;
  const floorY = pad.t + innerH;
  const toX = d => x0 + d * sx;
  const toY = h => floorY - h * sy;
  const kneeY = toY(hKnev);
  const ridgeX = isEn ? x0 + innerW : toX(bTot / 2);
  const ridgeY = toY(ridgeH);
  const line190Y = toY(1.9);

  // Sone-grenser (i SVG-koordinater)
  const exSVG  = effectiveX * sx;  // ikke-måleverdig sone (etter 0,60 m-regel)
  const rawSVG = xPerSide * sx;    // 1,90 m-linjen fra vegg

  // Venstre side: vegg→effectiveX=rød, effectiveX→xPerSide=lys blå (0,60 m tillegg)
  const redLeftW  = Math.max(0, exSVG);
  const stripLeftW = Math.max(0, rawSVG - exSVG);
  // Høyre side (symmetrisk)
  const mvLeft  = toX(effectiveX);
  const mvRight = isEn ? x0 + innerW : toX(bTot - effectiveX);
  const stripRight = isEn ? null : toX(bTot - xPerSide);

  return (
    <svg width={W} height={H} style={{ display: 'block', borderRadius: '8px', background: '#f0f9ff', border: '1px solid #bfdbfe' }}>
      {/* Ikke-måleverdig sone (rød) */}
      {redLeftW > 0 && <rect x={x0} y={kneeY} width={redLeftW} height={Math.max(0, floorY - kneeY)} fill="#fca5a5" opacity="0.55" />}
      {!isEn && redLeftW > 0 && <rect x={x0 + innerW - redLeftW} y={kneeY} width={redLeftW} height={Math.max(0, floorY - kneeY)} fill="#fca5a5" opacity="0.55" />}

      {/* 0,60 m-tillegg (lys blå, inkludert per NS 3940 §6.3.2) */}
      {stripLeftW > 0 && <rect x={x0 + redLeftW} y={line190Y} width={stripLeftW} height={Math.max(0, floorY - line190Y)} fill="#93c5fd" opacity="0.5" />}
      {!isEn && stripRight && <rect x={stripRight} y={line190Y} width={stripLeftW} height={Math.max(0, floorY - line190Y)} fill="#93c5fd" opacity="0.5" />}

      {/* Måleverdig sone h≥1,90 m (blå) */}
      {bMV > 0 && mvRight > mvLeft && <rect x={mvLeft} y={toY(ridgeH)} width={mvRight - mvLeft} height={Math.max(0, floorY - toY(ridgeH))} fill="#bfdbfe" opacity="0.55" />}

      {/* Gulv */}
      <line x1={x0} y1={floorY} x2={x0 + innerW} y2={floorY} stroke="#64748b" strokeWidth="1.5" />
      {/* Vegger */}
      <line x1={x0} y1={floorY} x2={x0} y2={kneeY} stroke="#475569" strokeWidth="1.5" />
      <line x1={x0 + innerW} y1={floorY} x2={x0 + innerW} y2={isEn ? ridgeY : kneeY} stroke="#475569" strokeWidth="1.5" />
      {/* Tak */}
      {isEn
        ? <line x1={x0} y1={kneeY} x2={x0 + innerW} y2={ridgeY} stroke="#334155" strokeWidth="1.5" />
        : <polyline points={`${x0},${kneeY} ${ridgeX},${ridgeY} ${x0 + innerW},${kneeY}`} fill="none" stroke="#334155" strokeWidth="1.5" />}

      {/* 1,90 m stiplet linje */}
      <line x1={x0} y1={line190Y} x2={x0 + innerW} y2={line190Y} stroke="#ef4444" strokeWidth="1" strokeDasharray="4,2" />
      <text x={x0 + innerW + 2} y={line190Y + 3} fontSize="7" fill="#ef4444" fontFamily="sans-serif">1,90 m</text>

      {/* bMV bunnlinje og etikett */}
      {bMV > 0 && mvRight > mvLeft && <>
        <line x1={mvLeft} y1={floorY + 5} x2={mvRight} y2={floorY + 5} stroke="#1d4ed8" strokeWidth="1.5" />
        <line x1={mvLeft} y1={floorY + 3} x2={mvLeft} y2={floorY + 7} stroke="#1d4ed8" strokeWidth="1" />
        <line x1={mvRight} y1={floorY + 3} x2={mvRight} y2={floorY + 7} stroke="#1d4ed8" strokeWidth="1" />
        <text x={(mvLeft + mvRight) / 2} y={floorY + 17} fontSize="8" fill="#1d4ed8" textAnchor="middle" fontFamily="sans-serif" fontWeight="bold">bMV = {bMV.toFixed(2)} m</text>
      </>}

      {/* Forklaring */}
      <rect x={x0} y={H - 10} width={7} height={6} fill="#fca5a5" opacity="0.8" />
      <text x={x0 + 9} y={H - 5} fontSize="6.5" fill="#64748b" fontFamily="sans-serif">Ikke måleverdig</text>
      <rect x={x0 + 70} y={H - 10} width={7} height={6} fill="#93c5fd" opacity="0.8" />
      <text x={x0 + 79} y={H - 5} fontSize="6.5" fill="#64748b" fontFamily="sans-serif">0,60 m-tillegg</text>
      <rect x={x0 + 140} y={H - 10} width={7} height={6} fill="#bfdbfe" opacity="0.8" />
      <text x={x0 + 149} y={H - 5} fontSize="6.5" fill="#64748b" fontFamily="sans-serif">h ≥ 1,90 m</text>
    </svg>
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
  // Skråtak-felt (kun for Loft-rom, eksisterende)
  const [moneh, setMoneh] = useState(row.moneh || '');
  const [kneh,  setKneh]  = useState(row.kneh  || '');
  // ⌂ Skråtak-toggle (alle romtyper)
  const [slopedRoof, setSlopedRoof] = useState(row.slopedRoof || false);
  const [slopeMode,  setSlopeMode]  = useState(row.slopeMode  || 'auto');
  const [bMV,        setBMV]        = useState(row.bMV        || '');
  const [hKnev,      setHKnev]      = useState(row.hKnev      || '');
  const [alpha,      setAlpha]      = useState(row.alpha       || '');
  const [roofSide,   setRoofSide]   = useState(row.roofSide   || 'begge');

  const [errL, setErrL] = useState(null);
  const [errB, setErrB] = useState(null);
  const [errH, setErrH] = useState(null);

  useEffect(() => {
    setTp(row.type); setLt(row.l); setBt(row.b); setHt(row.h || '');
    setEt(row.etasje || ETASJER[0]);
    setRomKlasse(row.romKlasse || classifyRomType(row.type));
    setWallCount(Math.max(1, Math.min(8, Number(row.wallCount) || 4)));
    setWalls(normalizeWalls(row));
    setMoneh(row.moneh || '');
    setKneh(row.kneh  || '');
    setSlopedRoof(row.slopedRoof || false);
    setSlopeMode(row.slopeMode  || 'auto');
    setBMV(row.bMV        || '');
    setHKnev(row.hKnev      || '');
    setAlpha(row.alpha       || '');
    setRoofSide(row.roofSide   || 'begge');
  }, [row.id]);

  const emit = (extra = {}) => onCommit(
    row.id, tp, lt, bt, '', ht, et, row.unit || 'Felles',
    { wallCount, walls, romKlasse, moneh, kneh, slopedRoof, slopeMode, bMV, hKnev, alpha, roofSide, ...extra }
  );

  const handleTypeChange = (newType) => {
    const newKlasse = classifyRomType(newType);
    setTp(newType); setRomKlasse(newKlasse);
    onCommit(row.id, newType, lt, bt, '', ht, et, row.unit || 'Felles',
      { wallCount, walls, romKlasse: newKlasse, moneh, kneh, slopedRoof, slopeMode, bMV, hKnev, alpha, roofSide });
  };

  const erLoft = tp === 'Loft';

  // Skråtak-info for eksisterende Loft-panel (mønehøyde/knehøyde)
  const skraatakInfoLoft = useMemo(() => {
    if (!erLoft || !pf(moneh)) return null;
    const B  = pf(bt);
    const Mh = pf(moneh);
    const Kh = pf(kneh);
    if (B <= 0 || Mh <= 0) return null;
    const målbar = calcSkraatakMålbarBredde(B, Mh, Kh);
    const halfB  = B / 2;
    const d190   = Mh < 1.9 ? null : Kh >= 1.9 ? halfB : ((Mh - 1.9) / (Mh - Kh)) * halfB;
    return { målbar, d190, B, Mh, Kh };
  }, [erLoft, bt, moneh, kneh]);

  // Skråtak-info for ⌂-panel (hKnev + α, alle romtyper)
  const skraatakInfo = useMemo(() => {
    if (!slopedRoof) return null;
    if (slopeMode === 'direct') {
      const mv = pf(bMV);
      return mv > 0 ? { bMV: mv, xPerSide: 0, mode: 'direct' } : null;
    }
    const B = pf(bt);
    if (B <= 0 || (!pf(hKnev) && !pf(alpha))) return null;
    const { bMV: mv, xPerSide, effectiveX } = slopeCalcAngle(bt, hKnev, alpha, roofSide);
    return { bMV: mv, xPerSide, effectiveX, mode: 'auto', B };
  }, [slopedRoof, slopeMode, bMV, bt, hKnev, alpha, roofSide]);

  const hVal   = pf(ht);
  const hLow   = showHeight && hVal > 0 && hVal < 1.9;
  const hWarn24 = showHeight && VARIG_OPPHOLD.includes(tp) && hVal > 0 && hVal < 2.4;
  const hWarn22 = showHeight && IKKE_VARIG.includes(tp)   && hVal > 0 && hVal < 2.2;
  const bra    = roomBraNet({ ...row, type: tp, l: lt, b: bt, h: ht, etasje: et, wallCount, walls, slopedRoof, slopeMode, bMV, hKnev, alpha, roofSide });

  const rowBg = hLow ? 'bg-red-50' : (hWarn24 || hWarn22) ? 'bg-amber-50' : 'bg-white';

  return (
    <div className={`border-b border-gray-100 ${rowBg} transition-colors`}>
      {/* Desktop grid */}
      <div className="hidden sm:grid gap-2 px-4 py-2.5 items-start"
        style={{ gridTemplateColumns: showFloor
          ? (showHeight ? '150px 100px 1fr 1fr 70px 70px auto' : '150px 100px 1fr 1fr auto auto')
          : (showHeight ? '160px 1fr 1fr 70px 70px auto' : '160px 1fr 1fr auto auto') }}>

        {/* Romtype + P/S-ROM + ⌂ skråtak */}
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
          <button
            onClick={() => { const n = !slopedRoof; setSlopedRoof(n); emit({ slopedRoof: n }); }}
            className={`text-[10px] px-1.5 py-0.5 rounded border font-medium w-fit transition-colors flex items-center gap-0.5
              ${slopedRoof ? 'bg-blue-100 text-blue-700 border-blue-300' : 'bg-gray-50 text-gray-400 border-gray-200 hover:bg-blue-50 hover:text-blue-500'}`}
            title="Aktiver skråtak-kalkulator (NS 3940 §6.3.2)"
          >
            ⌂ Skråtak
          </button>
        </div>

        {showFloor && (
          <select value={et} onChange={e => {
            setEt(e.target.value);
            // Commit alle felt slik at data bevares uansett filter/remount
            onCommit(row.id, tp, lt, bt, '', ht, e.target.value, row.unit || 'Felles',
              { wallCount, walls, romKlasse, moneh, kneh, slopedRoof, slopeMode, bMV, hKnev, alpha, roofSide });
          }}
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

        {/* FIX: Avvik 5 — 1 desimal per NS 3940 §6.2 */}
        <div className="text-right text-sm font-bold text-blue-700 pt-1">
          {bra > 0 ? bra.toFixed(1) : ''}
        </div>

        <motion.button
          onClick={() => onDelete(row.id)}
          disabled={!canDelete}
          className="text-gray-300 disabled:opacity-30 flex items-center justify-center"
          whileHover={{ scale: 1.1, color: '#ef4444' }}
          whileTap={{ scale: 0.9 }}
          title="Slett rad"
        >
          <span className="material-icons text-lg leading-none">delete</span>
        </motion.button>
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
            <button
              onClick={() => { const n = !slopedRoof; setSlopedRoof(n); emit({ slopedRoof: n }); }}
              className={`text-[10px] px-1.5 py-0.5 rounded border font-medium w-fit transition-colors flex items-center gap-0.5
                ${slopedRoof ? 'bg-blue-100 text-blue-700 border-blue-300' : 'bg-gray-50 text-gray-400 border-gray-200 hover:bg-blue-50 hover:text-blue-500'}`}
              title="Aktiver skråtak-kalkulator"
            >
              ⌂ Skråtak
            </button>
          </div>
          <motion.button
            onClick={() => onDelete(row.id)}
            disabled={!canDelete}
            className="text-gray-300 disabled:opacity-30 flex items-center justify-center"
            whileHover={{ scale: 1.1, color: '#ef4444' }}
            whileTap={{ scale: 0.9 }}
            title="Slett rad"
          >
            <span className="material-icons text-lg">delete</span>
          </motion.button>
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
          BRA: {bra > 0 ? `${bra.toFixed(1)} m²` : ''}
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

      {/* Loft: eksisterende mønehøyde/knehøyde panel (vises kun når ⌂ er AV) */}
      {erLoft && !slopedRoof && (
        <div className="px-4 py-3 bg-blue-50 border-t border-blue-100">
          <div className="flex items-center gap-2 mb-2">
            <span className="text-[10px] font-bold text-blue-700 uppercase tracking-wide">Skråtak — NS 3940 §6.3.2</span>
            <span className="text-[10px] text-blue-500">Angi høyder for automatisk beregning av måleverdig bredde</span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 items-end">
            <div>
              <label className="text-[10px] text-gray-500 font-semibold uppercase block mb-0.5">Mønehøyde (m)</label>
              <input type="text" inputMode="decimal" value={moneh}
                onChange={e => setMoneh(e.target.value)} onBlur={emit} placeholder="2.50"
                className="input-field text-xs py-1.5" />
            </div>
            <div>
              <label className="text-[10px] text-gray-500 font-semibold uppercase block mb-0.5">Knehøyde (m)</label>
              <input type="text" inputMode="decimal" value={kneh}
                onChange={e => setKneh(e.target.value)} onBlur={emit} placeholder="0.60"
                className="input-field text-xs py-1.5" />
            </div>
            {skraatakInfoLoft && skraatakInfoLoft.målbar > 0 && (
              <div className="sm:col-span-2 text-xs text-blue-800 bg-blue-100 rounded-lg px-3 py-2 leading-relaxed">
                <span className="font-semibold">Måleverdig bredde: {skraatakInfoLoft.målbar.toFixed(1)} m</span>
                {skraatakInfoLoft.d190 !== null && skraatakInfoLoft.Kh < 1.9 && (
                  <span className="block text-blue-600 mt-0.5">
                    1,90 m-linje {skraatakInfoLoft.d190.toFixed(2)} m fra mønet + 0,60 m tillegg (NS 3940 §6.3.2)
                  </span>
                )}
              </div>
            )}
            {skraatakInfoLoft && skraatakInfoLoft.målbar === 0 && (
              <div className="sm:col-span-2 text-xs text-red-700 bg-red-50 rounded-lg px-3 py-2">
                ⚠ Mønehøyden er under 1,90 m — arealet er ikke måleverdig (NS 3940 §6.3.2)
              </div>
            )}
            {!skraatakInfoLoft && (
              <div className="sm:col-span-2 text-[10px] text-blue-500 italic py-1">
                Fyll inn mønehøyde for å beregne måleverdig bredde automatisk. Bredde (B) brukes fra rad over.
              </div>
            )}
          </div>
        </div>
      )}

      {/* ⌂ Skråtak-panel (alle romtyper — hKnev + α eller direkte bMV) */}
      {slopedRoof && (
        <div className="px-4 py-3 bg-blue-50 border-t border-blue-100">
          <div className="flex items-center justify-between mb-2 flex-wrap gap-2">
            <span className="text-[10px] font-bold text-blue-700 uppercase tracking-wide">⌂ Skråtak — NS 3940 §6.3.2</span>
            <div className="flex gap-1">
              <button
                onClick={() => { setSlopeMode('direct'); emit({ slopeMode: 'direct', slopedRoof: true }); }}
                className={`text-[10px] px-2 py-0.5 rounded font-semibold border transition-colors
                  ${slopeMode === 'direct' ? 'bg-blue-700 text-white border-blue-700' : 'bg-white text-blue-600 border-blue-300 hover:bg-blue-50'}`}
              >
                A: Direkte bMV
              </button>
              <button
                onClick={() => { setSlopeMode('auto'); emit({ slopeMode: 'auto', slopedRoof: true }); }}
                className={`text-[10px] px-2 py-0.5 rounded font-semibold border transition-colors
                  ${slopeMode === 'auto' ? 'bg-blue-700 text-white border-blue-700' : 'bg-white text-blue-600 border-blue-300 hover:bg-blue-50'}`}
              >
                B: hKnev + α
              </button>
            </div>
          </div>

          {slopeMode === 'direct' ? (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 items-end">
              <div>
                <label className="text-[10px] text-gray-500 font-semibold uppercase block mb-0.5">Måleverdig bredde bMV (m)</label>
                <input type="text" inputMode="decimal" value={bMV}
                  onChange={e => setBMV(e.target.value)} onBlur={emit} placeholder="0.00"
                  className="input-field text-xs py-1.5" />
              </div>
              {pf(bMV) > 0 ? (
                <div className="sm:col-span-3 text-xs text-blue-800 bg-blue-100 rounded-lg px-3 py-2">
                  <span className="font-semibold">bMV = {pf(bMV).toFixed(1)} m</span>
                  <span className="block text-blue-600 mt-0.5">Brukes direkte som måleverdig bredde i beregningen.</span>
                </div>
              ) : (
                <div className="sm:col-span-3 text-[10px] text-blue-500 italic py-1">
                  Skriv inn måleverdig bredde direkte (f.eks. fra tegning).
                </div>
              )}
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 items-end">
                <div>
                  <label className="text-[10px] text-gray-500 font-semibold uppercase block mb-0.5">Knehøyde hKnev (m)</label>
                  <input type="text" inputMode="decimal" value={hKnev}
                    onChange={e => setHKnev(e.target.value)} onBlur={emit} placeholder="0.60"
                    className="input-field text-xs py-1.5" />
                </div>
                <div>
                  <label className="text-[10px] text-gray-500 font-semibold uppercase block mb-0.5">Takvinkel α (°)</label>
                  <input type="text" inputMode="decimal" value={alpha}
                    onChange={e => setAlpha(e.target.value)} onBlur={emit} placeholder="25"
                    className="input-field text-xs py-1.5" />
                </div>
                <div>
                  <label className="text-[10px] text-gray-500 font-semibold uppercase block mb-0.5">Takform</label>
                  <select value={roofSide}
                    onChange={e => { setRoofSide(e.target.value); emit({ roofSide: e.target.value }); }}
                    className="input-field text-xs py-1.5">
                    <option value="begge">Saltak</option>
                    <option value="en">Pulttak</option>
                  </select>
                </div>
                {skraatakInfo && skraatakInfo.bMV > 0 ? (
                  <div className="text-xs text-blue-800 bg-blue-100 rounded-lg px-3 py-2 leading-relaxed">
                    <span className="font-semibold">bMV = {skraatakInfo.bMV.toFixed(2)} m</span>
                    {skraatakInfo.xPerSide > 0 && (
                      <span className="block text-blue-600 mt-0.5 text-[10px] leading-relaxed">
                        x = (1,90 − {pf(hKnev).toFixed(2)}) / tan({pf(alpha).toFixed(0)}°) = {skraatakInfo.xPerSide.toFixed(2)} m
                        <br />effectiveX = max(0, {skraatakInfo.xPerSide.toFixed(2)} − 0,60) = {skraatakInfo.effectiveX.toFixed(2)} m
                        <br />bMV = {pf(bt).toFixed(2)} − {roofSide === 'en' ? '1' : '2'} × {skraatakInfo.effectiveX.toFixed(2)} = {skraatakInfo.bMV.toFixed(2)} m
                      </span>
                    )}
                  </div>
                ) : (pf(hKnev) > 0 || pf(alpha) > 0) ? (
                  <div className="text-xs text-amber-700 bg-amber-50 rounded-lg px-3 py-2">
                    ⚠ Ingen måleverdig bredde — sjekk knehøyde og takvinkel
                  </div>
                ) : (
                  <div className="text-[10px] text-blue-500 italic py-1">
                    Fyll inn knehøyde og takvinkel for å beregne bMV.
                  </div>
                )}
              </div>
              {pf(bt) > 0 && pf(hKnev) > 0 && pf(alpha) > 0 && (
                <div className="mt-3">
                  <SkraatakDiagram
                    bTot={pf(bt)} hKnev={pf(hKnev)} alpha={pf(alpha)}
                    roofSide={roofSide}
                    bMV={skraatakInfo?.bMV || 0}
                    xPerSide={skraatakInfo?.xPerSide || 0}
                    effectiveX={skraatakInfo?.effectiveX || 0}
                  />
                </div>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
});

// ─── Tabell-komponent ────────────────────────────────────────────────────────
export const RoomTable = memo(function RoomTable({
  rows, onCommit, onDelete, onAdd, types, label, showHeight = false, showFloor = false,
  allowRomKlasseEdit = false, fixedRomKlasse, helpContent, activeEtasje,
}) {
  const total = useMemo(() => rows.reduce((s, r) => s + roomBraNet(r), 0), [rows]);
  // Rader synlige etter etasjefilter (brukes kun til "tom"-melding)
  const visibleCount = useMemo(() => {
    if (!activeEtasje) return rows.length;
    return rows.filter(r => (r.etasje || ETASJER[0]) === activeEtasje).length;
  }, [rows, activeEtasje]);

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
          {total > 0 ? `${total.toFixed(1)} m²` : ''}
        </span>
      </div>

      {/* Kolonneoverskrifter (desktop) */}
      <div className="hidden sm:grid gap-2 px-4 py-1.5 bg-gray-50 border-b border-gray-100 text-[10px] font-semibold text-gray-400 uppercase tracking-wide"
        style={{ gridTemplateColumns: showFloor
          ? (showHeight ? '150px 100px 1fr 1fr 70px 70px auto' : '150px 100px 1fr 1fr auto auto')
          : (showHeight ? '160px 1fr 1fr 70px 70px auto' : '160px 1fr 1fr auto auto') }}>
        {colLabels.map((l, i) => <span key={i} className={i >= colLabels.length - 2 ? 'text-right' : ''}>{l}</span>)}
      </div>

      {/* Rader — alle holdes montert (CSS display:none for filtrerte rader, bevarer lokal state) */}
      {rows.length === 0 ? (
        <div className="px-4 py-8 text-center text-sm text-gray-400 italic">
          Ingen rom lagt til ennå. Klikk «+ Legg til» nedenfor.
        </div>
      ) : visibleCount === 0 ? (
        <div className="px-4 py-6 text-center text-sm text-gray-400 italic">
          Ingen rom i {activeEtasje} for denne kategorien.
        </div>
      ) : (
        <AnimatePresence>
          {rows.map(row => {
            const hidden = activeEtasje
              ? (row.etasje || ETASJER[0]) !== activeEtasje
              : false;
            return (
              <motion.div
                key={row.id}
                style={hidden ? { display: 'none' } : undefined}
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                transition={{ duration: 0.2, ease: 'easeOut' }}
              >
                <RoomRow
                  row={row} types={types}
                  onCommit={onCommit} onDelete={onDelete}
                  canDelete={true}
                  showHeight={showHeight} showFloor={showFloor}
                  allowRomKlasseEdit={allowRomKlasseEdit}
                  fixedRomKlasse={fixedRomKlasse}
                />
              </motion.div>
            );
          })}
        </AnimatePresence>
      )}

      {/* Bunntekst */}
      <div className="flex items-center justify-between px-4 py-2.5 border-t border-gray-100 bg-gray-50">
        <button onClick={onAdd} className="btn-secondary text-xs py-1.5 px-3">
          + Legg til rom
        </button>
        {total > 0 && (
          <span className="text-xs text-gray-500">
            Sum: <span className="font-bold text-gray-900">{total.toFixed(1)} m²</span>
          </span>
        )}
      </div>
    </div>
  );
});
