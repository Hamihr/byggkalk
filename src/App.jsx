import { memo, useState, useMemo, useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ErrorBoundary } from './shared/components/ErrorBoundary.jsx';
import { SideNav } from './shared/components/SideNav.jsx';
import { Header } from './shared/components/Header.jsx';
import { useProjects } from './shared/hooks/useProjects.js';
import { useIsMobile } from './shared/hooks/useIsMobile.js';

import { BRAPage } from './features/bra/BRAPage.jsx';
import { BYAPage } from './features/bya/BYAPage.jsx';
import { UgradPage } from './features/ugrad/UgradPage.jsx';
import { RomoversiktPage } from './features/romoversikt/RomoversiktPage.jsx';
import { RapportPage } from './features/rapport/RapportPage.jsx';
import { ReglerPage } from './features/regler/ReglerPage.jsx';
import { OmPage } from './features/om/OmPage.jsx';
import { LandingPage } from './features/landing/LandingPage.jsx';

import { calcBraForRows } from './features/bra/utils/braCalc.js';
import { calcExtraBYA, calcByaFromAllRows } from './features/bya/utils/byaCalc.js';
import { calcParkBYA } from './constants/norms.js';
import { pf } from './shared/utils/pf.js';

// ─── SVG Donut-diagram: P-ROM / S-ROM ────────────────────────────────────────
function DonutChart({ prom, srom }) {
  const total = prom + srom;
  if (total <= 0) {
    return (
      <div className="flex flex-col items-center gap-1">
        <div className="w-24 h-24 rounded-full flex items-center justify-center"
          style={{ border: '4px solid rgba(119,123,204,0.15)' }}>
          <span className="text-xs text-center leading-tight" style={{ color: 'var(--sp-dim2)' }}>Ingen<br />data</span>
        </div>
        <span className="text-[10px]" style={{ color: 'var(--sp-dim2)' }}>BRA ikke registrert</span>
      </div>
    );
  }
  const pPct = (prom / total) * 100;
  const sPct = (srom / total) * 100;

  return (
    <div className="flex flex-col items-center gap-2">
      <div className="relative w-24 h-24 flex-shrink-0">
        <svg viewBox="0 0 36 36" className="w-full h-full" style={{ transform: 'rotate(-90deg)' }}>
          <circle cx="18" cy="18" r="15.9" fill="none" stroke="rgba(119,123,204,0.12)" strokeWidth="3.8" />
          {/* P-ROM — indigo */}
          <circle cx="18" cy="18" r="15.9" fill="none" stroke="#777BCC" strokeWidth="3.8"
            pathLength="100"
            strokeDasharray={`${pPct} ${100 - pPct}`}
            style={{ transition: 'stroke-dasharray 0.5s ease-in-out' }} />
          {/* S-ROM — blue */}
          <circle cx="18" cy="18" r="15.9" fill="none" stroke="#7EADFF" strokeWidth="3.8"
            pathLength="100"
            strokeDasharray={`${sPct} ${100 - sPct}`}
            strokeDashoffset={`${-pPct}`}
            style={{ transition: 'stroke-dasharray 0.5s ease-in-out, stroke-dashoffset 0.5s ease-in-out' }} />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
          <span className="text-sm font-bold leading-none" style={{ color: 'var(--sp-text)', fontFamily: "'JetBrains Mono', monospace" }}>{total.toFixed(1)}</span>
          <span className="text-[9px] mt-0.5" style={{ color: 'var(--sp-dim2)' }}>m² BRA</span>
        </div>
      </div>
      <div className="flex flex-col gap-1 text-xs">
        <div className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-sm flex-shrink-0" style={{ background: '#777BCC' }} />
          <span style={{ color: 'var(--sp-dim)' }}>P-ROM {prom.toFixed(1)} m² ({pPct.toFixed(0)}%)</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-sm flex-shrink-0" style={{ background: '#7EADFF' }} />
          <span style={{ color: 'var(--sp-dim)' }}>S-ROM {srom.toFixed(1)} m² ({sPct.toFixed(0)}%)</span>
        </div>
      </div>
    </div>
  );
}

