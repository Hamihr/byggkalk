import { memo, useState, useMemo } from 'react';
import { KPI } from '../../shared/components/ui/Card.jsx';
import { InlineError, inputCls } from '../../shared/components/ui/InlineError.jsx';
import { validateLength, validateArea } from '../../shared/utils/validation.js';
import { pf } from '../../shared/utils/pf.js';
import { minNaboavstand } from '../../constants/norms.js';

// ─── Utnyttelsesgrad-velger: støttede typer ───────────────────────────────────
const UG_TYPER = [
  { verdi: '% BYA',  etikett: '% BYA — utnyttelsesgrad (bebygd areal)',   erProsent: true,  erBYA: true  },
  { verdi: '% BRA',  etikett: '% BRA — utnyttelsesgrad (bruksareal)',      erProsent: true,  erBYA: false },
  { verdi: 'm² BYA', etikett: 'm² BYA — absolutt bebygd areal',            erProsent: false, erBYA: true  },
  { verdi: 'm² BRA', etikett: 'm² BRA — absolutt bruksareal',              erProsent: false, erBYA: false },
];

// ─── Utnyttelsesgrad-seksjonen ────────────────────────────────────────────────
function UgradSection({ totalBYA, totBRA, tomteAreal, setTomteAreal, ugType, setUgType, ugMan, setUgMan, ugMaks, setUgMaks }) {
  const [errTomt, setErrTomt] = useState(null);
  const [errMan,  setErrMan]  = useState(null);
  const [errMaks, setErrMaks] = useState(null);

  // Normaliser ugType — fallback til '% BYA' for gamle lagrede verdier ('pctbya' e.l.)
  const valgtType = UG_TYPER.find(u => u.verdi === ugType) ?? UG_TYPER[0];
  const { erProsent, erBYA } = valgtType;

  const ta        = pf(tomteAreal);
  const baseVerdi = erBYA ? totalBYA : totBRA;
  // Beregnet verdi: prosent av tomteareal, eller absolutt m²
  const beregnet  = erProsent ? (ta > 0 ? (baseVerdi / ta) * 100 : null) : baseVerdi;
  const maks      = pf(ugMaks);
  const man       = pf(ugMan);
  const enhet     = erProsent ? '%' : 'm²';

  const visVerdi   = beregnet !== null ? beregnet.toFixed(1) : null;
  const erHeltall  = beregnet !== null && Number.isInteger(beregnet);
  const overGrense = beregnet !== null && maks > 0 && beregnet > maks;
  const underGrense= beregnet !== null && man  > 0 && beregnet < man;
  const avrundWarn = erProsent && beregnet !== null && !erHeltall && maks > 0;

  // Formelforklaring
  const formel = erProsent
    ? `${valgtType.verdi} = (${erBYA ? 'Total BYA' : 'Total BRA'} ÷ Tomteareal) × 100. ${erBYA ? 'Parkering og alle overbygde arealer (NS 3940 §5-2) er inkludert i BYA.' : 'BRA inkluderer BRA-i, BRA-b, BRA-e og kjeller/loft.'}`
    : `Absolutt ${erBYA ? 'BYA (m²)' : 'BRA (m²)'} sammenlignes direkte mot grenseverdien i reguleringsplanen.`;

  return (
    <div className="card p-5 space-y-4">
      <h3 className="section-title">Utnyttelsesgrad</h3>

      <div className="grid sm:grid-cols-2 gap-4">
        {/* Type utnyttelsesgrad */}
        <div className="sm:col-span-2">
          <label className="block text-xs font-semibold text-gray-600 mb-1">Type utnyttelsesgrad</label>
          <select
            value={valgtType.verdi}
            onChange={e => setUgType(e.target.value)}
            className="input-field text-sm"
          >
            {UG_TYPER.map(u => (
              <option key={u.verdi} value={u.verdi}>{u.etikett}</option>
            ))}
          </select>
        </div>

        {/* Tomteareal — kun nødvendig for prosentberegning */}
        {erProsent && (
          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1">Tomteareal (m²)</label>
            <input
              type="text" inputMode="decimal"
              value={tomteAreal}
              onChange={e => { setTomteAreal(e.target.value); setErrTomt(validateArea(e.target.value, 'Tomteareal')); }}
              placeholder="0.00"
              className={inputCls(errTomt)}
            />
            <InlineError error={errTomt} />
          </div>
        )}

        <div>
          <label className="block text-xs font-semibold text-gray-600 mb-1">
            Minimum fra reguleringsplan ({enhet})
          </label>
          <input
            type="text" inputMode="decimal"
            value={ugMan}
            onChange={e => { setUgMan(e.target.value); setErrMan(validateLength(e.target.value, 'Minimumsgrense')); }}
            placeholder="0"
            className={inputCls(errMan)}
          />
          <InlineError error={errMan} />
        </div>

        <div>
          <label className="block text-xs font-semibold text-gray-600 mb-1">
            Maksimum fra reguleringsplan ({enhet})
          </label>
          <input
            type="text" inputMode="decimal"
            value={ugMaks}
            onChange={e => { setUgMaks(e.target.value); setErrMaks(validateLength(e.target.value, 'Maksimumsgrense')); }}
            placeholder="0"
            className={inputCls(errMaks)}
          />
          <InlineError error={errMaks} />
        </div>
      </div>

      {/* KPI-kort */}
      {(beregnet !== null) && (
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-1">
          <KPI
            label={valgtType.verdi}
            value={visVerdi ?? '—'}
            unit={enhet}
            color={overGrense ? 'text-red-600' : 'text-blue-700'}
          />
          {erProsent && ta > 0 && (
            <KPI label="Tomteareal" value={ta.toFixed(0)} unit="m²" color="text-gray-600" />
          )}
          <KPI
            label={erBYA ? 'Total BYA' : 'Total BRA'}
            value={baseVerdi.toFixed(1)}
            unit="m²"
            color="text-amber-700"
          />
        </div>
      )}

      {/* Advarsler */}
      {avrundWarn && (
        <div className="bg-amber-50 border border-amber-300 rounded-xl px-4 py-3 text-sm text-amber-800">
          <span className="font-semibold">⚠ Avrundingsadvarsel: </span>
          {valgtType.verdi} = <strong>{visVerdi} %</strong> — angis i hele tall i byggesøknad.{' '}
          {visVerdi} % kan <strong>ikke</strong> rundes ned til {Math.floor(beregnet)} % dersom dette
          overskrider reguleringsplanens grense.
        </div>
      )}

      {overGrense && (
        <div className="bg-red-50 border border-red-300 rounded-xl px-4 py-3 text-sm text-red-700 font-semibold">
          ✗ {valgtType.verdi} ({visVerdi} {enhet}) overskrider maks tillatt ({maks} {enhet}) i reguleringsplanen.
        </div>
      )}

      {underGrense && !overGrense && (
        <div className="bg-blue-50 border border-blue-200 rounded-xl px-4 py-3 text-sm text-blue-700">
          ℹ {valgtType.verdi} ({visVerdi} {enhet}) er under minstekravet ({man} {enhet}) i reguleringsplanen.
        </div>
      )}

      {beregnet !== null && !overGrense && !underGrense && (maks > 0 || man > 0) && (
        <div className="bg-green-50 border border-green-200 rounded-xl px-4 py-3 text-sm text-green-700 font-semibold">
          ✓ {valgtType.verdi} {visVerdi} {enhet} er innenfor reguleringsplanens grenser.
        </div>
      )}

      <div className="bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 text-xs text-gray-500">
        <span className="font-semibold">Formel: </span>{formel}
      </div>
    </div>
  );
}

