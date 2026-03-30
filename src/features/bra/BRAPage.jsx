import { memo, useMemo } from 'react';
import { KPI } from '../../shared/components/ui/Card.jsx';
import { RoomTable } from './RoomTable.jsx';
import { calcBraForRows, roomGrossArea } from './utils/braCalc.js';
import { pf } from '../../shared/utils/pf.js';
import { ROM_I, ROM_B, ROM_E, ROM_KL, ROM_TBA } from '../../constants/roomTypes.js';

export const BRAPage = memo(function BRAPage({
  rI, rB, rE, kl, tba,
  commitRI, commitRB, commitRE, commitKL, commitTBA,
  deleteRI, deleteRB, deleteRE, deleteKL, deleteTBA,
  addRI, addRB, addRE, addKL, addTBA,
}) {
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

  const totBTA = useMemo(() => {
    const all = [...(rI||[]), ...(rB||[]), ...(rE||[]), ...(kl||[])];
    return all.reduce((s,r) => s + roomGrossArea(r), 0);
  }, [rI, rB, rE, kl]);

  return (
    <div className="space-y-5 pb-8">
      <div>
        <h2 className="text-xl font-bold text-gray-900 mb-1">Bruksareal (BRA)</h2>
        <p className="text-sm text-gray-500">NS 3940 · Mål angis fra innside yttervegg</p>
      </div>

      {/* KPI-kort */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <KPI label="Total BRA" value={totBRA > 0 ? totBRA.toFixed(2) : ''} unit="m²" color="text-blue-600" />
        <KPI label="P-ROM" value={totPROM > 0 ? totPROM.toFixed(2) : ''} unit="m²" color="text-green-600" sub="Primærareal" />
        <KPI label="S-ROM" value={totSROM > 0 ? totSROM.toFixed(2) : ''} unit="m²" color="text-purple-600" sub="Sekundærareal" />
        <KPI label="BTA" value={totBTA > 0 ? totBTA.toFixed(2) : ''} unit="m²" color="text-gray-600" sub="Inkl. vegger" />
      </div>

      {/* P-ROM / S-ROM info */}
      {totBRA > 0 && (
        <div className="bg-blue-50 border border-blue-200 rounded-xl px-4 py-3 text-sm text-blue-800">
          <span className="font-semibold">Arealfordeling: </span>
          P-ROM {totPROM.toFixed(2)} m² + S-ROM {totSROM.toFixed(2)} m² = {totBRA.toFixed(2)} m² BRA totalt
        </div>
      )}

      {/* Tabeller */}
      <RoomTable
        label="BRA-i — Innenfor boenheten"
        rows={rI} types={ROM_I}
        onCommit={commitRI} onDelete={deleteRI} onAdd={addRI}
        showHeight showFloor
        allowRomKlasseEdit={true}
        helpContent={
          <>
            <p className="font-semibold text-blue-700 mb-1">Huskeregler NS 3940 - BRA</p>
            <p><span className="font-semibold">Mål:</span> Tas fra innsiden av yttervegg.</p>
            <p><span className="font-semibold">Takhøyde:</span> Areal med takhøyde under 1,90 m medregnes kun 0,60 m utenfor 1,90 m-linjen.</p>
            <p><span className="font-semibold">Sjakter og trapper:</span> Åpninger for trapper og sjakter trekkes fra i hver etasje.</p>
            <p><span className="font-semibold">Kjellerrom:</span> Rommet må ha gjennomsnittlig takhøyde på min. 1,9 m for å være måleverdig. For P-ROM må rommet i tillegg oppfylle krav til dagslys og ventilasjon (TEK17).</p>
            <p><span className="font-semibold">P-ROM / S-ROM:</span> Kun redigerbart i BRA-i - sett riktig klasse per rom.</p>
          </>
        }
      />

      <RoomTable
        label="BRA-b — Innglassede balkonger og terrasser"
        rows={rB} types={ROM_B}
        onCommit={commitRB} onDelete={deleteRB} onAdd={addRB}
        showHeight={false} showFloor
        allowRomKlasseEdit={false} fixedRomKlasse="S-ROM"
      />

      <RoomTable
        label="BRA-e — Eksternt bruksareal (boder o.l.)"
        rows={rE} types={ROM_E}
        onCommit={commitRE} onDelete={deleteRE} onAdd={addRE}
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
          <span className="font-semibold">TBA: {totTBA.toFixed(2)} m²</span>
          {' '}- Terrasse- og balkongareal inngår ikke i BRA, men oppgis separat ved salg og taksering (NS 3940:2023).
        </div>
      )}
    </div>
  );
});