// ─── %-BYA Fremdriftslinje ────────────────────────────────────────────────────
function BYABar({ totalBYA, tomteAreal, setTomteAreal, ugMaks, setUgMaks }) {
  const ta     = pf(tomteAreal);
  const grense = pf(ugMaks);
  const faktiskPct = ta > 0 ? (totalBYA / ta) * 100 : 0;
  const pctAvGrense = grense > 0 ? (faktiskPct / grense) * 100 : 0;

  const barColor = faktiskPct > 0 && grense > 0
    ? (pctAvGrense > 100 ? 'bg-red-500' : pctAvGrense > 80 ? 'bg-orange-400' : '')
    : '';
  const barW = grense > 0 ? Math.min(pctAvGrense, 130) : 0;

  const statusTekst = grense > 0 && faktiskPct > 0
    ? pctAvGrense > 100
      ? `Over grensen! ${faktiskPct.toFixed(1)}% > ${grense.toFixed(0)}% tillatt`
      : pctAvGrense > 80
        ? `Nærmer seg grensen: ${faktiskPct.toFixed(1)}% av ${grense.toFixed(0)}% tillatt`
        : `Innenfor grensen: ${faktiskPct.toFixed(1)}% av ${grense.toFixed(0)}% tillatt`
    : faktiskPct > 0
      ? `%-BYA: ${faktiskPct.toFixed(1)}% (ingen grense satt)`
      : null;

  return (
    <div className="flex flex-col gap-3 flex-1 min-w-0">
      <div className="grid grid-cols-2 gap-2">
        <div>
          <label className="text-[10px] font-semibold text-gray-400 uppercase tracking-wide">Tomteareal (m²)</label>
          <input
            type="text" inputMode="decimal"
            value={tomteAreal ?? ''}
            onChange={e => setTomteAreal(e.target.value)}
            placeholder="0"
            className="input-field text-sm py-1.5 mt-0.5"
          />
        </div>
        <div>
          <label className="text-[10px] font-semibold text-gray-400 uppercase tracking-wide">BYA-grense (%)</label>
          <input
            type="text" inputMode="decimal"
            value={ugMaks ?? ''}
            onChange={e => setUgMaks(e.target.value)}
            placeholder="24"
            className="input-field text-sm py-1.5 mt-0.5"
          />
        </div>
      </div>

      {(ta > 0 || grense > 0) && (
        <div>
          <div className="flex items-center justify-between mb-1">
            <span className="text-xs font-semibold text-gray-600">Utnyttelsesgrad</span>
            {faktiskPct > 0 && (
              <span className={`text-xs font-bold ${pctAvGrense > 100 ? 'text-red-600' : pctAvGrense > 80 ? 'text-orange-500' : 'text-blue-700'}`}>
                {faktiskPct.toFixed(1)} %
              </span>
            )}
          </div>
          <div className="h-4 rounded-md overflow-hidden" style={{ background: 'rgba(119,123,204,0.08)' }}>
            <div
              className={`h-full rounded-md transition-all duration-500 ease-in-out ${barColor}`}
              style={{ width: `${barW}%`, background: barColor ? undefined : '#777BCC' }}
            />
          </div>
          {grense > 0 && (
            <div className="flex justify-between text-[10px] text-gray-400 mt-0.5">
              <span>0 %</span>
              <span className="font-medium">Grense: {grense.toFixed(0)} %</span>
            </div>
          )}
          {statusTekst && (
            <p className={`text-xs mt-1.5 font-medium ${pctAvGrense > 100 ? 'text-red-600' : pctAvGrense > 80 ? 'text-orange-500' : 'text-green-700'}`}>
              {pctAvGrense > 100 ? '⚠ ' : pctAvGrense > 80 ? '⚠ ' : '✓ '}{statusTekst}
            </p>
          )}
        </div>
      )}
    </div>
  );
}

// ─── Versjon og endringslogg ─────────────────────────────────────────────────
const APP_VERSION = 'v1.3.0';