// ─── Naboavstand-kalkulator ───────────────────────────────────────────────────
function NaboavstandSection() {
  const [gesims, setGesims] = useState('');
  const [møneh,  setMøneh]  = useState('');
  const [errG,   setErrG]   = useState(null);
  const [errM,   setErrM]   = useState(null);

  const g = pf(gesims);
  const m = pf(møneh);

  const kravGesims = g > 0 ? minNaboavstand(g) : null;
  const kravMøneh  = m > 0 ? minNaboavstand(m) : null;
  const kravMax    = Math.max(kravGesims ?? 0, kravMøneh ?? 0) || null;

  return (
    <div className="card p-5 space-y-4">
      <h3 className="section-title">Naboavstand (pbl §29-4)</h3>
      <p className="text-xs text-gray-500">
        Lovpålagt minsteavstand = maks(4,0 m ; bygningshøyde ÷ 2).
        Gjelder mot nabogrense og midt i vei. Unntak krever nabosamtykke eller dispensasjon.
      </p>

      <div className="grid sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-semibold text-gray-600 mb-1">Gesimshøyde (m)</label>
          <input
            type="text" inputMode="decimal"
            value={gesims}
            onChange={e => { setGesims(e.target.value); setErrG(validateLength(e.target.value, 'Gesimshøyde')); }}
            placeholder="0.00"
            className={inputCls(errG)}
          />
          <InlineError error={errG} />
          {kravGesims !== null && (
            <p className="text-xs text-gray-500 mt-1">
              Krav: max(4,0 ; {g.toFixed(2)}/2) = <strong>{kravGesims.toFixed(2)} m</strong>
            </p>
          )}
        </div>

        <div>
          <label className="block text-xs font-semibold text-gray-600 mb-1">Mønehøyde (m) — valgfri</label>
          <input
            type="text" inputMode="decimal"
            value={møneh}
            onChange={e => { setMøneh(e.target.value); setErrM(validateLength(e.target.value, 'Mønehøyde')); }}
            placeholder="0.00"
            className={inputCls(errM)}
          />
          <InlineError error={errM} />
          {kravMøneh !== null && (
            <p className="text-xs text-gray-500 mt-1">
              Krav: max(4,0 ; {m.toFixed(2)}/2) = <strong>{kravMøneh.toFixed(2)} m</strong>
            </p>
          )}
        </div>
      </div>

      {kravMax !== null && (
        <div className="bg-blue-50 border border-blue-200 rounded-xl px-4 py-3 text-sm text-blue-800">
          <span className="font-semibold">Lovpålagt minsteavstand til nabogrense: </span>
          <strong>{kravMax.toFixed(2)} m</strong>
          {kravMax === 4.0 && (
            <span className="text-xs ml-2 text-blue-600">(absolutt minimum — halv høyde er under 4,0 m)</span>
          )}
        </div>
      )}

      <div className="overflow-x-auto">
        <table className="w-full text-xs text-gray-600 border-collapse">
          <thead>
            <tr className="bg-gray-50 text-gray-500 uppercase tracking-wide">
              <th className="text-left px-3 py-2 border border-gray-200">Gesimshøyde (m)</th>
              <th className="text-left px-3 py-2 border border-gray-200">H÷2 (m)</th>
              <th className="text-left px-3 py-2 border border-gray-200">Minsteavstand (m)</th>
              <th className="text-left px-3 py-2 border border-gray-200">Styrende</th>
            </tr>
          </thead>
          <tbody>
            {[4, 6, 7, 8, 9, 10, 12].map(h => {
              const half = h / 2;
              const krav = Math.max(4.0, half);
              const styrende = half >= 4.0 ? 'H÷2' : '4,0 m';
              const isActive = g > 0 && Math.abs(g - h) < 0.5;
              return (
                <tr key={h} className={isActive ? 'bg-blue-50 font-semibold' : 'hover:bg-gray-50'}>
                  <td className="px-3 py-1.5 border border-gray-200">{h},0</td>
                  <td className="px-3 py-1.5 border border-gray-200">{half.toFixed(1)}</td>
                  <td className="px-3 py-1.5 border border-gray-200">{krav.toFixed(1)}</td>
                  <td className="px-3 py-1.5 border border-gray-200 text-gray-400">{styrende}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 text-xs text-gray-500 space-y-1">
        <p><span className="font-semibold">Hjemmel:</span> Plan- og bygningsloven §29-4, 3. ledd.</p>
        <p><span className="font-semibold">Unntak:</span> Nabosamtykke (skriftlig), dispensasjon, eller bygning langs felles grense mot vei/sti kan ha andre krav per reguleringsplan.</p>
        <p><span className="font-semibold">Merk:</span> Avstand måles fra bygningens yttervegg (ikke takutstikk ≤0,5 m).</p>
      </div>
    </div>
  );
}

// ─── Ugrad-side ───────────────────────────────────────────────────────────────
export const UgradPage = memo(function UgradPage({
  totalBYA, totBRA,
  tomteAreal, setTomteAreal,
  ugType, setUgType,
  ugMan, setUgMan,
  ugMaks, setUgMaks,
}) {
  return (
    <div className="space-y-5 pb-8">
      <div>
        <h2 className="text-xl font-bold text-gray-900 mb-1">Utnyttelsesgrad</h2>
        <p className="text-sm text-gray-500">%-BYA / %-BRA / m² per NS 3940 · Naboavstand per pbl §29-4</p>
      </div>

      <UgradSection
        totalBYA={totalBYA}
        totBRA={totBRA}
        tomteAreal={tomteAreal} setTomteAreal={setTomteAreal}
        ugType={ugType} setUgType={setUgType}
        ugMan={ugMan} setUgMan={setUgMan}
        ugMaks={ugMaks} setUgMaks={setUgMaks}
      />

      <NaboavstandSection />
    </div>
  );
});
