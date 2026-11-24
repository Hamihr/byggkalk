import { memo, useMemo, useState } from 'react';
import { KPI } from '../../shared/components/ui/Card.jsx';
import { RoomTable } from './RoomTable.jsx';
import { calcBraForRows, roomGrossArea } from './utils/braCalc.js';
import { pf } from '../../shared/utils/pf.js';
import { ROM_I, ROM_B, ROM_E, ROM_KL, ROM_TBA, ETASJER } from '../../constants/roomTypes.js';

// ─── Etasje-fanestripe ───────────────────────────────────────────────────────
const T = {
  indigo:    '#777BCC',
  indigoSoft:'rgba(119,123,204,0.10)',
  indigoBd:  'rgba(119,123,204,0.35)',
  indigoT:   '#3e4790',
  dim:       '#5a5d7e',
  dim2:      '#6e7090',
  border:    'rgba(19,19,49,0.08)',
  borderMd:  'rgba(19,19,49,0.14)',
  text:      '#131331',
  bg:        '#fbfaf7',
};

function EtasjeTabs({ etasjer, active, onChange }) {
  if (etasjer.length < 2) return null;
  return (
    <div style={{
      display: 'flex', alignItems: 'center', gap: 4, flexWrap: 'wrap',
      padding: '10px 16px', background: 'white',
      borderRadius: 10, border: `1px solid ${T.border}`,
      boxShadow: '0 1px 4px -2px rgba(119,123,204,0.08)',
    }}>
      <span style={{ fontSize: 10, fontWeight: 600, color: T.dim2, letterSpacing: '0.1em', textTransform: 'uppercase', marginRight: 4 }}>
        Etasje:
      </span>
      {['Alle', ...etasjer].map(e => {
        const isActive = (e === 'Alle' && active === null) || active === e;
        return (
          <button
            key={e}
            onClick={() => onChange(e === 'Alle' ? null : e)}
            style={{
              padding: '4px 12px', borderRadius: 7, fontSize: 12, fontWeight: isActive ? 700 : 500,
              background: isActive ? T.indigo : 'transparent',
              color: isActive ? 'white' : T.dim,
              border: `1px solid ${isActive ? T.indigo : T.borderMd}`,
              cursor: 'pointer', transition: 'all 0.15s',
              outline: 'none',
            }}
            onFocus={e => e.currentTarget.style.boxShadow = `0 0 0 3px ${T.indigoBd}`}
            onBlur={e => e.currentTarget.style.boxShadow = 'none'}
          >
            {e}
          </button>
        );
      })}
    </div>
  );
}

