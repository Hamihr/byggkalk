import { memo, useMemo, useState } from 'react';
import { roomBraNet } from '../bra/utils/braCalc.js';
import { pf } from '../../shared/utils/pf.js';
import { ETASJER } from '../../constants/roomTypes.js';

const P_ROM_BADGE = 'bg-blue-100 text-blue-700 border-blue-200';
const S_ROM_BADGE = 'bg-gray-100 text-gray-600 border-gray-200';
const TBA_BADGE   = 'bg-amber-100 text-amber-700 border-amber-200';

/** Kun stue og soverom vises med klar tekst */
const erSynligRomtype = (type = '') => {
  const t = type.trim().toLowerCase();
  return t === 'stue' || t === 'soverom';
};

function RomRad({ row, kat }) {
  const bra = roomBraNet(row);
  const klasse = row.romKlasse || 'P-ROM';
  const badge = kat === 'TBA' ? TBA_BADGE : klasse === 'P-ROM' ? P_ROM_BADGE : S_ROM_BADGE;
  const klasseLabel = kat === 'TBA' ? 'TBA' : klasse;
  const synlig = erSynligRomtype(row.type);

  return (
    <tr className="border-b border-gray-100 hover:bg-gray-50 transition-colors">
      <td className="px-4 py-2 text-sm text-gray-700">{row.etasje || '1. etasje'}</td>
      <td className="px-4 py-2 text-sm text-gray-800 font-medium">
        {synlig ? (
          row.type
        ) : (
          <span
            style={{ filter: 'blur(4px)', userSelect: 'none' }}
            title="Romtype er skjult i oversikten"
            className="cursor-default"
          >
            {row.type || 'Ukjent'}
          </span>
        )}
      </td>
      <td className="px-4 py-2 text-xs text-gray-500">
        {pf(row.l) > 0 && pf(row.b) > 0
          ? `${pf(row.l).toFixed(2)} × ${pf(row.b).toFixed(2)}`
          : ''}
      </td>
      <td className="px-4 py-2 text-sm font-bold text-right text-blue-700">
        {bra > 0 ? `${bra.toFixed(2)} m²` : ''}
      </td>
      <td className="px-4 py-2">
        <span className={`text-[10px] font-semibold px-2 py-0.5 rounded border ${badge}`}>
          {klasseLabel}
        </span>
      </td>
      <td className="px-4 py-2 text-xs text-gray-400">{kat}</td>
    </tr>
  );
}

function EtasjeGruppe({ etasje, rows }) {
  const sum = rows.reduce((s, r) => s + roomBraNet(r.row), 0);
  const prom = rows.filter(r => r.row.romKlasse === 'P-ROM' && r.kat !== 'TBA').reduce((s, r) => s + roomBraNet(r.row), 0);
  const srom = rows.filter(r => r.row.romKlasse === 'S-ROM' && r.kat !== 'TBA').reduce((s, r) => s + roomBraNet(r.row), 0);
  const tba  = rows.filter(r => r.kat === 'TBA').reduce((s, r) => s + roomBraNet(r.row), 0);

  return (
    <>
      <tr className="bg-gray-50 border-t-2 border-gray-200">
        <td colSpan={6} className="px-4 py-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-gray-700 uppercase tracking-wide">{etasje}</span>
            <div className="flex gap-3 text-xs text-gray-500">
              {prom > 0 && <span>P-ROM: <strong>{prom.toFixed(2)} m²</strong></span>}
              {srom > 0 && <span>S-ROM: <strong>{srom.toFixed(2)} m²</strong></span>}
              {tba  > 0 && <span>TBA: <strong>{tba.toFixed(2)} m²</strong></span>}
              <span className="text-gray-700 font-bold">Σ {sum.toFixed(2)} m²</span>
            </div>
          </div>
        </td>
      </tr>
      {rows.map(({ row, kat }, i) => (
        <RomRad key={row.id || i} row={row} kat={kat} />
      ))}
    </>
  );
}

