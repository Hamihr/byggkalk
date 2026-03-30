import { memo, useState, useMemo } from 'react';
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
        <div className="w-24 h-24 rounded-full border-4 border-slate-200 flex items-center justify-center">
          <span className="text-xs text-slate-400 text-center leading-tight">Ingen<br />data</span>
        </div>
        <span className="text-[10px] text-slate-400">BRA ikke registrert</span>
      </div>
    );
  }
  const pPct = (prom / total) * 100;
  const sPct = (srom / total) * 100;

  return (
    <div className="flex flex-col items-center gap-2">
      <div className="relative w-24 h-24 flex-shrink-0">
        <svg viewBox="0 0 36 36" className="w-full h-full" style={{ transform: 'rotate(-90deg)' }}>
          {/* Bakgrunnssirkel */}
          <circle cx="18" cy="18" r="15.9" fill="none" stroke="#e2e8f0" strokeWidth="3.8" />
          {/* P-ROM bue */}
          <circle cx="18" cy="18" r="15.9" fill="none" stroke="#1d4ed8" strokeWidth="3.8"
            pathLength="100"
            strokeDasharray={`${pPct} ${100 - pPct}`}
            style={{ transition: 'stroke-dasharray 0.5s ease-in-out' }} />
          {/* S-ROM bue */}
          <circle cx="18" cy="18" r="15.9" fill="none" stroke="#94a3b8" strokeWidth="3.8"
            pathLength="100"
            strokeDasharray={`${sPct} ${100 - sPct}`}
            strokeDashoffset={`${-pPct}`}
            style={{ transition: 'stroke-dasharray 0.5s ease-in-out, stroke-dashoffset 0.5s ease-in-out' }} />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
          <span className="text-sm font-bold text-gray-900 leading-none">{total.toFixed(1)}</span>
          <span className="text-[9px] text-gray-500 mt-0.5">m² BRA</span>
        </div>
      </div>
      {/* Tegnforklaring */}
      <div className="flex flex-col gap-1 text-xs">
        <div className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-sm bg-blue-700 flex-shrink-0" />
          <span className="text-gray-600">P-ROM {prom.toFixed(1)} m² ({pPct.toFixed(0)}%)</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-sm bg-slate-400 flex-shrink-0" />
          <span className="text-gray-600">S-ROM {srom.toFixed(1)} m² ({sPct.toFixed(0)}%)</span>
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
    ? (pctAvGrense > 100 ? 'bg-red-600' : pctAvGrense > 80 ? 'bg-orange-500' : 'bg-blue-700')
    : 'bg-blue-700';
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
          <div className="h-4 bg-slate-100 rounded-md overflow-hidden">
            <div
              className={`h-full rounded-md transition-all duration-500 ease-in-out ${barColor}`}
              style={{ width: `${barW}%` }}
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

// ─── Oversikts-side (dashboard) ──────────────────────────────────────────────
const PageDash = memo(function PageDash({
  go, totBRA, totPROM, totSROM, totalBYA,
  tomteAreal, setTomteAreal, ugMaks, setUgMaks,
  prosjekt, lastSaved,
}) {
  const ta  = pf(tomteAreal);
  const pct = ta > 0 ? (totalBYA / ta) * 100 : null;

  const cards = [
    { label: 'Total BRA',   value: totBRA > 0 ? `${totBRA.toFixed(2)} m²` : '',     color: 'bg-blue-50 border-blue-200 text-blue-700',      icon: 'square_foot',  id: 'bra' },
    { label: 'Total BYA',   value: totalBYA > 0 ? `${totalBYA.toFixed(2)} m²` : '', color: 'bg-amber-50 border-amber-200 text-amber-700',   icon: 'home_work',    id: 'bya' },
    { label: '%-BYA',       value: pct !== null ? `${pct.toFixed(1)} %` : '',        color: 'bg-green-50 border-green-200 text-green-700',   icon: 'thermostat',   id: 'ugrad' },
    { label: 'Romoversikt', value: 'Se detaljer',                                    color: 'bg-purple-50 border-purple-200 text-purple-700', icon: 'table_rows',  id: 'romoversikt' },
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
          <button key={c.id} onClick={() => go(c.id)}
            className={`card p-4 text-left border ${c.color} hover:shadow-md transition-all`}>
            <span className="material-icons text-2xl mb-2 block">{c.icon}</span>
            <p className="text-xs font-semibold text-gray-500 mb-1">{c.label}</p>
            <p className="text-lg font-bold">{c.value || <span className="text-gray-300 text-sm font-normal">Ikke registrert</span>}</p>
          </button>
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
            <button key={s.id} onClick={() => go(s.id)}
              className="border border-gray-200 rounded-xl p-3 text-left hover:border-blue-300 hover:bg-blue-50 transition-colors">
              <p className="text-sm font-semibold text-gray-800">{s.label}</p>
              <p className="text-xs text-gray-500 mt-0.5">{s.sub}</p>
            </button>
          ))}
        </div>
      </div>

      {/* ByggNexus-banner */}
      <a href="https://www.byggnexus.com/" target="_blank" rel="noopener noreferrer"
        className="flex items-center gap-3 card p-4 border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 transition-colors">
        <div className="w-9 h-9 bg-emerald-600 rounded-lg flex items-center justify-center flex-shrink-0">
          <span className="material-icons text-white text-base">construction</span>
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold text-emerald-800">Sjekk også ut ByggNexus</p>
          <p className="text-xs text-emerald-600 mt-0.5">Et annet verktøy for byggebransjen utviklet av Hamim Ihrari</p>
        </div>
        <span className="material-icons text-emerald-500">open_in_new</span>
      </a>
    </div>
  );
});

