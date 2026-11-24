import { memo, useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { KPI } from '../../shared/components/ui/Card.jsx';
import { InlineError, inputCls } from '../../shared/components/ui/InlineError.jsx';
import { validateLength, validateCount } from '../../shared/utils/validation.js';
import { pf } from '../../shared/utils/pf.js';
import { byaBYA, calcExtraBYA, calcByaFromAllRows } from './utils/byaCalc.js';
import { calcParkBYA, PARK_SURFACE_M2, PARK_GARAGE_M2, PARK_HC_M2, PARK_SYKKEL_M2 } from '../../constants/norms.js';
import { BYA_T } from '../../constants/roomTypes.js';

// ─── BYA-rad ──────────────────────────────────────────────────────────────────
// FIX: P2-1 — Lagt til mobilvisning. Tidligere hadde BYARow kun desktop-layout.
const BYARow = memo(function BYARow({ row, onCommit, onDelete, canDelete }) {
  const [tp, setTp] = useState(row.type);
  const [lt, setLt] = useState(row.l);
  const [bt, setBt] = useState(row.b);
  const [errL, setErrL] = useState(null);
  const [errB, setErrB] = useState(null);

  const emit = () => onCommit(row.id, tp, lt, bt, '');
  const { bya } = byaBYA(lt, bt);

  return (
    <div className="border-b border-gray-100 bg-white">
      {/* Desktop */}
      <div className="hidden sm:grid gap-2 px-4 py-2.5 items-start"
        style={{ gridTemplateColumns: '180px 1fr 1fr 90px auto' }}>
        <select value={tp} onChange={e => { setTp(e.target.value); onCommit(row.id, e.target.value, lt, bt, ''); }}
          className="input-field text-xs py-1.5">
          {BYA_T.map(t => <option key={t}>{t}</option>)}
        </select>
        <div>
          <input type="text" inputMode="decimal" value={lt}
            onChange={e => { setLt(e.target.value); setErrL(validateLength(e.target.value, 'Lengde')); }}
            onBlur={emit} placeholder="0.00" className={inputCls(errL, 'text-xs py-1.5')} />
          <InlineError error={errL} />
        </div>
        <div>
          <input type="text" inputMode="decimal" value={bt}
            onChange={e => { setBt(e.target.value); setErrB(validateLength(e.target.value, 'Bredde')); }}
            onBlur={emit} placeholder="0.00" className={inputCls(errB, 'text-xs py-1.5')} />
          <InlineError error={errB} />
        </div>
        {/* FIX: Avvik 5 — 1 desimal */}
        <div className="text-right text-sm font-bold text-amber-700 pt-1">
          {bya > 0 ? `${bya.toFixed(1)} m²` : ''}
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
      {/* Mobil */}
      <div className="sm:hidden px-4 py-3">
        <div className="flex justify-between items-start mb-2">
          <select value={tp} onChange={e => { setTp(e.target.value); onCommit(row.id, e.target.value, lt, bt, ''); }}
            className="input-field text-xs py-1.5 flex-1 mr-2">
            {BYA_T.map(t => <option key={t}>{t}</option>)}
          </select>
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
          <div>
            <label className="text-[10px] text-gray-400 font-semibold uppercase">L (m)</label>
            <input type="text" inputMode="decimal" value={lt}
              onChange={e => { setLt(e.target.value); setErrL(validateLength(e.target.value, 'Lengde')); }}
              onBlur={emit} placeholder="0.00" className={inputCls(errL)} />
            <InlineError error={errL} />
          </div>
          <div>
            <label className="text-[10px] text-gray-400 font-semibold uppercase">B (m)</label>
            <input type="text" inputMode="decimal" value={bt}
              onChange={e => { setBt(e.target.value); setErrB(validateLength(e.target.value, 'Bredde')); }}
              onBlur={emit} placeholder="0.00" className={inputCls(errB)} />
            <InlineError error={errB} />
          </div>
        </div>
        <div className="text-right text-sm font-bold text-amber-700 mt-2">
          BYA: {bya > 0 ? `${bya.toFixed(1)} m²` : ''}
        </div>
      </div>
    </div>
  );
});

// ─── Parkeringsseksjon ────────────────────────────────────────────────────────
function ParkeringSection({ parkering, setParkering }) {
  const [errs, setErrs] = useState({});

  const update = (key, val) => {
    setErrs(prev => ({ ...prev, [key]: validateCount(val) }));
    setParkering(prev => ({ ...prev, [key]: val }));
  };

  const fields = [
    { key: 'stdUte',    label: 'Utendørs bilplasser', m2: PARK_SURFACE_M2, hint: `${PARK_SURFACE_M2} m²/pl. — overflateparkering` },
    { key: 'stdGarasje',label: 'Garasjeplasser',       m2: PARK_GARAGE_M2,  hint: `${PARK_GARAGE_M2} m²/pl. — inkl. manøvreringsareal` },
    { key: 'hc',        label: 'HC-plasser',            m2: PARK_HC_M2,      hint: `${PARK_HC_M2} m²/pl.` },
    { key: 'sykkel',    label: 'Sykkelplasser',         m2: PARK_SYKKEL_M2,  hint: `${PARK_SYKKEL_M2} m²/pl.` },
  ];

  return (
    <div className="card p-5">
      <h3 className="section-title">Parkering (§ 5-7)</h3>
      {/* FIX: P1-3 — Rettet referanse fra TEK10 til TEK17 */}
      <p className="text-xs text-gray-500 mb-4">
        Parkeringsareal medregnes i BYA per TEK17. Skillet mellom overflateparkering (18 m²) og garasje (25 m²) er korrekt per veileder Grad av utnytting.
      </p>
      <div className="grid sm:grid-cols-2 gap-4">
        {fields.map(f => {
          const n = Math.max(0, Math.round(pf(parkering[f.key])));
          return (
            <div key={f.key}>
              <label className="block text-xs font-semibold text-gray-600 mb-1">{f.label}</label>
              <div className="flex items-center gap-2">
                <input type="text" inputMode="numeric" value={parkering[f.key] ?? ''}
                  onChange={e => update(f.key, e.target.value)}
                  placeholder="0"
                  className={inputCls(errs[f.key], 'text-sm w-20')} />
                <span className="text-xs text-gray-400">× {f.m2} m² =</span>
                <span className="text-sm font-bold text-amber-700">{(n * f.m2).toFixed(1)} m²</span>
              </div>
              <InlineError error={errs[f.key]} />
              <p className="text-[10px] text-gray-400 mt-0.5">{f.hint}</p>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ─── BYA-side ────────────────────────────────────────────────────────────────
export const BYAPage = memo(function BYAPage({
  bya, commitBYA, deleteBYA, addBYA,
  rI, rB, rE, kl,
  parkering, setParkering,
  kjellerBYA, setKjellerBYA,
  byaMode, setByaMode,
}) {
  const extraBYA  = useMemo(() => calcExtraBYA(bya), [bya]);
  // FIX 1: byaByRooms brukes KUN i auto-modus for å unngå dobbelttelling
  const byaByRooms= useMemo(() => calcByaFromAllRows(rI, rB, rE), [rI, rB, rE]);
  const kjellerBidrag = useMemo(() => {
    if (!kjellerBYA?.enabled) return 0;
    const l = pf(kjellerBYA?.l), b = pf(kjellerBYA?.b);
    return l > 0 && b > 0 ? l * b : 0;
  }, [kjellerBYA]);
  // FIX 1: enten manuell ELLER automatisk — aldri begge
  const totBYABygg = useMemo(() => (byaMode === 'auto' ? byaByRooms : extraBYA) + kjellerBidrag, [byaMode, byaByRooms, extraBYA, kjellerBidrag]);
  const parkBYA    = useMemo(() => calcParkBYA(parkering), [parkering]);
  const totalBYA   = useMemo(() => totBYABygg + parkBYA, [totBYABygg, parkBYA]);

  return (
    <div className="space-y-5 pb-8">
      <div>
        <h2 className="text-xl font-bold text-gray-900 mb-1">Bebygd areal (BYA)</h2>
        <p className="text-sm text-gray-500">NS 3940 §5-2 · Alle overbygde arealer teller 100 % fullt</p>
      </div>

      {/* KPI-kort */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        {/* FIX: Avvik 5 — 1 desimal per NS 3940 §6.2 */}
        <KPI label="Bygnings-BYA" value={totBYABygg > 0 ? totBYABygg.toFixed(1) : ''} unit="m²" color="text-amber-700" />
        <KPI label="Parkerings-BYA" value={parkBYA > 0 ? parkBYA.toFixed(1) : ''} unit="m²" color="text-amber-600" />
        <KPI label="Total BYA" value={totalBYA > 0 ? totalBYA.toFixed(1) : ''} unit="m²" color="text-amber-800" />
      </div>

      {/* FIX 1: Beregningsmodus-velger — unngår dobbelttelling */}
      <div className="card p-4">
        <p className="text-xs font-semibold text-gray-700 mb-2">Beregningsmodus for bygnings-BYA</p>
        <div className="flex flex-col sm:flex-row gap-3">
          <label className={`flex items-start gap-2 cursor-pointer rounded-xl border px-4 py-3 flex-1 transition-colors ${byaMode === 'manual' ? 'border-amber-400 bg-amber-50' : 'border-gray-200 bg-white'}`}>
            <input type="radio" name="byaMode" value="manual" checked={byaMode === 'manual'}
              onChange={() => setByaMode('manual')} className="mt-0.5 accent-amber-600" />
            <div>
              <p className="text-sm font-semibold text-gray-800">Manuell registrering</p>
              <p className="text-xs text-gray-500 mt-0.5">Legg inn bygningsareal i tabellen nedenfor. Bruk dette når du kjenner de eksakte bygningsavstandene.</p>
            </div>
          </label>
          <label className={`flex items-start gap-2 cursor-pointer rounded-xl border px-4 py-3 flex-1 transition-colors ${byaMode === 'auto' ? 'border-blue-400 bg-blue-50' : 'border-gray-200 bg-white'}`}>
            <input type="radio" name="byaMode" value="auto" checked={byaMode === 'auto'}
              onChange={() => setByaMode('auto')} className="mt-0.5 accent-blue-600" />
            <div>
              <p className="text-sm font-semibold text-gray-800">Automatisk fra rom</p>
              <p className="text-xs text-gray-500 mt-0.5">BYA beregnes fra romregistreringen (BRA-siden). Bruk dette når rommene allerede er lagt inn.</p>
              {byaByRooms > 0 && <p className="text-xs text-blue-700 font-semibold mt-1">Beregnet BYA: {byaByRooms.toFixed(1)} m²</p>}
            </div>
          </label>
        </div>
      </div>

      {/* NS 3940-info */}
      <div className="bg-amber-50 border border-amber-200 rounded-xl px-4 py-3 text-sm text-amber-800">
        <span className="font-semibold">NS 3940 §5-2: </span>
        Alle overbygde åpne arealer (carport, veranda med tak, overbygd terrasse) teller <strong>100 %</strong> fullt inn i BYA — uavhengig av type eller innbygging.
      </div>

      {/* Kjeller BYA — 0,5 m-regelen (plan- og bygningsloven / H-2300B) */}
      <div className="border-l-4 border-blue-700 bg-blue-50 rounded-r-xl px-4 py-3 space-y-2">
        <p className="text-sm font-semibold text-blue-900">Kjeller og bebygd areal (BYA)</p>
        <p className="text-xs text-blue-800">
          Etter veilederen <em>Grad av utnytting</em> (H-2300B) medregnes bygningsdeler (som kjeller)
          i BYA dersom de stikker <strong>mer enn 0,5 m over gjennomsnittlig planert terreng</strong>.
          Dersom <strong>overkant av kjellerdekket</strong> (taket i kjelleren) ligger{' '}
          ≤ 0,5 m over gjennomsnittlig planert terreng, teller kjelleren{' '}
          <strong>ikke</strong> med i bebygd areal (BYA).
        </p>
        <label className="flex items-center gap-2 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={!!kjellerBYA?.enabled}
            onChange={e => setKjellerBYA(prev => ({ ...prev, enabled: e.target.checked }))}
            className="w-4 h-4 rounded border-gray-300 text-blue-700 focus:ring-blue-500"
          />
          <span className="text-xs font-semibold text-blue-900">
            Kjelleren oppfyller vilkårene og skal medregnes i BYA
          </span>
        </label>
        {kjellerBYA?.enabled && (
          <div className="pt-1 grid grid-cols-2 sm:grid-cols-4 gap-3 items-end">
            <div>
              <label className="text-[10px] text-blue-700 font-semibold uppercase block mb-0.5">Lengde (m)</label>
              <input
                type="text" inputMode="decimal"
                value={kjellerBYA?.l ?? ''}
                onChange={e => setKjellerBYA(prev => ({ ...prev, l: e.target.value }))}
                placeholder="0.00"
                className="input-field text-xs py-1.5"
              />
            </div>
            <div>
              <label className="text-[10px] text-blue-700 font-semibold uppercase block mb-0.5">Bredde (m)</label>
              <input
                type="text" inputMode="decimal"
                value={kjellerBYA?.b ?? ''}
                onChange={e => setKjellerBYA(prev => ({ ...prev, b: e.target.value }))}
                placeholder="0.00"
                className="input-field text-xs py-1.5"
              />
            </div>
            {kjellerBidrag > 0 && (
              <div className="sm:col-span-2 text-xs text-blue-800 bg-blue-100 rounded-lg px-3 py-2 font-semibold">
                Kjeller-BYA: {kjellerBidrag.toFixed(1)} m²
              </div>
            )}
          </div>
        )}
      </div>

      {/* BYA-tiltak-tabell: kun i manuell modus */}
      {byaMode === 'auto' && byaByRooms > 0 && (
        <div className="bg-blue-50 border border-blue-200 rounded-xl px-4 py-3 text-sm text-blue-800">
          <span className="font-semibold">Automatisk BYA (fra rom): </span>
          {byaByRooms.toFixed(1)} m² — beregnet fra romregistreringen på BRA-siden.
        </div>
      )}
      {byaMode === 'manual' && (
      <div className="card overflow-hidden">
        <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100 bg-gray-50">
          <h3 className="text-sm font-semibold text-gray-700">BYA-tiltak</h3>
          <span className="text-sm font-bold text-amber-700">
            {extraBYA > 0 ? `${extraBYA.toFixed(1)} m²` : ''}
          </span>
        </div>
        <div className="hidden sm:grid gap-2 px-4 py-1.5 bg-gray-50 border-b border-gray-100 text-[10px] font-semibold text-gray-400 uppercase tracking-wide"
          style={{ gridTemplateColumns: '180px 1fr 1fr 90px auto' }}>
          <span>Type</span><span>L (m)</span><span>B (m)</span><span className="text-right">BYA (m²)</span><span></span>
        </div>
        {bya.length === 0 ? (
          <div className="px-4 py-8 text-center text-sm text-gray-400 italic">
            Ingen BYA-tiltak lagt til ennå.
          </div>
        ) : (
          <AnimatePresence>
            {bya.map(row => (
              <motion.div
                key={row.id}
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                transition={{ duration: 0.2, ease: 'easeOut' }}
              >
                <BYARow row={row}
                  onCommit={commitBYA} onDelete={deleteBYA}
                  canDelete={true} />
              </motion.div>
            ))}
          </AnimatePresence>
        )}
        <div className="flex items-center justify-between px-4 py-2.5 border-t border-gray-100 bg-gray-50">
          <button onClick={addBYA} className="btn-secondary text-xs py-1.5 px-3">+ Legg til tiltak</button>
          {extraBYA > 0 && (
            <span className="text-xs text-gray-500">
              Sum: <span className="font-bold text-gray-900">{extraBYA.toFixed(1)} m²</span>
            </span>
          )}
        </div>
      </div>
      )}

      <ParkeringSection parkering={parkering} setParkering={setParkering} />
    </div>
  );
});