export const RomoversiktPage = memo(function RomoversiktPage({
  rI, rB, rE, kl, tba,
}) {
  const [filter, setFilter] = useState('Alle');

  // Slå sammen alle rader med metadata
  const allRows = useMemo(() => {
    const combine = (arr, kat) => (arr || []).map(row => ({ row, kat }));
    return [
      ...combine(rI,  'BRA-i'),
      ...combine(rB,  'BRA-b'),
      ...combine(rE,  'BRA-e'),
      ...combine(kl,  'KL'),
      ...combine(tba, 'TBA'),
    ];
  }, [rI, rB, rE, kl, tba]);

  // Filtrer
  const filtered = useMemo(() => {
    if (filter === 'Alle') return allRows;
    if (filter === 'P-ROM') return allRows.filter(r => r.row.romKlasse === 'P-ROM' && r.kat !== 'TBA');
    if (filter === 'S-ROM') return allRows.filter(r => r.row.romKlasse === 'S-ROM' && r.kat !== 'TBA');
    if (filter === 'TBA')   return allRows.filter(r => r.kat === 'TBA');
    return allRows;
  }, [allRows, filter]);

  // Grupper per etasje
  const grouped = useMemo(() => {
    const map = new Map();
    for (const item of filtered) {
      const et = item.row.etasje || '1. etasje';
      if (!map.has(et)) map.set(et, []);
      map.get(et).push(item);
    }
    // Sorter etasjer etter ETASJER-rekkefølge
    return [...map.entries()].sort(([a], [b]) => {
      const ai = ETASJER.indexOf(a);
      const bi = ETASJER.indexOf(b);
      if (ai === -1 && bi === -1) return a.localeCompare(b);
      if (ai === -1) return 1;
      if (bi === -1) return -1;
      return ai - bi;
    });
  }, [filtered]);

  // Totalsummer
  const totPROM = useMemo(() => allRows.filter(r => r.row.romKlasse === 'P-ROM' && r.kat !== 'TBA').reduce((s, r) => s + roomBraNet(r.row), 0), [allRows]);
  const totSROM = useMemo(() => allRows.filter(r => r.row.romKlasse === 'S-ROM' && r.kat !== 'TBA').reduce((s, r) => s + roomBraNet(r.row), 0), [allRows]);
  const totTBA  = useMemo(() => allRows.filter(r => r.kat === 'TBA').reduce((s, r) => s + roomBraNet(r.row), 0), [allRows]);
  const totBRA  = totPROM + totSROM;

  return (
    <div className="space-y-5 pb-8">
      <div>
        <h2 className="text-xl font-bold text-gray-900 mb-1">Romoversikt</h2>
        <p className="text-sm text-gray-500">Alle rom gruppert per etasje med P-ROM / S-ROM-klassifisering</p>
      </div>

      {/* Totalsum banner */}
      {totBRA > 0 && (
        <div className="bg-blue-50 border border-blue-200 rounded-xl px-4 py-3 text-sm text-blue-800">
          <span className="font-semibold">Total BRA: {totBRA.toFixed(2)} m² </span>
          — P-ROM: <strong>{totPROM.toFixed(2)} m²</strong> + S-ROM: <strong>{totSROM.toFixed(2)} m²</strong>
          {totTBA > 0 && <span className="ml-2 text-amber-700">· TBA: <strong>{totTBA.toFixed(2)} m²</strong> (oppgis separat)</span>}
        </div>
      )}

      {/* Filter */}
      <div className="flex gap-2 flex-wrap">
        {['Alle', 'P-ROM', 'S-ROM', 'TBA'].map(f => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`text-xs px-3 py-1.5 rounded-full border font-semibold transition-colors ${
              filter === f
                ? 'bg-blue-600 text-white border-blue-600'
                : 'bg-white text-gray-600 border-gray-300 hover:border-blue-400'
            }`}
          >
            {f}
          </button>
        ))}
      </div>

      {/* Forklaring: blur-logikk */}
      <div className="bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-xs text-slate-600 flex items-start gap-2">
        <span className="material-icons text-sm text-slate-400 flex-shrink-0 mt-0.5">visibility_off</span>
        <span>
          <span className="font-semibold">Personvern:</span> Kun rom kategorisert som{' '}
          <span className="font-semibold">Stue</span> og{' '}
          <span className="font-semibold">Soverom</span> vises med klar tekst.
          Andre romtyper er skjult av hensyn til personvern.
        </span>
      </div>

      {/* Tabell */}
      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-200">
                <th className="px-4 py-2.5 text-left text-[10px] font-semibold text-gray-400 uppercase tracking-wide">Etasje</th>
                <th className="px-4 py-2.5 text-left text-[10px] font-semibold text-gray-400 uppercase tracking-wide">Romtype</th>
                <th className="px-4 py-2.5 text-left text-[10px] font-semibold text-gray-400 uppercase tracking-wide">Mål (L×B m)</th>
                <th className="px-4 py-2.5 text-right text-[10px] font-semibold text-gray-400 uppercase tracking-wide">Areal</th>
                <th className="px-4 py-2.5 text-left text-[10px] font-semibold text-gray-400 uppercase tracking-wide">Klasse</th>
                <th className="px-4 py-2.5 text-left text-[10px] font-semibold text-gray-400 uppercase tracking-wide">Kategori</th>
              </tr>
            </thead>
            <tbody>
              {grouped.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-sm text-gray-400 italic">
                    Ingen rom registrert ennå. Legg til rom i BRA-siden.
                  </td>
                </tr>
              ) : (
                grouped.map(([etasje, rows]) => (
                  <EtasjeGruppe key={etasje} etasje={etasje} rows={rows} />
                ))
              )}
            </tbody>
            {totBRA > 0 && (
              <tfoot>
                <tr className="bg-gray-50 border-t-2 border-gray-300">
                  <td colSpan={3} className="px-4 py-2.5 text-xs font-bold text-gray-700">Totalt BRA</td>
                  <td className="px-4 py-2.5 text-sm font-bold text-right text-blue-700">{totBRA.toFixed(2)} m²</td>
                  <td colSpan={2} className="px-4 py-2.5 text-xs text-gray-400">
                    P-ROM {totPROM.toFixed(2)} + S-ROM {totSROM.toFixed(2)}
                  </td>
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      </div>
    </div>
  );
});
