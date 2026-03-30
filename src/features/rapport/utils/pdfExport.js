import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { roomBraNet, roomGrossArea, outerWallSummary } from '../../bra/utils/braCalc.js';
import { byaBYA } from '../../bya/utils/byaCalc.js';
import { pf } from '../../../shared/utils/pf.js';
import { calcParkBYA, minNaboavstand, PARK_SURFACE_M2, PARK_GARAGE_M2, PARK_HC_M2 } from '../../../constants/norms.js';

const fmt = (n, d = 2) => (typeof n === 'number' && !isNaN(n) ? n.toFixed(d) : '');
const fmtM2 = n => { const v = fmt(n); return v ? `${v} m²` : ''; };

/** Kun stue og soverom vises med klar tekst i PDF */
const erSynligRomtype = (type = '') => {
  const t = (type || '').trim().toLowerCase();
  return t === 'stue' || t === 'soverom';
};
const pdfRomtype = (type) => erSynligRomtype(type) ? (type || '') : '---';

/**
 * Genererer en profesjonell, søkbar PDF-rapport.
 * Bruker jsPDF + jspdf-autotable (ingen html2canvas/skjermdump).
 */
export async function generatePDF({
  prosjekt, adresse, tiltakshaver,
  totBRA, totBRAi, totBRAb, totBRAe, totKL, totTBA,
  totBYA, parkBYA, totalBYA,
  totBTA, totKVA,
  ugrad, ugOk, ugMaksN,
  ugMaks,
  tomteAreal,
  rI, rB, rE, kl, tba, bya,
  parkering,
  gesims,
}) {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageW  = doc.internal.pageSize.getWidth();
  const margin = 15;
  const contentW = pageW - margin * 2;
  let y = margin;

  const addPage = () => { doc.addPage(); y = margin; };
  const checkSpace = (need) => { if (y + need > 270) addPage(); };

  // ─── Overskrift ─────────────────────────────────────────────────────────
  doc.setFillColor(37, 99, 235);
  doc.rect(0, 0, pageW, 32, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(18);
  doc.setFont('helvetica', 'bold');
  doc.text('ByggKalk Pro', margin, 13);
  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.text('Arealberegningsrapport · NS 3940 / TEK17', margin, 21);
  doc.text(`Dato: ${new Date().toLocaleDateString('nb-NO')}`, pageW - margin, 21, { align: 'right' });
  y = 40;

  // ─── Prosjektinfo ───────────────────────────────────────────────────────
  doc.setTextColor(30, 30, 30);
  if (prosjekt || adresse || tiltakshaver) {
    doc.setFontSize(9);
    doc.setFont('helvetica', 'normal');
    if (prosjekt)     { doc.text(`Prosjekt: ${prosjekt}`, margin, y); y += 5; }
    if (adresse)      { doc.text(`Adresse: ${adresse}`, margin, y); y += 5; }
    if (tiltakshaver) { doc.text(`Tiltakshaver: ${tiltakshaver}`, margin, y); y += 5; }
    y += 2;
  }
  // Alltid vis dato og generert av
  doc.setFontSize(8);
  doc.setFont('helvetica', 'italic');
  doc.setTextColor(120, 120, 120);
  doc.text(`Generert av: Hamim Ihrari - Byggfagstudent ved Fagskolen i Oslo`, margin, y); y += 4;
  doc.text(`hamimihrari@gmail.com`, margin, y); y += 6;
  doc.setTextColor(30, 30, 30);

  // ─── Nøkkeltall ─────────────────────────────────────────────────────────
  doc.setFontSize(11);
  doc.setFont('helvetica', 'bold');
  doc.text('Nøkkeltall', margin, y);
  y += 5;

  const kpiDataAll = [
    ['Total BRA',  fmtM2(totBRA),  'P-ROM + S-ROM'],
    ['P-ROM',      fmtM2(totBRAi), 'Primaeareal'],
    ['S-ROM',      fmtM2(totBRAe + totKL + totBRAb), 'Sekundaerareal'],
    totTBA > 0 ? ['TBA', fmtM2(totTBA), 'Terrasse/balkong areal'] : null,
    ['BTA',        fmtM2(totBTA),  'Bruttoareal (inkl. vegger)'],
    ['BYA',        fmtM2(totalBYA),'Bebygd areal inkl. parkering'],
    tomteAreal > 0 ? ['%-BYA', `${((totalBYA/tomteAreal)*100).toFixed(1)} %`, 'Utnyttelsesgrad'] : null,
  ].filter(Boolean);
  const kpiData = kpiDataAll;

  autoTable(doc, {
    startY: y,
    head: [['Nøkkeltall', 'Verdi', 'Merknad']],
    body: kpiData,
    margin: { left: margin, right: margin },
    headStyles:  { fillColor: [37, 99, 235], textColor: 255, fontStyle: 'bold', fontSize: 9 },
    bodyStyles:  { fontSize: 9 },
    alternateRowStyles: { fillColor: [245, 247, 250] },
    columnStyles: { 0: { fontStyle: 'bold', cellWidth: 40 }, 1: { cellWidth: 35 }, 2: { cellWidth: 'auto' } },
  });
  y = doc.lastAutoTable.finalY + 8;

  // ─── Romoversikt tabell (BRA-i) ─────────────────────────────────────────
  checkSpace(15);
  doc.setFontSize(11);
  doc.setFont('helvetica', 'bold');
  doc.text('Romoversikt — BRA-i (Primær- og sekundærareal)', margin, y);
  y += 5;

  const braRows = (rI || []).map(r => [
    r.etasje || '1. etasje',
    pdfRomtype(r.type),
    r.romKlasse || 'P-ROM',
    `${pf(r.l).toFixed(2)} × ${pf(r.b).toFixed(2)}`,
    fmtM2(roomBraNet(r)),
    outerWallSummary(r),
  ]);

  if (braRows.length > 0) {
    autoTable(doc, {
      startY: y,
      head: [['Etasje', 'Romtype', 'Klasse', 'Mål (m)', 'BRA-i', 'Yttervegger']],
      body: braRows,
      margin: { left: margin, right: margin },
      headStyles:  { fillColor: [37, 99, 235], textColor: 255, fontStyle: 'bold', fontSize: 8 },
      bodyStyles:  { fontSize: 8 },
      alternateRowStyles: { fillColor: [245, 247, 250] },
      columnStyles: { 2: { cellWidth: 18 }, 4: { cellWidth: 20, fontStyle: 'bold' } },
    });
    y = doc.lastAutoTable.finalY + 6;
  } else {
    doc.setFontSize(9); doc.setFont('helvetica', 'italic');
    doc.text('Ingen BRA-i rom registrert.', margin, y); y += 8;
  }

  // BRA-b, BRA-e, Kjeller/Loft, TBA som enkle tabeller
  const extraSections = [
    { label: 'BRA-b — Innglassede balkonger/terrasser', rows: rB, klasse: 'P-ROM' },
    { label: 'BRA-e — Eksternt bruksareal (boder o.l.)', rows: rE, klasse: 'S-ROM' },
    { label: 'Kjeller og Loft', rows: kl, klasse: 'S-ROM' },
    { label: 'TBA — Terrasse- og balkongareal', rows: tba, klasse: 'TBA' },
  ];

  for (const sec of extraSections) {
    if (!sec.rows || sec.rows.length === 0) continue;
    checkSpace(15);
    doc.setFontSize(10); doc.setFont('helvetica', 'bold');
    doc.text(sec.label, margin, y); y += 4;

    const rows = sec.rows.map(r => [
      r.etasje || '1. etasje',
      pdfRomtype(r.type),
      sec.klasse,
      `${pf(r.l).toFixed(2)} × ${pf(r.b).toFixed(2)}`,
      fmtM2(roomBraNet(r)),
    ]);

    autoTable(doc, {
      startY: y,
      head: [['Etasje', 'Romtype', 'Klasse', 'Mål (m)', 'Areal']],
      body: rows,
      margin: { left: margin, right: margin },
      headStyles: { fillColor: [59, 130, 246], textColor: 255, fontSize: 8 },
      bodyStyles: { fontSize: 8 },
      alternateRowStyles: { fillColor: [245, 247, 250] },
    });
    y = doc.lastAutoTable.finalY + 6;
  }

  // ─── BYA-oversikt (kun hvis data finnes) ────────────────────────────────
  const byaTableRows = (bya || []).map(r => {
    const { bya: b } = byaBYA(r.l, r.b);
    return [r.type || '', `${pf(r.l).toFixed(2)} x ${pf(r.b).toFixed(2)}`, fmtM2(b), '100 %'];
  });

  const pkRows = [];
  const n = v => Math.max(0, Math.round(pf(v)));
  if (n(parkering?.stdUte))     pkRows.push([`Utendors parkering (${n(parkering.stdUte)} pl.)`, `18 m2/pl.`, fmtM2(n(parkering.stdUte)*PARK_SURFACE_M2), '100 %']);
  if (n(parkering?.stdGarasje)) pkRows.push([`Garasjeplass (${n(parkering.stdGarasje)} pl.)`,   `25 m2/pl.`, fmtM2(n(parkering.stdGarasje)*PARK_GARAGE_M2), '100 %']);
  if (n(parkering?.hc))         pkRows.push([`HC-plass (${n(parkering.hc)} pl.)`,                `27 m2/pl.`, fmtM2(n(parkering.hc)*PARK_HC_M2), '100 %']);

  if (byaTableRows.length > 0 || pkRows.length > 0) {
    checkSpace(15);
    doc.setFontSize(11); doc.setFont('helvetica', 'bold');
    doc.text('BYA - Bebygd areal', margin, y); y += 5;
    autoTable(doc, {
      startY: y,
      head: [['Tiltak/type', 'Dimensjoner', 'BYA', 'Faktor']],
      body: [...byaTableRows, ...pkRows],
      foot: [['', 'Totalt BYA', fmtM2(totalBYA), '']],
      margin: { left: margin, right: margin },
      headStyles: { fillColor: [245, 158, 11], textColor: 255, fontStyle: 'bold', fontSize: 8 },
      footStyles: { fillColor: [254, 243, 199], fontStyle: 'bold', fontSize: 8 },
      bodyStyles: { fontSize: 8 },
      alternateRowStyles: { fillColor: [255, 251, 235] },
    });
    y = doc.lastAutoTable.finalY + 6;
  }

  // ─── Naboavstand ────────────────────────────────────────────────────────
  if (gesims && pf(gesims) > 0) {
    checkSpace(20);
    const g = pf(gesims);
    const krav = minNaboavstand(g);
    doc.setFontSize(10); doc.setFont('helvetica', 'bold');
    doc.text('Naboavstand (pbl §29-4)', margin, y); y += 5;

    autoTable(doc, {
      startY: y,
      head: [['Parameter', 'Verdi', 'Regel']],
      body: [
        ['Gesimshøyde', `${g.toFixed(2)} m`, 'Oppgitt'],
        ['Halvparten av gesims', `${(g/2).toFixed(2)} m`, ''],
        ['Absolutt minimum', '4,00 m', 'pbl §29-4'],
        ['Lovpålagt minsteavstand', `${krav.toFixed(2)} m`, 'maks(4,0; H/2)'],
      ],
      margin: { left: margin, right: margin },
      headStyles: { fillColor: [239, 68, 68], textColor: 255, fontStyle: 'bold', fontSize: 8 },
      bodyStyles: { fontSize: 8 },
      alternateRowStyles: { fillColor: [254, 242, 242] },
    });
    y = doc.lastAutoTable.finalY + 6;
  }

  // ─── Oppsummering utnyttelse ────────────────────────────────────────────
  checkSpace(30);
  doc.setFontSize(11); doc.setFont('helvetica', 'bold');
  doc.text('Oppsummering — Utnyttelsesgrad', margin, y); y += 5;

  const ta = pf(tomteAreal);
  const pctBYA = ta > 0 ? (totalBYA / ta) * 100 : null;
  const ugMaksN2 = pf(ugMaks);

  const summaryRows = [
    ta > 0           ? ['Tomteareal',                    `${ta.toFixed(0)} m2`,          ''] : null,
    ugMaksN2 > 0     ? ['Maksimum tillatt utnyttelse',   `${ugMaksN2.toFixed(1)} %`,     'Fra reguleringsplan'] : null,
    pctBYA !== null  ? ['Faktisk utnyttelsesgrad (%-BYA)', `${pctBYA.toFixed(1)} %`,     'Total BYA / Tomteareal x 100'] : null,
  ].filter(Boolean);

  if (summaryRows.length > 0) {
    autoTable(doc, {
      startY: y,
      head: [['Parameter', 'Verdi', 'Merknad']],
      body: summaryRows,
      margin: { left: margin, right: margin },
      headStyles: { fillColor: [16, 185, 129], textColor: 255, fontStyle: 'bold', fontSize: 9 },
      bodyStyles: { fontSize: 9 },
      alternateRowStyles: { fillColor: [236, 253, 245] },
      columnStyles: { 0: { fontStyle: 'bold', cellWidth: 75 }, 1: { cellWidth: 35 }, 2: { cellWidth: 'auto' } },
    });
    y = doc.lastAutoTable.finalY + 6;
  }

  // ─── Sidenumre ──────────────────────────────────────────────────────────
  const pageCount = doc.internal.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setFontSize(8);
    doc.setTextColor(150);
    doc.text(`Side ${i} av ${pageCount}`, pageW - margin, 290, { align: 'right' });
    doc.text('ByggKalk Pro · NS 3940 / TEK17', margin, 290);
  }

  // ─── Lagre ──────────────────────────────────────────────────────────────
  const name = prosjekt ? prosjekt.replace(/\s+/g, '-').toLowerCase() : 'rapport';
  const date = new Date().toISOString().slice(0, 10);
  doc.save(`byggkalk-${name}-${date}.pdf`);
}
