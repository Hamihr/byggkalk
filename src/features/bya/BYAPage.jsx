import { memo, useState, useMemo } from 'react';
import { KPI } from '../../shared/components/ui/Card.jsx';
import { InlineError, inputCls } from '../../shared/components/ui/InlineError.jsx';
import { validateLength, validateCount } from '../../shared/utils/validation.js';
import { pf } from '../../shared/utils/pf.js';
import { byaBYA, calcExtraBYA, calcByaFromAllRows } from './utils/byaCalc.js';
import { calcParkBYA, PARK_SURFACE_M2, PARK_GARAGE_M2, PARK_HC_M2, PARK_SYKKEL_M2 } from '../../constants/norms.js';
import { BYA_T } from '../../constants/roomTypes.js';

// ─── BYA-rad ──────────────────────────────────────────────────────────────────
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
      <div className="grid gap-2 px-4 py-2.5 items-start"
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
        <div className="text-right text-sm font-bold text-amber-700 pt-1">
          {bya > 0 ? `${bya.toFixed(2)} m²` : '—'}
        </div>
        <button onClick={() => onDelete(row.id)} disabled={!canDelete}
          className="text-gray-300 hover:text-red-500 disabled:opacity-30 transition-colors text-xl leading-none pt-0.5">×</button>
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
      <p className="text-xs text-gray-500 mb-4">
        Parkeringsareal medregnes i BYA per TEK10 §5-7. Skillet mellom overflateparkering (18 m²) og garasje (25 m²) er korrekt per veileder Grad av utnytting.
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
                <span className="text-sm font-bold text-amber-700">{(n * f.m2).toFixed(0)} m²</span>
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
}) {
  const extraBYA  = useMemo(() => calcExtraBYA(bya), [bya]);
  const byaByRooms= useMemo(() => calcByaFromAllRows(rI, rB, rE, kl), [rI, rB, rE, kl]);
  const totBYABygg= extraBYA + byaByRooms;
  const parkBYA   = useMemo(() => calcParkBYA(parkering), [parkering]);
  const totalBYA  = totBYABygg + parkBYA;

  return (
    <div className="space-y-5 pb-8">
      <div>
        <h2 className="text-xl font-bold text-gray-900 mb-1">Bebygd areal (BYA)</h2>
        <p className="text-sm text-gray-500">NS 3940 §5-2 · Alle overbygde arealer teller 100 % fullt</p>
      </div>

      {/* KPI-kort */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        <KPI label="Bygnings-BYA" value={totBYABygg > 0 ? totBYABygg.toFixed(2) : '—'} unit="m²" color="text-amber-700" />
        <KPI label="Parkerings-BYA" value={parkBYA > 0 ? parkBYA.toFixed(2) : '—'} unit="m²" color="text-amber-600" />
        <KPI label="Total BYA" value={totalBYA > 0 ? totalBYA.toFixed(2) : '—'} unit="m²" color="text-amber-800" />
      </div>

      {/* NS 3940-info */}
      <div className="bg-amber-50 border border-amber-200 rounded-xl px-4 py-3 text-sm text-amber-800">
        <span className="font-semibold">NS 3940 §5-2: </span>
        Alle overbygde åpne arealer (carport, veranda med tak, overbygd terrasse) teller <strong>100 %</strong> fullt inn i BYA — uavhengig av type eller innbygging.
      </div>

      {/* BYA-tiltak-tabell */}
      <div className="card overflow-hidden">
        <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100 bg-gray-50">
          <h3 className="text-sm font-semibold text-gray-700">BYA-tiltak</h3>
          <span className="text-sm font-bold text-amber-700">
            {extraBYA > 0 ? `${extraBYA.toFixed(2)} m²` : '—'}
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
          bya.map(row => (
            <BYARow key={row.id} row={row}
              onCommit={commitBYA} onDelete={deleteBYA}
              canDelete={bya.length > 1} />
          ))
        )}
        <div className="flex items-center justify-between px-4 py-2.5 border-t border-gray-100 bg-gray-50">
          <button onClick={addBYA} className="btn-secondary text-xs py-1.5 px-3">+ Legg til tiltak</button>
          {extraBYA > 0 && (
            <span className="text-xs text-gray-500">
              Sum: <span className="font-bold text-gray-900">{extraBYA.toFixed(2)} m²</span>
            </span>
          )}
        </div>
      </div>

      {byaByRooms > 0 && (
        <div className="bg-blue-50 border border-blue-200 rounded-xl px-4 py-3 text-sm text-blue-800">
          <span className="font-semibold">BYA fra rom (1. etasje): </span>
          {byaByRooms.toFixed(2)} m² — beregnet automatisk fra BRA-siden.
        </div>
      )}

      <ParkeringSection parkering={parkering} setParkering={setParkering} />
    </div>
  );
});
