import { memo, useState, useMemo } from 'react';
import { KPI } from '../../shared/components/ui/Card.jsx';
import { inputCls } from '../../shared/components/ui/InlineError.jsx';
import { pf } from '../../shared/utils/pf.js';
import { calcBraForRows, roomGrossArea } from '../bra/utils/braCalc.js';
import { calcParkBYA } from '../../constants/norms.js';

export const RapportPage = memo(function RapportPage({
  prosjekt, adresse, setAdresse, tiltakshaver,
  rI, rB, rE, kl, tba,
  bya,
  parkering,
  totBYABygg, parkBYA, totalBYA,
  tomteAreal,
  gesims,
  ugMaks,
}) {
  const [loading, setLoading] = useState(null); // 'pdf' | 'excel' | null

  // Beregn totaler
  const totBRAi = useMemo(() => calcBraForRows(rI),  [rI]);
  const totBRAb = useMemo(() => calcBraForRows(rB),  [rB]);
  const totBRAe = useMemo(() => calcBraForRows(rE),  [rE]);
  const totKL   = useMemo(() => calcBraForRows(kl),  [kl]);
  const totTBA  = useMemo(() => [...(tba||[])].reduce((s, r) => s + pf(r.l)*pf(r.b), 0), [tba]);
  const totBRA  = totBRAi + totBRAb + totBRAe + totKL;

  const totPROM = useMemo(() => {
    const rows = [...(rI||[]), ...(rB||[])];
    return rows.filter(r => r.romKlasse === 'P-ROM').reduce((s, r) => s + calcBraForRows([r]), 0);
  }, [rI, rB]);

  const totBTA = useMemo(() => {
    const all = [...(rI||[]), ...(rB||[]), ...(rE||[]), ...(kl||[])];
    return all.reduce((s, r) => s + roomGrossArea(r), 0);
  }, [rI, rB, rE, kl]);

  const ta    = pf(tomteAreal);
  const pctBYA = ta > 0 ? (totalBYA / ta) * 100 : null;

  const exportData = {
    prosjekt, adresse, tiltakshaver, ugMaks,
    totBRA, totBRAi, totBRAb, totBRAe, totKL, totTBA,
    totBYA: totBYABygg, parkBYA, totalBYA,
    totBTA,
    ugrad: pctBYA,
    tomteAreal: ta,
    rI, rB, rE, kl, tba, bya,
    parkering,
    gesims,
  };

  const handlePDF = async () => {
    setLoading('pdf');
    try {
      const { generatePDF } = await import('./utils/pdfExport.js');
      await generatePDF({
        ...exportData,
        totKVA: 0,
        ugOk: pctBYA !== null,
        ugMaksN: 0,
      });
    } catch (e) {
      console.error('PDF-eksport feilet:', e);
      alert('PDF-eksport feilet. Sjekk konsollen for detaljer.');
    } finally {
      setLoading(null);
    }
  };

  const handleExcel = async () => {
    setLoading('excel');
    try {
      const { generateExcel } = await import('./utils/excelExport.js');
      generateExcel(exportData);
    } catch (e) {
      console.error('Excel-eksport feilet:', e);
      alert('Excel-eksport feilet. Sjekk konsollen for detaljer.');
    } finally {
      setLoading(null);
    }
  };

  return (
    <div className="space-y-5 pb-8">
      <div>
        <h2 className="text-xl font-bold text-gray-900 mb-1">Rapport og eksport</h2>
        <p className="text-sm text-gray-500">Last ned beregningsrapport som PDF eller Excel</p>
      </div>

      {/* Prosjektadresse */}
      <div className="card p-4">
        <label className="block text-xs font-semibold text-gray-600 mb-1">Prosjektadresse</label>
        <input
          type="text"
          value={adresse}
          onChange={e => setAdresse(e.target.value)}
          placeholder="F.eks. Storgata 1, 0155 Oslo"
          className={inputCls(null, 'w-full')}
        />
        <p className="text-[10px] text-gray-400 mt-1">Inkluderes i PDF-rapporten under prosjektinfo.</p>
      </div>

      {/* Oppsummering KPI */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <KPI label="Total BRA" value={totBRA > 0 ? totBRA.toFixed(2) : '—'} unit="m²" color="text-blue-700" />
        <KPI label="Total BYA" value={totalBYA > 0 ? totalBYA.toFixed(2) : '—'} unit="m²" color="text-amber-700" />
        <KPI label="BTA" value={totBTA > 0 ? totBTA.toFixed(2) : '—'} unit="m²" color="text-gray-600" />
        <KPI
          label="%-BYA"
          value={pctBYA !== null ? pctBYA.toFixed(1) : '—'}
          unit="%"
          color="text-blue-600"
        />
      </div>

      {/* Arealfordeling */}
      {totBRA > 0 && (
        <div className="bg-blue-50 border border-blue-200 rounded-xl px-4 py-3 text-sm text-blue-800">
          <span className="font-semibold">BRA-fordeling: </span>
          P-ROM {totPROM.toFixed(2)} m² + S-ROM {(totBRA - totPROM).toFixed(2)} m² = {totBRA.toFixed(2)} m² totalt
          {totTBA > 0 && <span className="ml-2">· TBA: {totTBA.toFixed(2)} m² (oppgis separat)</span>}
        </div>
      )}

      {/* Eksportknapper */}
      <div className="card p-5 space-y-4">
        <h3 className="section-title">Eksport</h3>

        <div className="grid sm:grid-cols-2 gap-4">
          {/* PDF */}
          <div className="border border-gray-200 rounded-xl p-4 space-y-3">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 bg-red-100 rounded-lg flex items-center justify-center flex-shrink-0">
                <svg className="w-5 h-5 text-red-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                    d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
                </svg>
              </div>
              <div>
                <h4 className="text-sm font-semibold text-gray-800">PDF-rapport</h4>
                <p className="text-xs text-gray-500 mt-0.5">
                  Profesjonell A4-rapport med nøkkeltall, romoversikt, BYA-tabell og naboavstand.
                  Søkbar tekst — ingen skjermdump.
                </p>
              </div>
            </div>
            <div className="text-[10px] text-gray-400 space-y-0.5">
              <p>✓ Nøkkeltall (BRA, BYA, %-BYA, BTA)</p>
              <p>✓ Romoversikt med P-ROM / S-ROM</p>
              <p>✓ BYA-tiltak og parkering</p>
              <p>✓ Naboavstand (pbl §29-4)</p>
              <p>✓ Sidenumrering og dato</p>
            </div>
            <button
              onClick={handlePDF}
              disabled={loading !== null}
              className="btn-primary w-full text-sm py-2 disabled:opacity-60"
            >
              {loading === 'pdf' ? (
                <span className="flex items-center justify-center gap-2">
                  <svg className="animate-spin w-4 h-4" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
                  </svg>
                  Genererer PDF...
                </span>
              ) : 'Last ned PDF'}
            </button>
          </div>

          {/* Excel */}
          <div className="border border-gray-200 rounded-xl p-4 space-y-3">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center flex-shrink-0">
                <svg className="w-5 h-5 text-green-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                    d="M3 10h18M3 14h18m-9-4v8m-7 0h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
                </svg>
              </div>
              <div>
                <h4 className="text-sm font-semibold text-gray-800">Excel-rapport (.xlsx)</h4>
                <p className="text-xs text-gray-500 mt-0.5">
                  Redigerbar regnearkrapport med 3 ark — romoversikt, BYA og oppsummering.
                </p>
              </div>
            </div>
            <div className="text-[10px] text-gray-400 space-y-0.5">
              <p>✓ Ark 1: Romoversikt (alle rom)</p>
              <p>✓ Ark 2: BYA-tiltak og parkering</p>
              <p>✓ Ark 3: Oppsummering (nøkkeltall)</p>
              <p>✓ Redigerbar i Excel og Google Sheets</p>
              <p>✓ Formatert med kolonnebredder</p>
            </div>
            <button
              onClick={handleExcel}
              disabled={loading !== null}
              className="btn-secondary w-full text-sm py-2 disabled:opacity-60 border-green-300 text-green-700 hover:bg-green-50"
            >
              {loading === 'excel' ? (
                <span className="flex items-center justify-center gap-2">
                  <svg className="animate-spin w-4 h-4" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
                  </svg>
                  Genererer Excel...
                </span>
              ) : 'Last ned Excel (.xlsx)'}
            </button>
          </div>
        </div>
      </div>

      {/* Detaljert oversikt */}
      <div className="card p-5">
        <h3 className="section-title mb-4">Oppsummering</h3>
        <div className="space-y-1 text-sm">
          {[
            ['Total BRA',              totBRA > 0 ? `${totBRA.toFixed(2)} m²` : '—',    'P-ROM + S-ROM'],
            ['P-ROM (primærareal)',     totPROM > 0 ? `${totPROM.toFixed(2)} m²` : '—',  ''],
            ['S-ROM (sekundærareal)',   totBRA - totPROM > 0 ? `${(totBRA - totPROM).toFixed(2)} m²` : '—', ''],
            ['TBA',                    totTBA > 0 ? `${totTBA.toFixed(2)} m²` : '—',    'Oppgis separat'],
            ['BTA',                    totBTA > 0 ? `${totBTA.toFixed(2)} m²` : '—',    'Inkl. vegger'],
            ['BYA (bygning)',           totBYABygg > 0 ? `${totBYABygg.toFixed(2)} m²` : '—', ''],
            ['BYA (parkering)',         parkBYA > 0 ? `${parkBYA.toFixed(2)} m²` : '—', ''],
            ['Total BYA',              totalBYA > 0 ? `${totalBYA.toFixed(2)} m²` : '—', ''],
            ['Tomteareal',             ta > 0 ? `${ta.toFixed(0)} m²` : '—', ''],
            ['%-BYA',                  pctBYA !== null ? `${pctBYA.toFixed(1)} %` : '—', ta > 0 ? '' : 'Skriv inn tomteareal'],
          ].map(([label, value, note], i) => (
            <div key={i} className={`flex items-center justify-between py-1.5 ${i < 9 ? 'border-b border-gray-100' : ''}`}>
              <span className="text-gray-600">{label}</span>
              <div className="text-right">
                <span className="font-semibold text-gray-900">{value}</span>
                {note && <span className="ml-2 text-xs text-gray-400">{note}</span>}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
});
