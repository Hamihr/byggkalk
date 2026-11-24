import { memo, useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import { pf } from '../../shared/utils/pf.js';
import { calcBraForRows, roomBraNet, roomGrossArea } from '../bra/utils/braCalc.js';
import { calcParkBYA } from '../../constants/norms.js';

// ─── Spectrum tokens ──────────────────────────────────────────────────────────
const SP = {
  ink:     '#131331',
  indigo:  '#777BCC',
  blue:    '#7EADFF',
  coral:   '#DB7274',
  peach:   '#FFBD85',
  ice:     '#D2F0FF',
  dim:     '#5a5d7e',
  dim2:    '#8e90a8',
  line:    'rgba(19,19,49,0.08)',
  lineMd:  'rgba(19,19,49,0.16)',
  bg:      '#f4f1eb',
  page:    '#ffffff',
  indigoBd:'rgba(119,123,204,0.35)',
  peachBd: 'rgba(255,189,133,0.50)',
  peachT:  '#a36531',
};

// ─── Spinner ──────────────────────────────────────────────────────────────────
function Spinner() {
  return (
    <svg className="animate-spin w-4 h-4" fill="none" viewBox="0 0 24 24">
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
    </svg>
  );
}

// ─── Seksjonsheader i dokument ────────────────────────────────────────────────
function DocSection({ num, title, numColor, note, children }) {
  return (
    <div style={{ padding: '28px 0', borderBottom: `1px solid ${SP.line}` }}>
      <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', marginBottom: 16 }}>
        <div style={{ fontSize: 17, fontWeight: 700, letterSpacing: '-0.015em', color: SP.ink }}>
          <span style={{ color: numColor || SP.indigo, fontFamily: "'JetBrains Mono', monospace", marginRight: 10 }}>
            {num}
          </span>
          {title}
        </div>
        {note && <div style={{ fontSize: 11, color: SP.dim2 }}>{note}</div>}
      </div>
      {children}
    </div>
  );
}

// ─── Hoved-komponent ──────────────────────────────────────────────────────────
export const RapportPage = memo(function RapportPage({
  prosjekt, adresse, setAdresse, tiltakshaver,
  rI, rB, rE, kl, tba,
  bya,
  parkering,
  kjellerBYA,
  byaMode,
  totBYABygg, parkBYA, totalBYA,
  tomteAreal,
  gesims,
  ugMaks,
}) {
  const [loading,          setLoading]          = useState(null);
  const [ansvarligSoker,   setAnsvarligSoker]   = useState(tiltakshaver || '');
  const [maksH,            setMaksH]            = useState('');
  const [faktiskH,         setFaktiskH]         = useState('');
  const [kravAvstand,      setKravAvstand]      = useState('');
  const [faktiskAvstand,   setFaktiskAvstand]   = useState('');

  // Rapport-ID basert på dato
  const rapportId = (() => {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    return `BK-${y}${m}-r01`;
  })();

  // ─── Beregn totaler (INGEN ENDRING I LOGIKK) ─────────────────────────────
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

  const ta     = pf(tomteAreal);
  const pctBYA = ta > 0 ? (totalBYA / ta) * 100 : null;
  const ugMaksN = pf(ugMaks);

  // BRA per etasje (til tabellen)
  const braSeksjoner = useMemo(() => {
    const allRooms = [
      ...(rI  || []),
      ...(rB  || []),
      ...(rE  || []),
      ...(kl  || []),
    ];
    const etasjeMap = {};
    for (const r of allRooms) {
      const key = r.etasje || '1. etasje';
      if (!etasjeMap[key]) etasjeMap[key] = [];
      etasjeMap[key].push(r);
    }
    const order = ['Kjeller', 'U-etasje', '1. etasje', '2. etasje', '3. etasje', '4. etasje', 'Loft'];
    return Object.entries(etasjeMap)
      .sort(([a], [b]) => {
        const ai = order.indexOf(a), bi = order.indexOf(b);
        return (ai === -1 ? 99 : ai) - (bi === -1 ? 99 : bi);
      })
      .map(([etasje, rooms]) => {
        const bra      = rooms.reduce((s, r) => s + roomBraNet(r),    0);
        const bta      = rooms.reduce((s, r) => s + roomGrossArea(r), 0);
        const typer    = [...new Set(rooms.map(r => r.type))].slice(0, 3).join(', ');
        const desc     = `${rooms.length} rom — ${typer}${rooms.length > 3 ? '…' : ''}`;
        return { label: etasje, desc, bra, bta, fratrekk: bta - bra };
      })
      .filter(s => s.bra > 0);
  }, [rI, rB, rE, kl]);

  const totBTAsum = braSeksjoner.reduce((s, r) => s + r.bta, 0);
  const totFrat   = braSeksjoner.reduce((s, r) => s + r.fratrekk, 0);

  // BYA-rader
  const byaRader = useMemo(() => {
    return (bya || []).filter(r => pf(r.l) > 0 && pf(r.b) > 0).map(r => ({
      label: r.type || 'Tiltak',
      area: pf(r.l) * pf(r.b),
    }));
  }, [bya]);

  // Parkering
  const pkRader = useMemo(() => {
    const n = v => Math.max(0, Math.round(pf(v)));
    const rows = [];
    if (n(parkering?.stdUte))     rows.push({ label: `Utendørs parkering (${n(parkering.stdUte)} pl.)`,  area: n(parkering.stdUte) * 18 });
    if (n(parkering?.stdGarasje)) rows.push({ label: `Garasjeplass (${n(parkering.stdGarasje)} pl.)`,    area: n(parkering.stdGarasje) * 25 });
    if (n(parkering?.hc))         rows.push({ label: `HC-plass (${n(parkering.hc)} pl.)`,                area: n(parkering.hc) * 27 });
    if (n(parkering?.sykkel))     rows.push({ label: `Sykkelplass (${n(parkering.sykkel)} pl.)`,         area: n(parkering.sykkel) * 2 });
    return rows;
  }, [parkering]);

  // Eksport-data (uendret)
  const exportData = {
    prosjekt, adresse, tiltakshaver: ansvarligSoker, ugMaks,
    totBRA, totBRAi, totBRAb, totBRAe, totKL: totKL, totTBA,
    totBYA: totBYABygg, parkBYA, totalBYA,
    totBTA,
    ugrad: pctBYA,
    tomteAreal: ta,
    rI, rB, rE, kl, tba, bya,
    parkering, kjellerBYA, byaMode, gesims,
  };

  const handlePDF = async () => {
    setLoading('pdf');
    try {
      const { generatePDF } = await import('./utils/pdfExport.js');
      await generatePDF({ ...exportData, totKVA: 0, ugOk: pctBYA !== null, ugMaksN: 0 });
    } catch (e) {
      console.error('PDF-eksport feilet:', e);
      alert('PDF-eksport feilet. Sjekk konsollen for detaljer.');
    } finally { setLoading(null); }
  };

  const handleExcel = async () => {
    setLoading('excel');
    try {
      const { generateExcel } = await import('./utils/excelExport.js');
      generateExcel(exportData);
    } catch (e) {
      console.error('Excel-eksport feilet:', e);
      alert('Excel-eksport feilet. Sjekk konsollen for detaljer.');
    } finally { setLoading(null); }
  };

  const today = new Date().toLocaleDateString('nb-NO', { day: '2-digit', month: '2-digit', year: 'numeric' });

  return (
    <div className="space-y-5 pb-12">

      {/* ── Topplinje: eksportknapper + adresse ── */}
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        style={{
          background: SP.page,
          border: `1px solid ${SP.line}`,
          borderRadius: 14,
          padding: '16px 20px',
          display: 'flex',
          gap: 12,
          alignItems: 'flex-end',
          flexWrap: 'wrap',
          boxShadow: '0 2px 10px -4px rgba(119,123,204,0.10)',
        }}
      >
        {/* Rad 1: Adresse og ansvarlig søker */}
        <div style={{ flex: 1, minWidth: 200, display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
            <div style={{ flex: 1, minWidth: 180 }}>
              <label style={{ fontSize: 10, fontWeight: 600, color: SP.dim2, letterSpacing: '0.1em', textTransform: 'uppercase', display: 'block', marginBottom: 5 }}>
                Prosjektadresse
              </label>
              <input
                type="text"
                value={adresse}
                onChange={e => setAdresse(e.target.value)}
                placeholder="F.eks. Storgata 1, 0155 Oslo"
                style={{
                  width: '100%', padding: '7px 10px', fontSize: 13,
                  border: `1px solid ${SP.line}`, borderRadius: 8,
                  background: SP.bg, color: SP.ink, outline: 'none',
                  fontFamily: "'Inter', sans-serif",
                }}
                onFocus={e => e.target.style.borderColor = SP.indigo}
                onBlur={e => e.target.style.borderColor = SP.line}
              />
            </div>
            <div style={{ flex: 1, minWidth: 180 }}>
              <label style={{ fontSize: 10, fontWeight: 600, color: SP.dim2, letterSpacing: '0.1em', textTransform: 'uppercase', display: 'block', marginBottom: 5 }}>
                Ansvarlig søker
              </label>
              <input
                type="text"
                value={ansvarligSoker}
                onChange={e => setAnsvarligSoker(e.target.value)}
                placeholder="Fullt navn"
                style={{
                  width: '100%', padding: '7px 10px', fontSize: 13,
                  border: `1px solid ${SP.line}`, borderRadius: 8,
                  background: SP.bg, color: SP.ink, outline: 'none',
                  fontFamily: "'Inter', sans-serif",
                }}
                onFocus={e => e.target.style.borderColor = SP.indigo}
                onBlur={e => e.target.style.borderColor = SP.line}
              />
            </div>
          </div>

          {/* Rad 2: Reguleringsdata for compliance-sjekker */}
          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
            {[
              { label: 'Maks bygghøyde (m)',   val: maksH,         set: setMaksH,         ph: 'F.eks. 9,0' },
              { label: 'Faktisk bygghøyde (m)', val: faktiskH,      set: setFaktiskH,      ph: 'F.eks. 7,8' },
              { label: 'Krav avstand grense (m)',val: kravAvstand,  set: setKravAvstand,   ph: 'F.eks. 4,0' },
              { label: 'Faktisk avstand (m)',    val: faktiskAvstand, set: setFaktiskAvstand, ph: 'F.eks. 5,2' },
            ].map(({ label, val, set, ph }) => (
              <div key={label} style={{ flex: 1, minWidth: 130 }}>
                <label style={{ fontSize: 10, fontWeight: 600, color: SP.dim2, letterSpacing: '0.08em', textTransform: 'uppercase', display: 'block', marginBottom: 5 }}>
                  {label}
                </label>
                <input
                  type="text" inputMode="decimal"
                  value={val}
                  onChange={e => set(e.target.value)}
                  placeholder={ph}
                  style={{
                    width: '100%', padding: '6px 10px', fontSize: 12,
                    border: `1px solid ${SP.line}`, borderRadius: 8,
                    background: SP.bg, color: SP.ink, outline: 'none',
                    fontFamily: "'JetBrains Mono', monospace",
                  }}
                  onFocus={e => e.target.style.borderColor = SP.indigo}
                  onBlur={e => e.target.style.borderColor = SP.line}
                />
              </div>
            ))}
          </div>
        </div>

        {/* Eksportknapper */}
        <div style={{ display: 'flex', gap: 8, flexShrink: 0 }}>
          <motion.button
            onClick={handlePDF}
            disabled={loading !== null}
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.97 }}
            style={{
              display: 'inline-flex', alignItems: 'center', gap: 7,
              background: SP.indigo, color: 'white',
              padding: '8px 16px', borderRadius: 8,
              fontSize: 13, fontWeight: 600, border: 'none', cursor: 'pointer',
              boxShadow: '0 4px 14px -4px rgba(119,123,204,0.4)',
              opacity: loading ? 0.65 : 1,
            }}
          >
            {loading === 'pdf' ? <Spinner /> : <span className="material-icons" style={{ fontSize: 15 }}>picture_as_pdf</span>}
            Last ned PDF
          </motion.button>

          <motion.button
            onClick={handleExcel}
            disabled={loading !== null}
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.97 }}
            style={{
              display: 'inline-flex', alignItems: 'center', gap: 7,
              background: 'white', color: '#065f46',
              padding: '8px 16px', borderRadius: 8,
              fontSize: 13, fontWeight: 600,
              border: '1px solid rgba(5,150,105,0.3)', cursor: 'pointer',
              opacity: loading ? 0.65 : 1,
            }}
          >
            {loading === 'excel' ? <Spinner /> : <span className="material-icons" style={{ fontSize: 15 }}>table_chart</span>}
            Excel (.xlsx)
          </motion.button>
        </div>
      </motion.div>

      {/* ── A4 Dokument-preview ── */}
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1], delay: 0.08 }}
        style={{
          background: SP.bg,
          borderRadius: 16,
          padding: '24px',
          border: `1px solid ${SP.line}`,
        }}
      >
        <div style={{
          background: SP.page,
          borderRadius: 10,
          padding: '52px 60px',
          boxShadow: '0 20px 60px -16px rgba(119,123,204,0.22), 0 0 0 1px rgba(119,123,204,0.07)',
          color: SP.ink,
          fontFamily: "'Inter', system-ui, sans-serif",
          letterSpacing: '-0.01em',
        }}>

          {/* ── Dokument-header ── */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', paddingBottom: 22, borderBottom: `2px solid ${SP.ink}` }}>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
                <div style={{
                  width: 26, height: 26, borderRadius: 6,
                  background: `linear-gradient(135deg, ${SP.indigo}, #5a5fb8)`,
                  color: 'white', display: 'grid', placeItems: 'center',
                  fontWeight: 700, fontSize: 11,
                }}>BK</div>
                <span style={{ fontWeight: 700, fontSize: 13, letterSpacing: '-0.01em' }}>
                  ByggKalk<span style={{ color: SP.indigo }}>.pro</span>
                </span>
              </div>
              <div style={{ fontSize: 26, fontWeight: 700, letterSpacing: '-0.025em', lineHeight: 1.1 }}>
                Arealberegning — BRA og BYA
              </div>
              <div style={{ fontSize: 13, color: SP.dim, marginTop: 7 }}>
                Etter NS 3940:2023 og TEK17 §5
              </div>
            </div>
            <div style={{ textAlign: 'right', fontSize: 12, color: SP.dim, lineHeight: 1.8 }}>
              <div style={{ marginBottom: 6 }}>
                <b style={{ color: SP.ink, display: 'block' }}>Generert</b>
                {today}
              </div>
              <div style={{
                display: 'inline-block', fontSize: 10, fontWeight: 600,
                background: 'rgba(119,123,204,0.08)', color: SP.indigo,
                border: `1px solid ${SP.indigoBd}`, padding: '3px 10px', borderRadius: 999,
                fontFamily: "'JetBrains Mono', monospace",
                marginBottom: 4,
              }}>NS 3940:2023</div>
              <div style={{
                display: 'block', fontSize: 10, fontWeight: 600, textAlign: 'right',
                color: SP.dim2, fontFamily: "'JetBrains Mono', monospace",
                letterSpacing: '0.04em',
              }}>ID: {rapportId}</div>
            </div>
          </div>

          {/* ── Prosjekt-metadata ── */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 24, padding: '24px 0', borderBottom: `1px solid ${SP.line}` }}>
            {[
              ['Prosjekt',        prosjekt || '—'],
              ['Adresse',         adresse  || '—'],
              ['Ansvarlig søker', ansvarligSoker || '—'],
            ].map(([k, v]) => (
              <div key={k}>
                <div style={{ fontSize: 10, color: SP.dim2, letterSpacing: '0.12em', textTransform: 'uppercase', marginBottom: 5, fontWeight: 600 }}>{k}</div>
                <div style={{ fontSize: 14, fontWeight: 500, color: SP.ink, lineHeight: 1.45 }}>{v}</div>
              </div>
            ))}
          </div>

          {/* ── Store tall: BRA / BYA / %-BYA ── */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', padding: '32px 0', borderBottom: `1px solid ${SP.line}` }}>
            {[
              { l: 'Bruksareal (BRA)',   v: totBRA,   u: 'm²', sub: 'BRA-i + BRA-b + BRA-e · NS 3940:2023', c: SP.indigo  },
              { l: 'Bebygd areal (BYA)', v: totalBYA, u: 'm²', sub: 'Inkl. parkering · NS 3940:2023',        c: SP.blue    },
              { l: 'Tomteutnyttelse',    v: pctBYA,   u: '%',  sub: ta > 0 ? `av ${ta.toFixed(0)} m² tomt` : 'Skriv inn tomteareal', c: SP.coral },
            ].map((t, i) => (
              <div key={i} style={{ padding: '0 20px', borderLeft: i ? `1px solid ${SP.line}` : 'none' }}>
                <div style={{ fontSize: 11, color: SP.dim2, marginBottom: 8 }}>{t.l}</div>
                <div style={{ display: 'flex', alignItems: 'baseline', gap: 6, lineHeight: 1 }}>
                  <span style={{ fontSize: 48, fontWeight: 700, color: t.v ? t.c : SP.dim2, letterSpacing: '-0.035em', fontFamily: "'JetBrains Mono', monospace" }}>
                    {t.v != null && t.v > 0 ? t.v.toFixed(1) : '—'}
                  </span>
                  <span style={{ fontSize: 18, color: SP.dim, fontWeight: 500 }}>{t.u}</span>
                </div>
                <div style={{ fontSize: 11, color: SP.dim2, marginTop: 7 }}>{t.sub}</div>
              </div>
            ))}
          </div>

          {/* ── 01 BRA-fordeling ── */}
          <DocSection num="01" title="Bruksareal per seksjon" numColor={SP.indigo} note="NS 3940:2023">
            {braSeksjoner.length > 0 ? (
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                <thead>
                  <tr style={{ color: SP.dim2, fontSize: 10, letterSpacing: '0.1em', textTransform: 'uppercase' }}>
                    {['Seksjon', 'Beskrivelse', 'Brutto m²', 'Fratrekk (vegger)', 'BRA m²'].map((h, i) => (
                      <th key={h} style={{ textAlign: i >= 2 ? 'right' : 'left', padding: '7px 0', fontWeight: 600 }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {braSeksjoner.map((row, i) => (
                    <tr key={i} style={{ borderTop: `1px solid ${SP.line}` }}>
                      <td style={{ padding: '11px 0', fontWeight: 700, color: SP.ink }}>{row.label}</td>
                      <td style={{ padding: '11px 0', color: SP.dim, fontSize: 12 }}>{row.desc}</td>
                      <td style={{ padding: '11px 0', textAlign: 'right', fontFamily: "'JetBrains Mono', monospace", color: SP.dim }}>
                        {row.bta > 0 ? row.bta.toFixed(1) : '—'}
                      </td>
                      <td style={{ padding: '11px 0', textAlign: 'right', fontFamily: "'JetBrains Mono', monospace", color: SP.coral }}>
                        {row.fratrekk > 0 ? `−${row.fratrekk.toFixed(1)}` : '—'}
                      </td>
                      <td style={{ padding: '11px 0', textAlign: 'right', fontWeight: 700, fontFamily: "'JetBrains Mono', monospace", color: SP.ink }}>
                        {row.bra.toFixed(1)}
                      </td>
                    </tr>
                  ))}
                  <tr style={{ borderTop: `2px solid ${SP.ink}` }}>
                    <td style={{ padding: '13px 0', fontWeight: 700, color: SP.ink }}>Sum</td>
                    <td />
                    <td style={{ padding: '13px 0', textAlign: 'right', fontWeight: 700, fontFamily: "'JetBrains Mono', monospace", color: SP.dim }}>
                      {totBTAsum > 0 ? totBTAsum.toFixed(1) : '—'}
                    </td>
                    <td style={{ padding: '13px 0', textAlign: 'right', fontWeight: 700, fontFamily: "'JetBrains Mono', monospace", color: SP.coral }}>
                      {totFrat > 0 ? `−${totFrat.toFixed(1)}` : '—'}
                    </td>
                    <td style={{ padding: '13px 0', textAlign: 'right', fontWeight: 700, fontSize: 15, fontFamily: "'JetBrains Mono', monospace", color: SP.indigo }}>
                      {totBRA.toFixed(1)}
                    </td>
                  </tr>
                </tbody>
              </table>
            ) : (
              <p style={{ fontSize: 13, color: SP.dim2, fontStyle: 'italic' }}>Ingen BRA-rom registrert ennå.</p>
            )}
            {totTBA > 0 && (
              <div style={{ marginTop: 10, fontSize: 12, color: SP.dim, background: 'rgba(119,123,204,0.06)', padding: '8px 12px', borderRadius: 7, border: `1px solid ${SP.indigoBd}` }}>
                TBA (terrasse/balkong): <b style={{ color: SP.ink }}>{totTBA.toFixed(1)} m²</b> — oppgis separat fra BRA per NS 3940:2023
              </div>
            )}
          </DocSection>

          {/* ── 02 BYA-fordeling ── */}
          <DocSection num="02" title="Bebygd areal (BYA)" numColor={SP.blue} note="NS 3940:2023">
            {byaRader.length > 0 || pkRader.length > 0 ? (
              <>
                {[...byaRader, ...pkRader].map(({ label, area }, i) => (
                  <div key={i} style={{
                    display: 'flex', justifyContent: 'space-between', padding: '9px 0',
                    borderTop: i ? `1px solid ${SP.line}` : 'none',
                    color: area > 0 ? SP.ink : SP.dim2, fontSize: 13,
                  }}>
                    <span>{label}</span>
                    <span style={{ fontFamily: "'JetBrains Mono', monospace", fontWeight: area > 0 ? 600 : 400 }}>
                      {area.toFixed(1)} m²
                    </span>
                  </div>
                ))}
                <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: `2px solid ${SP.ink}`, padding: '12px 0' }}>
                  <span style={{ fontWeight: 700, fontSize: 14 }}>Sum BYA</span>
                  <span style={{ fontWeight: 700, fontSize: 15, color: SP.blue, fontFamily: "'JetBrains Mono', monospace" }}>
                    {totalBYA.toFixed(1)} m²
                  </span>
                </div>
              </>
            ) : (
              <p style={{ fontSize: 13, color: SP.dim2, fontStyle: 'italic' }}>Ingen BYA-tiltak registrert ennå.</p>
            )}
          </DocSection>

          {/* ── 03 Samsvar med regulering (4 sjekker) ── */}
          <DocSection num="03" title="Samsvar med regulering" numColor={SP.peach} note="Plan- og bygningsloven">
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 12 }}>
              {[
                // 1. %-BYA
                (() => {
                  if (pctBYA === null && ugMaksN <= 0) return { label: 'Utnyttelsesgrad %-BYA', krav: 'Ikke satt', faktisk: ta > 0 ? `${pctBYA?.toFixed(1) ?? '—'} %` : '—', ok: true, empty: true };
                  return {
                    label: 'Utnyttelsesgrad %-BYA',
                    krav: ugMaksN > 0 ? `Maks ${ugMaksN.toFixed(1)} %` : 'Ikke satt',
                    faktisk: pctBYA !== null ? `${pctBYA.toFixed(1)} %` : '—',
                    ok: ugMaksN <= 0 || pctBYA === null || pctBYA <= ugMaksN,
                    empty: pctBYA === null,
                  };
                })(),
                // 2. Bygghøyde
                (() => {
                  const mk = pf(maksH), fk = pf(faktiskH);
                  return {
                    label: 'Maks bygghøyde',
                    krav: mk > 0 ? `Maks ${mk.toFixed(1)} m` : 'Fyll inn over',
                    faktisk: fk > 0 ? `${fk.toFixed(1)} m` : '—',
                    ok: mk <= 0 || fk <= 0 || fk <= mk,
                    empty: mk <= 0 || fk <= 0,
                  };
                })(),
                // 3. Avstand grense
                (() => {
                  const ka = pf(kravAvstand), fa = pf(faktiskAvstand);
                  return {
                    label: 'Avstand til grense',
                    krav: ka > 0 ? `Min ${ka.toFixed(1)} m` : 'Fyll inn over',
                    faktisk: fa > 0 ? `${fa.toFixed(1)} m` : '—',
                    ok: ka <= 0 || fa <= 0 || fa >= ka,
                    empty: ka <= 0 || fa <= 0,
                  };
                })(),
                // 4. Parkering
                (() => ({
                  label: 'Parkering registrert',
                  krav: 'TEK17 § 8-9',
                  faktisk: parkBYA > 0 ? `${parkBYA.toFixed(1)} m² BYA` : 'Ikke registrert',
                  ok: parkBYA > 0,
                  empty: parkBYA <= 0,
                }))(),
              ].map((item, i) => (
                <div key={i} style={{
                  border: `1px solid ${item.empty ? SP.line : item.ok ? 'rgba(74,222,128,0.35)' : 'rgba(219,114,116,0.5)'}`,
                  background: item.empty ? 'rgba(19,19,49,0.02)' : item.ok ? 'rgba(74,222,128,0.07)' : 'rgba(219,114,116,0.07)',
                  borderRadius: 9, padding: '14px 16px',
                }}>
                  <div style={{ fontSize: 10, color: SP.dim2, letterSpacing: '0.1em', textTransform: 'uppercase', marginBottom: 8, fontWeight: 600 }}>
                    {item.label}
                  </div>
                  <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 8 }}>
                    <span style={{ fontSize: 11, color: SP.dim, flexShrink: 0 }}>Krav: {item.krav}</span>
                    <span style={{
                      fontSize: 14, fontWeight: 700,
                      color: item.empty ? SP.dim2 : item.ok ? '#16a34a' : SP.coral,
                      fontFamily: "'JetBrains Mono', monospace",
                      textAlign: 'right',
                    }}>
                      {item.faktisk} {!item.empty && (item.ok ? '✓' : '✗')}
                    </span>
                  </div>
                </div>
              ))}
            </div>
            {(pf(maksH) <= 0 || pf(kravAvstand) <= 0) && (
              <p style={{ fontSize: 11, color: SP.dim2, marginTop: 10, fontStyle: 'italic' }}>
                Fyll inn bygghøyde og avstand til grense i feltene øverst for å aktivere alle sjekker.
              </p>
            )}
          </DocSection>

          {/* ── Signering ── */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 32, paddingTop: 28 }}>
            {/* Signert av */}
            <div style={{ background: 'rgba(210,240,255,0.35)', borderRadius: 12, padding: 20, border: `1px solid ${SP.line}` }}>
              <div style={{ fontSize: 10, color: SP.dim2, letterSpacing: '0.12em', textTransform: 'uppercase', marginBottom: 10, fontWeight: 600 }}>
                Signert av
              </div>
              {ansvarligSoker ? (
                <>
                  <div style={{ fontSize: 20, color: SP.indigo, marginBottom: 4, fontFamily: "'Instrument Serif', Georgia, serif", fontStyle: 'italic' }}>
                    {ansvarligSoker}
                  </div>
                  <div style={{ fontSize: 12, color: SP.dim }}>Ansvarlig søker · {today}</div>
                </>
              ) : (
                <div style={{ fontSize: 13, color: SP.dim2, fontStyle: 'italic' }}>Fyll inn ansvarlig søker over</div>
              )}
            </div>

            {/* Beregnet av */}
            <div style={{ padding: '0 0 0 16px', borderLeft: `1px solid ${SP.line}` }}>
              <div style={{ fontSize: 10, color: SP.dim2, letterSpacing: '0.12em', textTransform: 'uppercase', marginBottom: 10, fontWeight: 600 }}>
                Beregnet av
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <div style={{
                  width: 28, height: 28, borderRadius: 6,
                  background: `linear-gradient(135deg, ${SP.indigo}, #5a5fb8)`,
                  color: 'white', display: 'grid', placeItems: 'center',
                  fontWeight: 700, fontSize: 11,
                }}>BK</div>
                <div style={{ fontSize: 12, color: SP.ink, lineHeight: 1.6 }}>
                  ByggKalk Pro · NS 3940:2023<br />
                  <span style={{ fontSize: 11, color: SP.dim2 }}>byggkalk.pro · {today}</span>
                </div>
              </div>
            </div>
          </div>

          {/* ── Dokumentfooter ── */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: 22, marginTop: 20, borderTop: `1px solid ${SP.line}`, fontSize: 10, color: SP.dim2 }}>
            <span>Generert av ByggKalk Pro · NS 3940:2023 · TEK17</span>
            <span>byggkalk.pro</span>
          </div>
        </div>
      </motion.div>
    </div>
  );
});