// ─── App ─────────────────────────────────────────────────────────────────────
export default function App() {
  const [showLanding, setShowLanding] = useState(true);
  const [tab, setTab] = useState('dash');
  const [mobNav, setMobNav] = useState(false);
  const isMobile = useIsMobile();

  // ALL hooks must be called unconditionally (Rules of Hooks)
  const {
    projects, activeId, activeProject,
    rI, rB, rE, kl, tba, bya,
    parkering, setParkering,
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

  const totBYABygg = useMemo(() =>
    calcExtraBYA(bya) + calcByaFromAllRows(rI, rB, rE, kl),
    [bya, rI, rB, rE, kl]
  );

  const parkBYA = useMemo(() => calcParkBYA(parkering), [parkering]);
  const totalBYA = totBYABygg + parkBYA;

  const totPROM = useMemo(() => {
    const rows = [...(rI || []), ...(rB || [])];
    return rows.filter(r => r.romKlasse === 'P-ROM').reduce((s, r) => s + calcBraForRows([r]), 0);
  }, [rI, rB]);
  const totSROM = totBRA - totPROM;

  const go = (id) => { setTab(id); setMobNav(false); };

  // Landing page shown first — all hooks already called above
  if (showLanding) {
    return <LandingPage onStart={() => setShowLanding(false)} />;
  }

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
          />
        );
      case 'ugrad':
        return (
          <UgradPage
            totalBYA={totalBYA}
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
      <div className="flex h-screen bg-gray-50 overflow-hidden">
        {/* Desktop sidebar */}
        {!isMobile && (
          <SideNav
            tab={tab} go={go}
            projects={projects} activeId={activeId}
            switchProject={switchProject} addProject={addProject}
            renameProject={renameProject} deleteProject={deleteProject}
            onGoLanding={() => setShowLanding(true)}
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
                onGoLanding={() => { setShowLanding(true); setMobNav(false); }}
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
          />

          <main className="flex-1 overflow-y-auto px-4 sm:px-8 py-6 max-w-5xl w-full mx-auto">
            {renderPage()}
          </main>

          <footer className="px-6 py-3 border-t border-gray-200 bg-white text-[11px] text-gray-400 flex justify-between flex-wrap gap-1">
            <span>ByggKalk Pro · NS 3940:2023 · TEK17</span>
            <span>Data lagres lokalt i nettleseren</span>
          </footer>
        </div>
      </div>
    </ErrorBoundary>
  );
}
