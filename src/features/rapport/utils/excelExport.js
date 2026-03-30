import * as XLSX from 'xlsx';
import { roomBraNet } from '../../bra/utils/braCalc.js';
import { byaBYA } from '../../bya/utils/byaCalc.js';
import { pf } from '../../../shared/utils/pf.js';
import { calcParkBYA } from '../../../constants/norms.js';

/**
 * Eksporterer beregningsdata til Excel (.xlsx) med 3 ark.
 * Ark 1: Romoversikt (alle rom med P-ROM/S-ROM)
 * Ark 2: BYA-oversikt
 * Ark 3: Oppsummering
 */
export function generateExcel({
  prosjekt,
  totBRA, totBRAi, totBRAb, totBRAe, totKL, totTBA,
  totBYA, parkBYA, totalBYA,
  totBTA,
  tomteAreal,
  rI, rB, rE, kl, tba, bya,
  parkering,
}) {
  const wb = XLSX.utils.book_new();

  // ─── Ark 1: Romoversikt ───────────────────────────────────────────────
  const braHeader = ['Kategori', 'Etasje', 'Romtype', 'Arealklasse', 'L (m)', 'B (m)', 'BRA (m²)', 'BTA (m²)'];
  const braData = [braHeader];

  const addRows = (rows, kat) => {
    (rows || []).forEach(r => {
      braData.push([
        kat,
        r.etasje || '1. etasje',
        r.type || '—',
        r.romKlasse || '—',
        pf(r.l),
        pf(r.b),
        +roomBraNet(r).toFixed(2),
        +(roomBraNet(r) + 0).toFixed(2), // BRA ≈ BTA for enkle rom
      ]);
    });
  };

  addRows(rI,  'BRA-i');
  addRows(rB,  'BRA-b');
  addRows(rE,  'BRA-e');
  addRows(kl,  'Kjeller/Loft');
  addRows(tba, 'TBA');

  const ws1 = XLSX.utils.aoa_to_sheet(braData);
  ws1['!cols'] = [14,14,18,14,8,8,10,10].map(w => ({ wch: w }));
  XLSX.utils.book_append_sheet(wb, ws1, 'Romoversikt');

  // ─── Ark 2: BYA-oversikt ─────────────────────────────────────────────
  const byaHeader = ['Type', 'L (m)', 'B (m)', 'BYA (m²)', 'Faktor'];
  const byaData = [byaHeader];

  (bya || []).forEach(r => {
    const { bya: b } = byaBYA(r.l, r.b);
    byaData.push([r.type || '—', pf(r.l), pf(r.b), +b.toFixed(2), 1.0]);
  });

  const n = v => Math.max(0, Math.round(pf(v)));
  if (n(parkering?.stdUte))     byaData.push([`Utendørs parkering (${n(parkering.stdUte)} pl.)`, '', '', +(n(parkering.stdUte)*18).toFixed(2), 1.0]);
  if (n(parkering?.stdGarasje)) byaData.push([`Garasjeplass (${n(parkering.stdGarasje)} pl.)`,   '', '', +(n(parkering.stdGarasje)*25).toFixed(2), 1.0]);
  if (n(parkering?.hc))         byaData.push([`HC-plass (${n(parkering.hc)} pl.)`,                '', '', +(n(parkering.hc)*27).toFixed(2), 1.0]);
  if (n(parkering?.sykkel))     byaData.push([`Sykkelplass (${n(parkering.sykkel)} pl.)`,         '', '', +(n(parkering.sykkel)*2).toFixed(2), 1.0]);

  byaData.push(['', '', 'TOTALT BYA', +totalBYA.toFixed(2), '']);

  const ws2 = XLSX.utils.aoa_to_sheet(byaData);
  ws2['!cols'] = [28,8,8,12,10].map(w => ({ wch: w }));
  XLSX.utils.book_append_sheet(wb, ws2, 'BYA-oversikt');

  // ─── Ark 3: Oppsummering ─────────────────────────────────────────────
  const pctBYA = tomteAreal > 0 ? +((totalBYA / pf(tomteAreal)) * 100).toFixed(1) : null;
  const summaryData = [
    ['Nøkkeltall', 'Verdi', 'Enhet'],
    ['Total BRA', +totBRA.toFixed(2), 'm²'],
    ['P-ROM (primærareal)', +totBRAi.toFixed(2), 'm²'],
    ['S-ROM (sekundærareal)', +(totBRAe + totKL + totBRAb).toFixed(2), 'm²'],
    ['TBA (terrasse/balkong)', +totTBA.toFixed(2), 'm²'],
    ['BTA (brutto total)', +totBTA.toFixed(2), 'm²'],
    ['BYA (ekskl. parkering)', +totBYA.toFixed(2), 'm²'],
    ['Parkerings-BYA', +parkBYA.toFixed(2), 'm²'],
    ['Total BYA (inkl. parkering)', +totalBYA.toFixed(2), 'm²'],
    ['Tomteareal', pf(tomteAreal) || '—', 'm²'],
    ['%-BYA', pctBYA ?? '—', '%'],
    ['Prosjekt', prosjekt || '—', ''],
    ['Eksportert', new Date().toLocaleDateString('nb-NO'), ''],
  ];

  const ws3 = XLSX.utils.aoa_to_sheet(summaryData);
  ws3['!cols'] = [30, 15, 8].map(w => ({ wch: w }));
  XLSX.utils.book_append_sheet(wb, ws3, 'Oppsummering');

  // ─── Last ned ──────────────────────────────────────────────────────────
  const name = prosjekt ? prosjekt.replace(/\s+/g, '-').toLowerCase() : 'rapport';
  const date = new Date().toISOString().slice(0, 10);
  XLSX.writeFile(wb, `byggkalk-${name}-${date}.xlsx`);
}