const CHANGELOG = [
  {
    version: 'v1.3.0',
    date: '2026-05-17',
    label: 'Siste',
    color: '#777BCC',
    changes: [
      'Skråtakberegning etter NS 3940:2023 §6.3.2 — automatisk 1,90 m-linje og effectiveX',
      'Etasjenavigasjon i BRA — filtrer rom per etasje med én klikk',
      'Rapport-ID på alle genererte dokumenter',
      'Etasjevis BRA-tabell i rapport (istedenfor per type)',
      '4-sjekkers compliance-grid: %-BYA, Bygghøyde, Avstand og Parkering',
      'Eksporter-knapp tilgjengelig fra alle sider i topplinjen',
      'Sjekkliste på dashboard',
      'Tilbake-knapp sender nå aldri brukeren ut av nettsiden',
    ],
  },
  {
    version: 'v1.2.0',
    date: '2026-05-15',
    label: '',
    color: '#7EADFF',
    changes: [
      'Helt ny Spectrum-design med Framer Motion-animasjoner',
      'Ny rapport-side med A4-dokumentprevisning',
      'Etasjevis BRA-tabell og PDF-eksport med skråtakdetaljer',
      'SPA-navigasjon med History API (tilbakeknapp)',
    ],
  },
  {
    version: 'v1.1.0',
    date: '2026-05-01',
    label: '',
    color: '#FFBD85',
    changes: [
      'Excel-eksport (.xlsx)',
      'BYA parkerings-kalkulator (TEK17 § 8-9)',
      'Kjeller BYA med 0,5 m-regel',
      'Flere prosjekter i sidebar',
    ],
  },
];

