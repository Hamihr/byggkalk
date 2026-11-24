import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { roomBraNet, roomGrossArea, calcSkraatakMålbarBredde, slopeCalcAngle } from '../../bra/utils/braCalc.js';
import { byaBYA } from '../../bya/utils/byaCalc.js';
import { pf } from '../../../shared/utils/pf.js';
import { sanitertType } from '../../../shared/utils/sanitize.js';
import { calcParkBYA, minNaboavstand, PARK_SURFACE_M2, PARK_GARAGE_M2, PARK_HC_M2, PARK_SYKKEL_M2 } from '../../../constants/norms.js';

// FIX: Avvik 5 — NS 3940 §6.2 krever 1 desimal for arealer
const fmt = (n, d = 1) => (typeof n === 'number' && !isNaN(n) ? n.toFixed(d) : '');
const fmtM2 = n => { const v = fmt(n); return v ? `${v} m\u00b2` : ''; };

// PDF-spesifikk veggvisning: kun yttervegger med oppgitt tykkelse, ingen feilmeldinger
function pdfVeggsammendrag(row) {
  const walls = Array.isArray(row?.walls) ? row.walls : [];
  const deler = walls
    .filter(w => w.type === 'Yttervegg')
    .map(w => {
      const t = parseFloat(w?.thickness);
      return isFinite(t) && t > 0 ? `${w.label || w.id}: ${t.toFixed(2)} m` : null;
    })
    .filter(Boolean);
  return deler.join(' \u00b7 ') || '';
}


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
  kjellerBYA,
  byaMode,
  gesims,
}) {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageW  = doc.internal.pageSize.getWidth();
  const margin = 15;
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
  doc.text('Arealberegningsrapport \u00b7 NS 3940 / TEK17', margin, 21);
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
  doc.setTextColor(30, 30, 30);

  // ─── Nøkkeltall ─────────────────────────────────────────────────────────
  // FIX: P1-2 — totPROM beregnes korrekt fra rI og rB med romKlasse-filter.
  const totPROM = [...(rI||[]), ...(rB||[])]
    .filter(r => r.romKlasse === 'P-ROM')
    .reduce((s, r) => s + roomBraNet(r), 0);
  const totSROM = (totBRA || 0) - totPROM;

  // NS 3940:2023 — oppdelt nøkkeltallstruktur
  // totBRAi, totBRAb, totBRAe er allerede sendt inn som parametere
  const totKLpdf    = (kl||[]).reduce((s,r) => s + roomBraNet(r), 0);
  const pROMFraI    = (rI||[]).filter(r => r.romKlasse === 'P-ROM').reduce((s,r) => s + roomBraNet(r), 0);
  const sROMInternt = (totBRAi || 0) - pROMFraI;
  // BRA-e i PDF inkluderer kjeller/loft (tekniske rom med ekstern/intern adkomst)
  // slik at Total BRA = BRA-i + BRA-e + BRA-b stemmer 100 %
  const braeVisPdf  = (totBRAe || 0) + totKLpdf;

  doc.setFontSize(11);
  doc.setFont('helvetica', 'bold');
  doc.text('N\u00f8kkeltall', margin, y);
  y += 5;

  const kpiDataAll = [
    ['Total BRA',                   fmtM2(totBRA),      'BRA-i + BRA-e + BRA-b'],
    ['BRA-i (internt bruksareal)',  fmtM2(totBRAi),     'Alle rom innenfor boenheten'],
    ['  herav P-ROM',               fmtM2(pROMFraI),    'Prim\u00e6rareal'],
    ['  S-ROM (internt)',           fmtM2(sROMInternt), 'Sekund\u00e6rareal innenfor boenheten'],
    ['BRA-e (eksternt bruksareal)', fmtM2(braeVisPdf),  'Boder, tekniske rom og kjeller/loft'],
    totKLpdf > 0 ? ['  herav Kjeller/Loft',    fmtM2(totKLpdf),    'Tekniske arealer og loft'] : null,
    ['BRA-b (innglasset balkong)',  fmtM2(totBRAb),     'Innglassede balkonger og terrasser'],
    totTBA > 0 ? ['TBA', fmtM2(totTBA), 'Terrasse- og balkongareal (oppgis separat)'] : null,
    // FIX 1: BTA alltid med verdi (|| 0 hindrer tom celle)
    ['BTA',        fmtM2(totBTA || 0),  'Bruttoareal (inkl. vegger)'],
    ['BYA',        fmtM2(totalBYA),'Bebygd areal inkl. parkering'],
    // FIX 5: Etikett uten %-tegn (jsPDF Helvetica støtter ikke LaTeX-tolkning, men % kan gi visuell feil)
    tomteAreal > 0 ? ['Utnyttelsesgrad BYA', `${((totalBYA/tomteAreal)*100).toFixed(1)} %`, 'Prosent bebygd areal'] : null,
  ].filter(Boolean);

  autoTable(doc, {
    startY: y,
    head: [['N\u00f8kkeltall', 'Verdi', 'Merknad']],
    body: kpiDataAll,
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
  doc.text('Romoversikt \u2014 BRA-i (Prim\u00e6r- og sekund\u00e6rareal)', margin, y);
  y += 5;

  // Bygger romtype-celle med skråtak-note for rom med skråtak-toggle eller Loft med mønehøyde.
  // Bruker sanitertType() for å filtrere ut ugyldige verdier fra eldre prosjektdata.
  const romtypeCelle = (r) => {
    const type = sanitertType(r.type);
    if (r.slopedRoof) {
      let modeStr;
      if (r.slopeMode === 'direct') {
        modeStr = `Direkte bMV: ${fmt(pf(r.bMV))} m`;
      } else {
        const { bMV: mv } = slopeCalcAngle(r.b, r.hKnev, r.alpha, r.roofSide);
        const side = r.roofSide === 'en' ? 'Pulttak' : 'Saltak';
        modeStr = `hKnev: ${fmt(pf(r.hKnev))} m | α: ${fmt(pf(r.alpha))}° | ${side} → bMV: ${fmt(mv)} m (NS 3940 §6.3.2)`;
      }
      return { content: `${type} *\n${modeStr}`, styles: { fontSize: 7 } };
    }
    if (type === 'Loft' && pf(r.moneh) > 0) {
      const B  = pf(r.b);
      const Mh = pf(r.moneh);
      const Kh = pf(r.kneh);
      const målbar = calcSkraatakMålbarBredde(B, Mh, Kh);
      const moneStr = `M\u00f8ne: ${fmt(Mh)} m | Kne: ${fmt(Kh)} m \u2192 M\u00e5leverdig: ${fmt(målbar)} m (NS 3940 \u00a76.3.2)`;
      return { content: `${type}\n${moneStr}`, styles: { fontSize: 7 } };
    }
    return type;
  };

  // FIX 4: Takhøyde-kolonne lagt til i alle romtabeller (NS 3940 kriterium for måleverdig areal)
  const braRows = (rI || [])
    .filter(r => pf(r.l) > 0 && pf(r.b) > 0)
    .map(r => [
      r.etasje || '1. etasje',
      romtypeCelle(r),
      r.romKlasse || 'P-ROM',
      `${pf(r.l).toFixed(2)} \u00d7 ${pf(r.b).toFixed(2)}`,
      pf(r.h) > 0 ? `${pf(r.h).toFixed(1)} m` : '\u2014',
      fmtM2(roomBraNet(r)),
      pdfVeggsammendrag(r),
    ]);

  if (braRows.length > 0) {
    autoTable(doc, {
      startY: y,
      head: [['Etasje', 'Romtype', 'Klasse', 'M\u00e5l (m)', 'H (m)', 'BRA-i', 'Yttervegger']],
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

  // Fotnote + detaljert beregningstabell for skråtak-rom
  const slopedRooms = (rI || []).filter(r => r.slopedRoof || (r.type === 'Loft' && pf(r.moneh) > 0));
  if (slopedRooms.length > 0) {
    doc.setFontSize(7.5);
    doc.setFont('helvetica', 'italic');
    doc.setTextColor(100, 100, 100);
    doc.text('* Skråtak: Måleverdig bredde (bMV) beregnet etter NS 3940 §6.3.2.', margin, y);
    y += 5;
    doc.setTextColor(30, 30, 30);

    // Detaljert skråtak-beregningstabell
    checkSpace(20);
    doc.setFontSize(10); doc.setFont('helvetica', 'bold');
    doc.text('Skråtak — Beregningsdetaljer (NS 3940 §6.3.2)', margin, y); y += 4;

    const skraatakDetails = slopedRooms.map(r => {
      const type = sanitertType(r.type);
      if (r.slopedRoof) {
        if (r.slopeMode === 'direct') {
          const mv = pf(r.bMV);
          return [
            type,
            `${fmt(pf(r.l))} × ${fmt(pf(r.b))} m`,
            'Direkte',
            '—',
            '—',
            '—',
            `${fmt(mv)} m`,
            fmtM2(roomBraNet(r)),
          ];
        } else {
          const B = pf(r.b);
          const hk = pf(r.hKnev);
          const al = pf(r.alpha);
          const sides = r.roofSide === 'en' ? 1 : 2;
          const { bMV: mv, xPerSide, effectiveX } = slopeCalcAngle(r.b, r.hKnev, r.alpha, r.roofSide);
          return [
            type,
            `${fmt(pf(r.l))} × ${fmt(B)} m`,
            `hKnev=${fmt(hk)} m | α=${fmt(al)}° | ${sides === 1 ? 'Pulttak' : 'Saltak'}`,
            `${fmt(xPerSide, 2)} m`,
            `${fmt(effectiveX, 2)} m`,
            `${B.toFixed(2)} − ${sides}×${fmt(effectiveX, 2)}`,
            `${fmt(mv, 2)} m`,
            fmtM2(roomBraNet(r)),
          ];
        }
      } else {
        // Loft med mønehøyde/knehøyde
        const B  = pf(r.b);
        const Mh = pf(r.moneh);
        const Kh = pf(r.kneh);
        const målbar = calcSkraatakMålbarBredde(B, Mh, Kh);
        const d190 = Mh > 1.9 && Mh > Kh ? ((Mh - 1.9) / (Mh - Kh)) * (B / 2) : null;
        return [
          type,
          `${fmt(pf(r.l))} × ${fmt(B)} m`,
          `Møne=${fmt(Mh)} m | Kne=${fmt(Kh)} m`,
          d190 !== null ? `${fmt(d190, 2)} m (fra møne)` : '—',
          '—',
          '—',
          `${fmt(målbar, 2)} m`,
          fmtM2(roomBraNet(r)),
        ];
      }
    });

    autoTable(doc, {
      startY: y,
      head: [['Rom', 'Mål', 'Inndata', 'x (1,90 m-linje)', 'effectiveX', 'Formel bMV', 'bMV', 'BRA-i']],
      body: skraatakDetails,
      margin: { left: margin, right: margin },
      headStyles: { fillColor: [30, 64, 175], textColor: 255, fontStyle: 'bold', fontSize: 7.5 },
      bodyStyles: { fontSize: 7.5 },
      alternateRowStyles: { fillColor: [239, 246, 255] },
      columnStyles: { 7: { fontStyle: 'bold' } },
    });
    y = doc.lastAutoTable.finalY + 4;

    doc.setFontSize(7);
    doc.setFont('helvetica', 'italic');
    doc.setTextColor(100, 100, 100);
    doc.text('Formel: x = (1,90 − hKnev) / tan(α)  |  effectiveX = max(0, x − 0,60)  |  bMV = B − sides × effectiveX  (NS 3940 §6.3.2)', margin, y);
    y += 5;
    doc.setTextColor(30, 30, 30);
  }

  // BRA-b, BRA-e, Kjeller/Loft, TBA
  // FIX: Avvik 7 — BRA-b er merket som 'S-ROM', ikke 'P-ROM'
  const extraSections = [
    { label: 'BRA-b \u2014 Innglassede balkonger/terrasser', rows: rB, klasse: 'S-ROM' },
    { label: 'BRA-e \u2014 Eksternt bruksareal (boder o.l.)', rows: rE, klasse: 'S-ROM' },
    // FIX 4: Merker Kjeller/Loft eksplisitt som BRA-e (eksternt bruksareal)
    { label: 'BRA-e \u2014 Kjeller og Loft', rows: kl, klasse: 'S-ROM' },
    { label: 'TBA \u2014 Terrasse- og balkongareal', rows: tba, klasse: 'TBA' },
  ];

  for (const sec of extraSections) {
    if (!sec.rows || sec.rows.length === 0) continue;
    checkSpace(15);
    doc.setFontSize(10); doc.setFont('helvetica', 'bold');
    doc.text(sec.label, margin, y); y += 4;

    // FIX 2: sanitertType() brukes — filtrerer CSS-klasser som 'blur' fra eldre data
    // FIX 4: H (m) kolonne lagt til
    const rows = sec.rows
      .filter(r => pf(r.l) > 0 && pf(r.b) > 0)
      .map(r => [
        r.etasje || '1. etasje',
        sanitertType(r.type),
        sec.klasse,
        `${pf(r.l).toFixed(2)} \u00d7 ${pf(r.b).toFixed(2)}`,
        pf(r.h) > 0 ? `${pf(r.h).toFixed(1)} m` : '\u2014',
        fmtM2(roomBraNet(r)),
      ]);

    autoTable(doc, {
      startY: y,
      head: [['Etasje', 'Romtype', 'Klasse', 'M\u00e5l (m)', 'H (m)', 'Areal']],
      body: rows,
      margin: { left: margin, right: margin },
      headStyles: { fillColor: [59, 130, 246], textColor: 255, fontSize: 8 },
      bodyStyles: { fontSize: 8 },
      alternateRowStyles: { fillColor: [245, 247, 250] },
    });
    y = doc.lastAutoTable.finalY + 6;
  }

  // ─── BYA-oversikt ────────────────────────────────────────────────────────
  const byaTableRows = (bya || []).map(r => {
    const { bya: b } = byaBYA(r.l, r.b);
    // FIX: Avvik 5 — bruker \u00d7 (×) og 1 desimal
    return [sanitertType(r.type), `${pf(r.l).toFixed(1)} \u00d7 ${pf(r.b).toFixed(1)}`, fmtM2(b), '100 %'];
  });

  // Kjeller BYA-rad (0,5 m-regelen, H-2300B)
  const kjellerBYABidrag = (() => {
    if (!kjellerBYA?.enabled) return 0;
    const l = pf(kjellerBYA.l), b = pf(kjellerBYA.b);
    return l > 0 && b > 0 ? l * b : 0;
  })();
  if (kjellerBYABidrag > 0) {
    byaTableRows.push([
      `Kjeller (medregnet i BYA, 0,5 m-regel)`,
      `${pf(kjellerBYA.l).toFixed(1)} \u00d7 ${pf(kjellerBYA.b).toFixed(1)}`,
      fmtM2(kjellerBYABidrag),
      '100 %',
    ]);
  }

  // FIX 1+3: BYA fra rom — auto=faktisk verdi, manual=0m² med note (unngår dobbelttelling)
  const byaFraRom = [...(rI||[]),...(rB||[]),...(rE||[])].reduce((s,r) => s + roomGrossArea(r), 0);
  if (byaMode === 'auto' && byaFraRom > 0) {
    byaTableRows.push([
      'BYA fra rom (automatisk)',
      '\u2014',
      fmtM2(byaFraRom),
      '100 %',
    ]);
  } else if (byaMode === 'manual' && byaFraRom > 0) {
    byaTableRows.push([
      'BYA fra rom (automatisk)',
      '\u2014',
      '0,0 m\u00b2',
      '(Deaktivert \u2014 manuelt Hovedbygg er valgt)',
    ]);
  }

  const pkRows = [];
  const n = v => Math.max(0, Math.round(pf(v)));
  if (n(parkering?.stdUte))     pkRows.push([`Utend\u00f8rs parkering (${n(parkering.stdUte)} pl.)`, `18 m\u00b2/pl.`, fmtM2(n(parkering.stdUte)*PARK_SURFACE_M2), '100 %']);
  if (n(parkering?.stdGarasje)) pkRows.push([`Garasjeplass (${n(parkering.stdGarasje)} pl.)`,      `25 m\u00b2/pl.`, fmtM2(n(parkering.stdGarasje)*PARK_GARAGE_M2), '100 %']);
  if (n(parkering?.hc))         pkRows.push([`HC-plass (${n(parkering.hc)} pl.)`,                   `27 m\u00b2/pl.`, fmtM2(n(parkering.hc)*PARK_HC_M2), '100 %']);
  if (n(parkering?.sykkel))     pkRows.push([`Sykkelplass (${n(parkering.sykkel)} pl.)`,            `2 m\u00b2/pl.`,  fmtM2(n(parkering.sykkel)*PARK_SYKKEL_M2), '100 %']);

  if (byaTableRows.length > 0 || pkRows.length > 0) {
    checkSpace(15);
    doc.setFontSize(11); doc.setFont('helvetica', 'bold');
    doc.text('BYA - Bebygd areal', margin, y); y += 5;

    // Totalrad lagt inn som siste body-rad (unng\u00e5r jspdf-autotable foot-renderingsbug)
    const allByaRows = [...byaTableRows, ...pkRows];
    const totalRad = ['Totalt BYA', '', fmtM2(totalBYA), ''];
    const totalRadIndex = allByaRows.length;

    autoTable(doc, {
      startY: y,
      head: [['Tiltak/type', 'Dimensjoner', 'BYA', 'Faktor']],
      body: [...allByaRows, totalRad],
      margin: { left: margin, right: margin },
      headStyles: { fillColor: [245, 158, 11], textColor: 255, fontStyle: 'bold', fontSize: 8 },
      bodyStyles: { fontSize: 8 },
      alternateRowStyles: { fillColor: [255, 251, 235] },
      didParseCell: (data) => {
        if (data.section === 'body' && data.row.index === totalRadIndex) {
          data.cell.styles.fillColor = [254, 243, 199];
          data.cell.styles.fontStyle = 'bold';
          data.cell.styles.fontSize = 8;
          data.cell.styles.lineWidth = { top: 0.5, bottom: 0, left: 0, right: 0 };
          data.cell.styles.lineColor = [245, 158, 11];
        }
      },
    });
    y = doc.lastAutoTable.finalY + 6;
  }

  // ─── Naboavstand ────────────────────────────────────────────────────────
  if (gesims && pf(gesims) > 0) {
    checkSpace(20);
    const g = pf(gesims);
    const krav = minNaboavstand(g);
    doc.setFontSize(10); doc.setFont('helvetica', 'bold');
    doc.text('Naboavstand (pbl \u00a729-4)', margin, y); y += 5;

    autoTable(doc, {
      startY: y,
      head: [['Parameter', 'Verdi', 'Regel']],
      body: [
        ['Gesimsh\u00f8yde', `${g.toFixed(2)} m`, 'Oppgitt'],
        ['Halvparten av gesims', `${(g/2).toFixed(2)} m`, ''],
        ['Absolutt minimum', '4,00 m', 'pbl \u00a729-4'],
        ['Lovp\u00e5lagt minsteavstand', `${krav.toFixed(2)} m`, 'maks(4,0; H/2)'],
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
  doc.text('Oppsummering \u2014 Utnyttelsesgrad', margin, y); y += 5;

  const ta = pf(tomteAreal);
  const pctBYA = ta > 0 ? (totalBYA / ta) * 100 : null;
  const ugMaksN2 = pf(ugMaks);

  // Tabellen vises alltid — Total BYA er alltid med som minimumsrad
  const summaryRows = [
    ['Total BYA',                   fmtM2(totalBYA),                   'Inkl. parkering og alle overbygde arealer'],
    ta > 0 ? ['Tomteareal',         `${ta.toFixed(0)} m\u00b2`,        ''] : null,
    // FIX 5: 'Maksimum tillatt utnyttelse' vises alltid (med '—' hvis ikke oppgitt)
    ['Maksimum tillatt utnyttelse', ugMaksN2 > 0 ? `${ugMaksN2.toFixed(1)} %` : '\u2014', ugMaksN2 > 0 ? 'Fra reguleringsplan' : 'Ikke oppgitt'],
    pctBYA !== null ? ['Faktisk utnyttelsesgrad (%-BYA)', `${pctBYA.toFixed(1)} %`, 'Total BYA \u00f7 Tomteareal \u00d7 100'] : null,
    pctBYA !== null && ugMaksN2 > 0 ? [
      pctBYA > ugMaksN2 ? 'Status' : 'Status',
      pctBYA > ugMaksN2 ? 'OVERSKRIDER GRENSE' : 'Innenfor grense',
      // FIX 6: ren tekst med korrekt norsk tegn (p\u00e5 = på)
      pctBYA > ugMaksN2
        ? `${pctBYA.toFixed(1)} % overskrider grensen p\u00e5 ${ugMaksN2.toFixed(1)} %`
        : `${pctBYA.toFixed(1)} % er innenfor grensen p\u00e5 ${ugMaksN2.toFixed(1)} %`,
    ] : null,
  ].filter(Boolean);

  autoTable(doc, {
    startY: y,
    head: [['Parameter', 'Verdi', 'Merknad']],
    body: summaryRows,
    margin: { left: margin, right: margin },
    headStyles: { fillColor: [16, 185, 129], textColor: 255, fontStyle: 'bold', fontSize: 9 },
    bodyStyles: { fontSize: 9 },
    alternateRowStyles: { fillColor: [236, 253, 245] },
    columnStyles: { 0: { fontStyle: 'bold', cellWidth: 75 }, 1: { cellWidth: 35 }, 2: { cellWidth: 'auto' } },
    didParseCell: (data) => {
      // Rød bakgrunn på Status-rad dersom grense er overskredet
      if (data.row.index === summaryRows.length - 1 && pctBYA !== null && ugMaksN2 > 0 && pctBYA > ugMaksN2) {
        data.cell.styles.fillColor = [254, 226, 226];
        data.cell.styles.textColor = [185, 28, 28];
        data.cell.styles.fontStyle = 'bold';
      }
    },
  });
  y = doc.lastAutoTable.finalY + 6;

  // ─── Sidenumre ──────────────────────────────────────────────────────────
  const pageCount = doc.internal.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setFontSize(8);
    doc.setTextColor(150);
    doc.text(`Side ${i} av ${pageCount}`, pageW - margin, 290, { align: 'right' });
    doc.text('ByggKalk Pro \u00b7 NS 3940 / TEK17', margin, 290);
  }

  // ─── Lagre ──────────────────────────────────────────────────────────────
  const name = prosjekt ? prosjekt.replace(/\s+/g, '-').toLowerCase() : 'rapport';
  const date = new Date().toISOString().slice(0, 10);
  doc.save(`byggkalk-${name}-${date}.pdf`);
}
