import * as XLSX from 'xlsx';
import { roomBraNet, roomGrossArea } from '../../bra/utils/braCalc.js';
import { byaBYA } from '../../bya/utils/byaCalc.js';
import { pf } from '../../../shared/utils/pf.js';

/**
 * Eksporterer beregningsdata til Excel (.xlsx) med 3 ark.
 * Ark 1: Romoversikt (alle rom med P-ROM/S-ROM)
 * Ark 2: BYA-oversikt
 * Ark 3: Oppsummering
 *
 * FIX: P1-2 / Avvik 5:
 * - P-ROM beregnes nå korrekt med romKlasse === 'P-ROM'-filter (ikke totBRAi)
 * - Alle arealer er avrundet til 1 desimal (NS 3940 §6.2)
 * - Kolonner på norsk, tallkolonner formatert som Excel-tall
 */
export function generateExcel({
  prosjekt,
  totBRA, totBRAb, totBRAe, totKL, totTBA,
  totBYA, parkBYA, totalBYA,
  totBTA,
  tomteAreal,
  rI, rB, rE, kl, tba, bya,
  parkering,
}) {
  const wb = XLSX.utils.book_new();

  // FIX: P1-2 — P-ROM summert korrekt fra romKlasse, ikke fra totBRAi
  const totPROM = [...(rI||[]), ...(rB||[])]
    .filter(r => r.romKlasse === 'P-ROM')
    .reduce((s, r) => s + roomBraNet(r), 0);
  const totBRAiReal = [...(rI||[])].reduce((s, r) => s + roomBraNet(r), 0);
  const totBRAbReal = [...(rB||[])].reduce((s, r) => s + roomBraNet(r), 0);
  const totBRAeReal = [...(rE||[])].reduce((s, r) => s + roomBraNet(r), 0);
  const pROMFraI    = [...(rI||[])].filter(r => r.romKlasse === 'P-ROM').reduce((s,r) => s + roomBraNet(r), 0);
  const sROMInternt = totBRAiReal - pROMFraI;
  const totBRATotal = totBRAiReal + totBRAbReal + pf(totBRAe) + pf(totKL);
  const totSROM = totBRATotal - totPROM;

  // FIX: Avvik 5 — 1 desimal per NS 3940 §6.2. Bruker + for Excel-tall (ikke streng).
  const d1 = (n) => typeof n === 'number' && !isNaN(n) ? +n.toFixed(1) : '';

  // ─── Ark 1: Romoversikt ───────────────────────────────────────────────────
  const romHeader = [
    'Kategori', 'Etasje', 'Romtype', 'Arealklasse',
    'Lengde (m)', 'Bredde (m)', 'BRA (m²)', 'BTA (m²)',
  ];
  const romData = [romHeader];

  const leggTilRom = (rader, kat) => {
    (rader || []).forEach(r => {
      const bra = roomBraNet(r);
      const bta = roomGrossArea(r);
      romData.push([
        kat,
        r.etasje || '1. etasje',
        r.type || '',
        r.romKlasse || '',
        d1(pf(r.l)),
        d1(pf(r.b)),
        d1(bra),
        d1(bta),
      ]);
    });
  };

  leggTilRom(rI,  'BRA-i');
  leggTilRom(rB,  'BRA-b');
  leggTilRom(rE,  'BRA-e');
  leggTilRom(kl,  'Kjeller/Loft');
  leggTilRom(tba, 'TBA');

  // Subtotaler per kategori
  const subtotals = [
    ['', '', '', 'SUM BRA-i',       '', '', d1(totBRAiReal), ''],
    ['', '', '', 'SUM BRA-b',       '', '', d1(totBRAbReal), ''],
    ['', '', '', 'SUM BRA-e',       '', '', d1(pf(totBRAe)), ''],
    ['', '', '', 'SUM Kjeller/Loft','', '', d1(pf(totKL)), ''],
    ['', '', '', 'SUM TBA',         '', '', d1(pf(totTBA)), ''],
    ['', '', '', 'TOTAL BRA',       '', '', d1(totBRATotal), d1(pf(totBTA))],
    ['', '', '', 'herav P-ROM',     '', '', d1(totPROM), ''],
    ['', '', '', 'herav S-ROM',     '', '', d1(totSROM), ''],
  ];
  romData.push([], ...subtotals);

  const ws1 = XLSX.utils.aoa_to_sheet(romData);

  // Kolonnebr edder
  ws1['!cols'] = [14, 14, 20, 16, 12, 12, 12, 12].map(w => ({ wch: w }));

  // Fet skrift på header-rad
  const headerRange = XLSX.utils.decode_range(ws1['!ref']);
  for (let C = headerRange.s.c; C <= headerRange.e.c; C++) {
    const cell = ws1[XLSX.utils.encode_cell({ r: 0, c: C })];
    if (cell) cell.s = { font: { bold: true } };
  }

  XLSX.utils.book_append_sheet(wb, ws1, 'Romoversikt');

  // ─── Ark 2: BYA-oversikt ──────────────────────────────────────────────────
  const byaHeader = ['Type / Tiltak', 'Lengde (m)', 'Bredde (m)', 'BYA (m²)', 'Faktor'];
  const byaData = [byaHeader];

  (bya || []).forEach(r => {
    const { bya: b } = byaBYA(r.l, r.b);
    byaData.push([r.type || '', d1(pf(r.l)), d1(pf(r.b)), d1(b), 1.0]);
  });

  const n = v => Math.max(0, Math.round(pf(v)));
  if (n(parkering?.stdUte))     byaData.push([`Utendørs parkering (${n(parkering.stdUte)} pl.)`,  '', '', d1(n(parkering.stdUte)  * 18), 1.0]);
  if (n(parkering?.stdGarasje)) byaData.push([`Garasjeplass (${n(parkering.stdGarasje)} pl.)`,     '', '', d1(n(parkering.stdGarasje) * 25), 1.0]);
  if (n(parkering?.hc))         byaData.push([`HC-plass (${n(parkering.hc)} pl.)`,                 '', '', d1(n(parkering.hc) * 27), 1.0]);
  if (n(parkering?.sykkel))     byaData.push([`Sykkelplass (${n(parkering.sykkel)} pl.)`,           '', '', d1(n(parkering.sykkel) * 2), 1.0]);

  byaData.push([], ['', '', 'TOTALT BYA', d1(totalBYA), '']);

  const ws2 = XLSX.utils.aoa_to_sheet(byaData);
  ws2['!cols'] = [30, 12, 12, 14, 10].map(w => ({ wch: w }));
  XLSX.utils.book_append_sheet(wb, ws2, 'BYA-oversikt');

  // ─── Ark 3: Oppsummering ──────────────────────────────────────────────────
  const ta = pf(tomteAreal);
  const pctBYA = ta > 0 ? +((totalBYA / ta) * 100).toFixed(1) : '';

  const summaryData = [
    ['N\u00f8kkeltall',                    'Verdi',           'Enhet',   'Merknad'],
    ['Total BRA',                           d1(totBRATotal),   'm\u00b2', 'BRA-i + BRA-e + BRA-b (NS 3940:2023)'],
    ['BRA-i (internt bruksareal)',          d1(totBRAiReal),   'm\u00b2', 'Alle rom innenfor boenheten'],
    ['  herav P-ROM',                       d1(pROMFraI),      'm\u00b2', 'Prim\u00e6rareal (NS 3940 Tillegg A)'],
    ['  herav S-ROM (internt)',             d1(sROMInternt),   'm\u00b2', 'Sekund\u00e6rareal innenfor boenheten'],
    ['BRA-e (eksternt bruksareal)',         d1(totBRAeReal),   'm\u00b2', 'Boder og arealer utenfor boenheten'],
    ['BRA-b (innglasset balkong)',          d1(totBRAbReal),   'm\u00b2', 'Innglassede balkonger og terrasser'],
    ['TBA (terrasse/balkong)',              d1(pf(totTBA)),    'm\u00b2', 'Oppgis separat \u2014 inng\u00e5r ikke i BRA'],
    ['BTA (brutto total)',                  d1(pf(totBTA)),    'm\u00b2', 'Inkluderer veggtykkelser'],
    ['BYA (bygning, ekskl. parkering)',     d1(pf(totBYA)),    'm\u00b2', ''],
    ['Parkerings-BYA',                      d1(pf(parkBYA)),   'm\u00b2', ''],
    ['Total BYA (inkl. parkering)',         d1(totalBYA),      'm\u00b2', ''],
    ['Tomteareal',                          ta > 0 ? ta : '',  'm\u00b2', ''],
    ['%-BYA',                               pctBYA,             '%',      '(Total BYA / Tomteareal) \u00d7 100'],
    [],
    ['Prosjekt',   prosjekt || '',                              '',       ''],
    ['Eksportert', new Date().toLocaleDateString('nb-NO'),      '',       'ByggKalk Pro \u00b7 NS 3940:2023 \u00b7 TEK17'],
  ];

  const ws3 = XLSX.utils.aoa_to_sheet(summaryData);
  ws3['!cols'] = [32, 14, 8, 36].map(w => ({ wch: w }));
  XLSX.utils.book_append_sheet(wb, ws3, 'Oppsummering');

  // ─── Last ned ─────────────────────────────────────────────────────────────
  const name = prosjekt ? prosjekt.replace(/\s+/g, '-').toLowerCase() : 'rapport';
  const date = new Date().toISOString().slice(0, 10);
  XLSX.writeFile(wb, `byggkalk-${name}-${date}.xlsx`);
}