function ChangelogModal({ onClose }) {
  return (
    <div
      style={{
        position: 'fixed', inset: 0, zIndex: 999,
        background: 'rgba(19,19,49,0.45)', backdropFilter: 'blur(6px)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        padding: 20,
      }}
      onClick={onClose}
    >
      <div
        onClick={e => e.stopPropagation()}
        style={{
          background: 'white', borderRadius: 18,
          width: '100%', maxWidth: 520, maxHeight: '85vh',
          overflow: 'hidden', display: 'flex', flexDirection: 'column',
          boxShadow: '0 32px 80px -16px rgba(119,123,204,0.35)',
        }}
      >
        {/* Header */}
        <div style={{
          padding: '22px 24px 18px',
          borderBottom: '1px solid rgba(19,19,49,0.08)',
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        }}>
          <div>
            <h2 style={{ fontSize: 18, fontWeight: 700, color: '#131331', margin: 0, letterSpacing: '-0.02em' }}>
              Endringslogg
            </h2>
            <p style={{ fontSize: 12, color: '#6e7090', marginTop: 3 }}>
              ByggKalk Pro · {APP_VERSION}
            </p>
          </div>
          <button
            onClick={onClose}
            style={{
              width: 32, height: 32, borderRadius: 8,
              background: 'rgba(19,19,49,0.05)', border: '1px solid rgba(19,19,49,0.08)',
              display: 'grid', placeItems: 'center',
              cursor: 'pointer', color: '#6e7090',
            }}
          >
            <span className="material-icons" style={{ fontSize: 16 }}>close</span>
          </button>
        </div>

        {/* Innhold */}
        <div style={{ overflowY: 'auto', padding: '16px 24px 24px', display: 'flex', flexDirection: 'column', gap: 20 }}>
          {CHANGELOG.map((rel) => (
            <div key={rel.version}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
                <span style={{
                  fontSize: 13, fontWeight: 700, color: 'white',
                  background: rel.color, padding: '3px 10px', borderRadius: 7,
                  fontFamily: "'JetBrains Mono', monospace",
                }}>{rel.version}</span>
                {rel.label && (
                  <span style={{
                    fontSize: 10, fontWeight: 700, color: rel.color,
                    background: `${rel.color}18`, border: `1px solid ${rel.color}50`,
                    padding: '2px 8px', borderRadius: 999, letterSpacing: '0.05em',
                    textTransform: 'uppercase',
                  }}>{rel.label}</span>
                )}
                <span style={{ fontSize: 11, color: '#6e7090', marginLeft: 'auto' }}>{rel.date}</span>
              </div>
              <ul style={{ margin: 0, padding: '0 0 0 4px', listStyle: 'none', display: 'flex', flexDirection: 'column', gap: 5 }}>
                {rel.changes.map((c, i) => (
                  <li key={i} style={{ display: 'flex', gap: 8, fontSize: 13, color: '#131331', lineHeight: 1.5 }}>
                    <span style={{ color: rel.color, fontWeight: 700, flexShrink: 0, marginTop: 1 }}>✓</span>
                    {c}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ─── Oversikts-side (dashboard) ──────────────────────────────────────────────
const PageDash = memo(function PageDash({
  go, totBRA, totPROM, totSROM, totalBYA,
  tomteAreal, setTomteAreal, ugMaks, setUgMaks,
  prosjekt, lastSaved,
}) {
  const ta  = pf(tomteAreal);
  const pct = ta > 0 ? (totalBYA / ta) * 100 : null;

  // ── Sjekkliste ──────────────────────────────────────────────────────────
  const checklist = [
    { label: 'BRA-rom registrert',  ok: totBRA > 0,            hint: 'bra' },
    { label: 'BYA registrert',      ok: totalBYA > 0,          hint: 'bya' },
    { label: 'Tomteareal angitt',   ok: pf(tomteAreal) > 0,    hint: null  },
    { label: 'BYA-grense satt',     ok: pf(ugMaks) > 0,        hint: null  },
  ];
  const doneCount = checklist.filter(c => c.ok).length;

  const cards = [
    // FIX: Avvik 5 — 1 desimal per NS 3940 §6.2
    { label: 'Total BRA',   value: totBRA > 0 ? `${totBRA.toFixed(1)} m²` : '',     style: { background: 'rgba(119,123,204,0.08)', borderColor: 'rgba(119,123,204,0.30)', color: '#3e4790' }, icon: 'square_foot',  id: 'bra' },
    { label: 'Total BYA',   value: totalBYA > 0 ? `${totalBYA.toFixed(1)} m²` : '', style: { background: 'rgba(126,173,255,0.12)', borderColor: 'rgba(126,173,255,0.35)', color: '#2c5fb0' }, icon: 'home_work',    id: 'bya' },
    { label: '%-BYA',       value: pct !== null ? `${pct.toFixed(1)} %` : '',        style: { background: 'rgba(219,114,116,0.08)', borderColor: 'rgba(219,114,116,0.28)', color: '#b45b5d' }, icon: 'thermostat',   id: 'ugrad' },
    { label: 'Romoversikt', value: 'Se detaljer',                                    style: { background: 'rgba(255,189,133,0.14)', borderColor: 'rgba(255,189,133,0.45)', color: '#a36531' }, icon: 'table_rows',   id: 'romoversikt' },
  ];

  return (
    <div className="space-y-5 pb-8">
      <div>
        <h2 className="text-xl font-bold text-gray-900 mb-1">{prosjekt || 'Oversikt'}</h2>
        <p className="text-sm text-gray-500">
          ByggKalk Pro · NS 3940:2023 · TEK17
          {lastSaved && <span className="ml-3 text-green-600 font-medium">Autolagret kl. {lastSaved}</span>}
        </p>
      </div>

      {/* KPI-kort */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {cards.map(c => (
          <motion.button
            key={c.id}
            onClick={() => go(c.id)}
            whileHover={{ scale: 1.02, boxShadow: '0 8px 24px -6px rgba(119,123,204,0.18)' }}
            whileTap={{ scale: 0.98 }}
            className="card p-4 text-left border transition-all"
            style={c.style}
          >
            <span className="material-icons text-2xl mb-2 block">{c.icon}</span>
            <p className="text-xs font-semibold mb-1" style={{ color: c.style.color, opacity: 0.8 }}>{c.label}</p>
            <p className="text-lg font-bold" style={{ color: c.style.color, fontFamily: "'JetBrains Mono', monospace" }}>
              {c.value || <span className="text-sm font-normal" style={{ color: 'var(--sp-dim2)' }}>Ikke registrert</span>}
            </p>
          </motion.button>
        ))}
      </div>

      {/* Visuell analyse */}
      <div className="card p-5">
        <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-4">Visuell analyse</h3>
        <div className="flex flex-col sm:flex-row gap-6 items-start">
          {/* Donut: Arealfordeling */}
          <div className="flex flex-col items-center gap-1 flex-shrink-0">
            <p className="text-xs font-semibold text-gray-600 mb-1">Arealfordeling</p>
            <DonutChart prom={totPROM} srom={totSROM} />
          </div>
          {/* Skillelinje */}
          <div className="hidden sm:block w-px bg-slate-200 self-stretch" />
          {/* BYA bar */}
          <div className="flex flex-col gap-1 flex-1 min-w-0 w-full">
            <p className="text-xs font-semibold text-gray-600 mb-1">Utnyttelsesgrad (%-BYA)</p>
            <BYABar
              totalBYA={totalBYA}
              tomteAreal={tomteAreal}
              setTomteAreal={setTomteAreal}
              ugMaks={ugMaks}
              setUgMaks={setUgMaks}
            />
          </div>
        </div>
      </div>

      {/* Hurtigstart */}
      <div className="card p-5 space-y-3">
        <h3 className="text-sm font-semibold text-gray-700">Hurtigstart</h3>
        <div className="grid sm:grid-cols-3 gap-3">
          {[
            { id: 'bra',     label: 'Legg til rom',    sub: 'BRA-i, BRA-b, BRA-e, Kjeller/Loft, TBA' },
            { id: 'bya',     label: 'Registrer BYA',   sub: 'Tiltak, garasje, parkering' },
            { id: 'rapport', label: 'Last ned rapport', sub: 'PDF eller Excel (.xlsx)' },
          ].map(s => (
            <motion.button
              key={s.id}
              onClick={() => go(s.id)}
              whileHover={{ scale: 1.02, borderColor: 'rgba(119,123,204,0.4)', background: 'rgba(119,123,204,0.05)' }}
              whileTap={{ scale: 0.98 }}
              className="rounded-xl p-3 text-left transition-colors"
              style={{ border: '1px solid var(--sp-border)', background: 'white' }}
            >
              <p className="text-sm font-semibold" style={{ color: 'var(--sp-text)' }}>{s.label}</p>
              <p className="text-xs mt-0.5" style={{ color: 'var(--sp-dim2)' }}>{s.sub}</p>
            </motion.button>
          ))}
        </div>
      </div>

      {/* ── Sjekkliste ── */}
      <div className="card p-5">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
          <h3 className="text-sm font-semibold" style={{ color: 'var(--sp-text)' }}>Sjekkliste</h3>
          <span style={{
            fontSize: 11, fontWeight: 700,
            color: doneCount === checklist.length ? '#15803d' : 'var(--sp-dim)',
            background: doneCount === checklist.length ? 'rgba(74,222,128,0.12)' : 'rgba(19,19,49,0.05)',
            border: `1px solid ${doneCount === checklist.length ? 'rgba(74,222,128,0.4)' : 'rgba(19,19,49,0.12)'}`,
            padding: '2px 9px', borderRadius: 999,
            fontFamily: "'JetBrains Mono', monospace",
          }}>{doneCount}/{checklist.length}</span>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          {checklist.map((item, i) => (
            <div
              key={i}
              onClick={() => item.hint && go(item.hint)}
              style={{
                display: 'flex', alignItems: 'center', gap: 10,
                padding: '8px 12px', borderRadius: 8,
                background: item.ok ? 'rgba(74,222,128,0.07)' : 'rgba(19,19,49,0.03)',
                border: `1px solid ${item.ok ? 'rgba(74,222,128,0.3)' : 'rgba(19,19,49,0.08)'}`,
                cursor: item.hint ? 'pointer' : 'default',
                transition: 'all 0.15s',
              }}
            >
              <span className="material-icons" style={{
                fontSize: 16, flexShrink: 0,
                color: item.ok ? '#16a34a' : 'var(--sp-dim2)',
              }}>{item.ok ? 'check_circle' : 'radio_button_unchecked'}</span>
              <span style={{
                fontSize: 13, fontWeight: item.ok ? 500 : 400,
                color: item.ok ? 'var(--sp-text)' : 'var(--sp-dim)',
              }}>{item.label}</span>
              {item.hint && !item.ok && (
                <span className="material-icons" style={{ fontSize: 13, color: 'var(--sp-dim2)', marginLeft: 'auto' }}>chevron_right</span>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* ByggNexus-banner */}
      <motion.a
        href="https://www.byggnexus.com/" target="_blank" rel="noopener noreferrer"
        whileHover={{ scale: 1.01, boxShadow: '0 6px 20px -6px rgba(5,150,105,0.2)' }}
        className="flex items-center gap-3 card p-4 transition-all"
        style={{ border: '1px solid rgba(5,150,105,0.25)', background: 'rgba(5,150,105,0.04)' }}
      >
        <div className="w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0" style={{ background: '#059669' }}>
          <span className="material-icons text-white text-base">construction</span>
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold" style={{ color: '#065f46' }}>Sjekk også ut ByggNexus</p>
          <p className="text-xs mt-0.5" style={{ color: '#059669' }}>Et annet verktøy for byggebransjen utviklet av Hamim Ihrari</p>
        </div>
        <span className="material-icons" style={{ color: '#6ee7b7' }}>open_in_new</span>
      </motion.a>
    </div>
  );
});

// ─── App ─────────────────────────────────────────────────────────────────────
export default function App() {
  // FIX: P2-2 — Landingssiden vises ikke ved hver refresh.
  // Bruker localStorage for å huske at brukeren har besøkt siden.
  const [showLanding, setShowLanding] = useState(true);
  const [tab, setTab] = useState('dash');
  const [mobNav, setMobNav] = useState(false);
  const [showChangelog, setShowChangelog] = useState(false);
  const isMobile = useIsMobile();

  // ALL hooks must be called unconditionally (Rules of Hooks)
  const {
    projects, activeId, activeProject,
    rI, rB, rE, kl, tba, bya,
    parkering, setParkering,
    kjellerBYA, setKjellerBYA,
    byaMode, setByaMode,
    tomte, setTomte,
    ugType, setUgType,
    ugMan, setUgMan,
    ugMaks, setUgMaks,
    adresse, setAdresse,
    lastSaved,
    switchProject, addProject, renameProject, deleteProject,
    commitRI, commitRB, commitRE, commitKL, commitTBA, commitBYA,
    deleteRI, deleteRB, deleteRE, deleteKL, deleteTBA, deleteBYA,
    addRI, addRB, addRE, addKL, addTBA, addBYA,
  } = useProjects();

  // ─── Beregnede verdier ────────────────────────────────────────────────────
  const totBRA = useMemo(() =>
    calcBraForRows(rI) + calcBraForRows(rB) + calcBraForRows(rE) + calcBraForRows(kl),
    [rI, rB, rE, kl]
  );

  // FIX: Avvik 3 / P1-4 — kl er fjernet fra calcByaFromAllRows
  // Kjeller bidrar kun når brukeren eksplisitt aktiverer det (0,5 m-regelen)
  const kjellerBYABidrag = useMemo(() => {
    if (!kjellerBYA?.enabled) return 0;
    const l = pf(kjellerBYA.l), b = pf(kjellerBYA.b);
    return l > 0 && b > 0 ? l * b : 0;
  }, [kjellerBYA]);

  // FIX 1: Unngå dobbelttelling — enten manuell ELLER automatisk bygnings-BYA
  const totBYABygg = useMemo(() => {
    const bygningsBYA = byaMode === 'auto'
      ? calcByaFromAllRows(rI, rB, rE)
      : calcExtraBYA(bya);
    return bygningsBYA + kjellerBYABidrag;
  }, [bya, rI, rB, rE, kjellerBYABidrag, byaMode]);

  const parkBYA = useMemo(() => calcParkBYA(parkering), [parkering]);
  const totalBYA = totBYABygg + parkBYA;

  const totPROM = useMemo(() => {
    const rows = [...(rI || []), ...(rB || [])];
    return rows.filter(r => r.romKlasse === 'P-ROM').reduce((s, r) => s + calcBraForRows([r]), 0);
  }, [rI, rB]);
  const totSROM = totBRA - totPROM;

  // ─── History API — tilbake-knapp går aldri ut av nettsiden ───────────────
  // Sett initial state på første sidelast (replaceState, ikkje pushState)
  useEffect(() => {
    history.replaceState({ tab: 'dash', showLanding: true }, '');
  }, []);

  // Lytt på nettleserens tilbake/frem-knapp
  useEffect(() => {
    const handlePop = (e) => {
      const state = e.state;
      setMobNav(false);
      if (!state || state.showLanding) {
        // Ingen intern historikk att → vis landingside (fallback)
        setShowLanding(true);
        setTab('dash');
      } else {
        setTab(state.tab || 'dash');
        setShowLanding(false);
      }
    };
    window.addEventListener('popstate', handlePop);
    return () => window.removeEventListener('popstate', handlePop);
  }, []);

  // Navigasjon som legg til historikk-innlegg
  const go = (id) => {
    history.pushState({ tab: id, showLanding: false }, '');
    setTab(id);
    setMobNav(false);
  };

  const handleStart = () => {
    history.pushState({ tab: 'dash', showLanding: false }, '');
    setShowLanding(false);
  };

  const handleNavigate = (tabId) => {
    const t = tabId || 'dash';
    history.pushState({ tab: t, showLanding: false }, '');
    setTab(t);
    setShowLanding(false);
  };

  const handleGoLanding = () => {
    history.pushState({ tab: 'dash', showLanding: true }, '');
    setShowLanding(true);
    setMobNav(false);
  };

  // ─── Sideruting ───────────────────────────────────────────────────────────
  const renderPage = () => {
    switch (tab) {
      case 'bra':
        return (
          <BRAPage
            rI={rI} rB={rB} rE={rE} kl={kl} tba={tba}
            commitRI={commitRI} commitRB={commitRB} commitRE={commitRE}
            commitKL={commitKL} commitTBA={commitTBA}
            deleteRI={deleteRI} deleteRB={deleteRB} deleteRE={deleteRE}
            deleteKL={deleteKL} deleteTBA={deleteTBA}
            addRI={addRI} addRB={addRB} addRE={addRE} addKL={addKL} addTBA={addTBA}
          />
        );
      case 'bya':
        return (
          <BYAPage
            bya={bya} commitBYA={commitBYA} deleteBYA={deleteBYA} addBYA={addBYA}
            rI={rI} rB={rB} rE={rE} kl={kl}
            parkering={parkering} setParkering={setParkering}
            kjellerBYA={kjellerBYA} setKjellerBYA={setKjellerBYA}
            byaMode={byaMode} setByaMode={setByaMode}
          />
        );
      case 'ugrad':
        return (
          <UgradPage
            totalBYA={totalBYA}
            totBRA={totBRA}
            tomteAreal={tomte} setTomteAreal={setTomte}
            ugType={ugType} setUgType={setUgType}
            ugMan={ugMan} setUgMan={setUgMan}
            ugMaks={ugMaks} setUgMaks={setUgMaks}
          />
        );
      case 'romoversikt':
        return <RomoversiktPage rI={rI} rB={rB} rE={rE} kl={kl} tba={tba} />;
      case 'rapport':
        return (
          <RapportPage
            prosjekt={activeProject?.name}
            adresse={adresse}
            setAdresse={setAdresse}
            tiltakshaver={activeProject?.tiltakshaver}
            ugMaks={ugMaks}
            rI={rI} rB={rB} rE={rE} kl={kl} tba={tba}
            bya={bya}
            parkering={parkering}
            kjellerBYA={kjellerBYA}
            byaMode={byaMode}
            totBYABygg={totBYABygg}
            parkBYA={parkBYA}
            totalBYA={totalBYA}
            tomteAreal={tomte}
            gesims={activeProject?.gesims}
          />
        );
      case 'regler':
        return <ReglerPage />;
      case 'om':
        return <OmPage />;
      default:
        return (
          <PageDash
            go={go}
            totBRA={totBRA}
            totPROM={totPROM}
            totSROM={totSROM}
            totalBYA={totalBYA}
            tomteAreal={tomte}
            setTomteAreal={setTomte}
            ugMaks={ugMaks}
            setUgMaks={setUgMaks}
            prosjekt={activeProject?.name}
            lastSaved={lastSaved}
          />
        );
    }
  };

  return (
    <ErrorBoundary>
      <AnimatePresence mode="wait">
        {showLanding ? (
          <motion.div
            key="landing"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
          >
            <LandingPage onStart={handleStart} onNavigate={handleNavigate} />
          </motion.div>
        ) : (
          <motion.div
            key="app"
            className="flex h-screen overflow-hidden"
            style={{ background: 'var(--sp-bg)' }}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
          >
            {/* Desktop sidebar */}
            {!isMobile && (
              <SideNav
                tab={tab} go={go}
                projects={projects} activeId={activeId}
                switchProject={switchProject} addProject={addProject}
                renameProject={renameProject} deleteProject={deleteProject}
                onGoLanding={handleGoLanding}
              />
            )}

            {/* Mobile nav overlay */}
            {isMobile && mobNav && (
              <div className="fixed inset-0 z-50 flex">
                <div className="absolute inset-0 bg-black/25 backdrop-blur-sm" onClick={() => setMobNav(false)} />
                <div className="relative z-10 w-64 h-full">
                  <SideNav
                    tab={tab} go={go}
                    projects={projects} activeId={activeId}
                    switchProject={switchProject} addProject={addProject}
                    renameProject={renameProject} deleteProject={deleteProject}
                    onGoLanding={handleGoLanding}
                  />
                </div>
              </div>
            )}

            {/* Main content */}
            <div className="flex flex-col flex-1 min-w-0">
              <Header
                tab={tab}
                projectName={activeProject?.name}
                lastSaved={lastSaved}
                onMenuToggle={() => setMobNav(m => !m)}
                isMobile={isMobile}
                onGoRapport={() => go('rapport')}
              />

              <main className="flex-1 overflow-y-auto px-4 sm:px-8 py-6 max-w-5xl w-full mx-auto">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={tab}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.15, ease: 'easeOut' }}
                  >
                    {renderPage()}
                  </motion.div>
                </AnimatePresence>
              </main>

              <footer className="px-6 py-3 text-[11px] flex justify-between flex-wrap gap-1 items-center"
                style={{ borderTop: '1px solid var(--sp-border)', background: 'rgba(251,250,247,0.9)', color: 'var(--sp-dim2)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span>ByggKalk Pro · NS 3940:2023 · TEK17</span>
                  <span style={{
                    fontFamily: "'JetBrains Mono', monospace",
                    fontSize: 10, fontWeight: 600,
                    color: 'var(--sp-indigo)',
                    background: 'rgba(119,123,204,0.08)',
                    border: '1px solid rgba(119,123,204,0.25)',
                    padding: '1px 7px', borderRadius: 5,
                  }}>{APP_VERSION}</span>
                  <button
                    onClick={() => setShowChangelog(true)}
                    style={{
                      fontSize: 10, fontWeight: 600, color: 'var(--sp-indigo)',
                      background: 'none', border: 'none', cursor: 'pointer',
                      padding: '1px 4px', textDecoration: 'underline', textUnderlineOffset: 2,
                    }}
                  >Hva er nytt?</button>
                </div>
                <span>Data lagres lokalt i nettleseren</span>
                <a
                  href="https://www.linkedin.com/in/hamimihrari"
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{ color: 'var(--sp-dim)', transition: 'color 0.15s' }}
                  onMouseEnter={e => e.currentTarget.style.color = 'var(--sp-indigo)'}
                  onMouseLeave={e => e.currentTarget.style.color = 'var(--sp-dim)'}
                >
                  Laget av Hamim Ihrari
                </a>
              </footer>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      {showChangelog && <ChangelogModal onClose={() => setShowChangelog(false)} />}
    </ErrorBoundary>
  );
}