export const BRAPage = memo(function BRAPage({
  rI, rB, rE, kl, tba,
  commitRI, commitRB, commitRE, commitKL, commitTBA,
  deleteRI, deleteRB, deleteRE, deleteKL, deleteTBA,
  addRI, addRB, addRE, addKL, addTBA,
}) {
  const [activeEtasje, setActiveEtasje] = useState(null);

  const totBRAi = useMemo(() => calcBraForRows(rI),  [rI]);
  const totBRAb = useMemo(() => calcBraForRows(rB),  [rB]);
  const totBRAe = useMemo(() => calcBraForRows(rE),  [rE]);
  const totKL   = useMemo(() => calcBraForRows(kl),  [kl]);
  const totTBA  = useMemo(() => [...(tba||[])].reduce((s,r)=>s+pf(r.l)*pf(r.b),0), [tba]);
  const totBRA  = totBRAi + totBRAb + totBRAe + totKL;

  const totPROM = useMemo(() => {
    const rows = [...(rI||[]), ...(rB||[])];
    return rows.filter(r => r.romKlasse === 'P-ROM').reduce((s,r) => s + calcBraForRows([r]), 0);
  }, [rI, rB]);

  const totSROM = totBRA - totPROM;

  const pROMFraI = useMemo(() =>
    (rI||[]).filter(r => r.romKlasse === 'P-ROM').reduce((s,r) => s + calcBraForRows([r]), 0),
  [rI]);

  const sROMInternt = useMemo(() =>
    (rI||[]).filter(r => r.romKlasse === 'S-ROM').reduce((s,r) => s + calcBraForRows([r]), 0),
  [rI]);

  const totBTA = useMemo(() => {
    const all = [...(rI||[]), ...(rB||[]), ...(rE||[]), ...(kl||[])];
    return all.reduce((s,r) => s + roomGrossArea(r), 0);
  }, [rI, rB, rE, kl]);

  // Finn alle etasjer som faktisk finnes i dataen (sortert etter ETASJER-rekkefølge)
  const bruktEtasjer = useMemo(() => {
    const allRooms = [...(rI||[]), ...(rB||[]), ...(rE||[])];
    const funnet = new Set(allRooms.map(r => r.etasje || ETASJER[0]));
    return ETASJER.filter(e => funnet.has(e));
  }, [rI, rB, rE]);

  // Filtrer rom basert på valgt etasje
  const filterEtasje = (arr) => {
    if (!activeEtasje) return arr || [];
    return (arr || []).filter(r => (r.etasje || ETASJER[0]) === activeEtasje);
  };

  // Ikke filtrer array-en (det unmounter komponenter og sletter lokal state).
  // Bruk heller activeEtasje-prop til RoomTable som skjuler rader med CSS.

  return (
    <div className="space-y-4 pb-8">
      <div>
        <h2 className="text-xl font-bold text-gray-900 mb-1">Bruksareal (BRA)</h2>
        <p className="text-sm text-gray-500">NS 3940 · Mål angis fra innside yttervegg</p>
      </div>

      {/* KPI-kort */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <KPI label="Total BRA" value={totBRA > 0 ? totBRA.toFixed(1) : ''} unit="m²" color="text-blue-600" />
        <KPI label="P-ROM" value={totPROM > 0 ? totPROM.toFixed(1) : ''} unit="m²" color="text-green-600" sub="Primærareal" />
        <KPI label="S-ROM" value={totSROM > 0 ? totSROM.toFixed(1) : ''} unit="m²" color="text-purple-600" sub="Sekundærareal" />
        <KPI label="BTA" value={totBTA > 0 ? totBTA.toFixed(1) : ''} unit="m²" color="text-gray-600" sub="Inkl. vegger" />
      </div>

      {/* P-ROM / S-ROM info */}
      {totBRA > 0 && (
        <div className="bg-blue-50 border border-blue-200 rounded-xl px-4 py-3 text-sm text-blue-800">
          <span className="font-semibold">Arealfordeling (NS 3940:2023): </span>
          BRA-i <strong>{totBRAi.toFixed(1)} m²</strong>{' '}
          <span className="text-blue-600">(P-ROM {pROMFraI.toFixed(1)} m² + S-ROM {sROMInternt.toFixed(1)} m²)</span>
          {totBRAe > 0 && <span> + BRA-e <strong>{totBRAe.toFixed(1)} m²</strong></span>}
          {totBRAb > 0 && <span> + BRA-b <strong>{totBRAb.toFixed(1)} m²</strong></span>}
          {totKL > 0 && <span> + Kjeller/Loft <strong>{totKL.toFixed(1)} m²</strong></span>}
          {' '}= <strong>{totBRA.toFixed(1)} m²</strong> Total BRA
        </div>
      )}

      {/* ── Etasjefaner ── */}
      <EtasjeTabs
        etasjer={bruktEtasjer}
        active={activeEtasje}
        onChange={setActiveEtasje}
      />

      {/* Etasje-info når filtrert */}
      {activeEtasje && (
        <div style={{
          display: 'flex', alignItems: 'center', gap: 8,
          padding: '8px 14px', borderRadius: 8,
          background: T.indigoSoft, border: `1px solid ${T.indigoBd}`,
          fontSize: 12, color: T.indigoT, fontWeight: 500,
        }}>
          <span className="material-icons" style={{ fontSize: 14 }}>filter_list</span>
          Viser kun <b style={{ marginLeft: 4 }}>{activeEtasje}</b>
          <button
            onClick={() => setActiveEtasje(null)}
            style={{ marginLeft: 'auto', background: 'none', border: 'none', cursor: 'pointer', color: T.indigoT, fontSize: 11, fontWeight: 600, padding: '2px 6px', borderRadius: 5 }}
          >
            Vis alle ×
          </button>
        </div>
      )}

      {/* Tabeller — sender alle rader + activeEtasje; skjuling skjer med CSS i RoomTable */}
      <RoomTable
        label="BRA-i — Innenfor boenheten"
        rows={rI} types={ROM_I}
        activeEtasje={activeEtasje}
        onCommit={commitRI} onDelete={deleteRI}
        onAdd={() => addRI(activeEtasje || undefined)}
        showHeight showFloor
        allowRomKlasseEdit={true}
        helpContent={
          <>
            <p className="font-semibold text-blue-700 mb-1">Huskeregler NS 3940 - BRA</p>
            <p><span className="font-semibold">Mål:</span> Tas fra innsiden av yttervegg.</p>
            <p><span className="font-semibold">Takhøyde:</span> Areal med takhøyde under 1,90 m medregnes kun 0,60 m utenfor 1,90 m-linjen.</p>
            <p><span className="font-semibold">Sjakter og trapper:</span> Åpninger for trapper og sjakter trekkes fra i hver etasje.</p>
            <p><span className="font-semibold">Kjellerrom:</span> Rommet må ha gjennomsnittlig takhøyde på min. 1,9 m for å være måleverdig.</p>
            <p><span className="font-semibold">P-ROM / S-ROM:</span> Kun redigerbart i BRA-i - sett riktig klasse per rom.</p>
          </>
        }
      />

      <RoomTable
        label="BRA-b — Innglassede balkonger og terrasser"
        rows={rB} types={ROM_B}
        activeEtasje={activeEtasje}
        onCommit={commitRB} onDelete={deleteRB}
        onAdd={() => addRB(activeEtasje || undefined)}
        showHeight={false} showFloor
        allowRomKlasseEdit={false} fixedRomKlasse="S-ROM"
      />

      <RoomTable
        label="BRA-e — Eksternt bruksareal (boder o.l.)"
        rows={rE} types={ROM_E}
        activeEtasje={activeEtasje}
        onCommit={commitRE} onDelete={deleteRE}
        onAdd={() => addRE(activeEtasje || undefined)}
        showHeight={false} showFloor
        allowRomKlasseEdit={false} fixedRomKlasse="S-ROM"
      />

      <RoomTable
        label="Kjeller og Loft — Tekniske arealer og boder"
        rows={kl} types={ROM_KL}
        onCommit={commitKL} onDelete={deleteKL} onAdd={addKL}
        showHeight showFloor={false}
        allowRomKlasseEdit={false} fixedRomKlasse="S-ROM"
      />

      <RoomTable
        label="TBA — Terrasse- og balkongareal (oppgis separat)"
        rows={tba} types={ROM_TBA}
        onCommit={commitTBA} onDelete={deleteTBA} onAdd={addTBA}
        showHeight={false} showFloor={false}
        allowRomKlasseEdit={false} fixedRomKlasse="TBA"
      />

      {totTBA > 0 && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl px-4 py-3 text-sm text-amber-800">
          <span className="font-semibold">TBA: {totTBA.toFixed(1)} m²</span>
          {' '}- Terrasse- og balkongareal inngår ikke i BRA, men oppgis separat ved salg og taksering (NS 3940:2023).
        </div>
      )}
    </div>
  );
});
