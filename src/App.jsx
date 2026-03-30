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

// ─── Oversikts-side (dashboard) ──────────────────────────────────────────────
const PageDash = memo(function PageDash({ go, totBRA, totalBYA, tomteAreal, prosjekt, lastSaved }) {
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
          ByggKalk Pro - NS 3940:2023 - TEK17
          {lastSaved && <span className="ml-3 text-green-600 font-medium">Autolagret kl. {lastSaved}</span>}
        </p>
      </div>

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

      {/* Om ByggKalk Pro */}
      <div className="card p-5">
        <div className="flex items-start gap-4">
          <div className="w-10 h-10 rounded-full bg-blue-600 flex items-center justify-center flex-shrink-0">
            <span className="text-white text-sm font-bold">HI</span>
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold text-gray-900">Hamim Ihrari</p>
            <p className="text-xs text-gray-500">Byggfagstudent ved Fagskolen i Oslo</p>
            <p className="text-xs text-gray-600 mt-2 leading-relaxed">
              ByggKalk Pro er et verktoy for raske og noyaktige byggtekniske beregninger i henhold til norske standarder.
            </p>
            <button onClick={() => go('om')} className="text-xs text-blue-600 hover:underline font-medium mt-1">
              Les mer om prosjektet
            </button>
          </div>
        </div>
      </div>

      {/* ByggNexus-banner */}
      <a href="https://www.byggnexus.com/" target="_blank" rel="noopener noreferrer"
        className="flex items-center gap-3 card p-4 border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 transition-colors">
        <div className="w-9 h-9 bg-emerald-600 rounded-lg flex items-center justify-center flex-shrink-0">
          <span className="material-icons text-white text-base">construction</span>
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold text-emerald-800">Sjekk ogsa ut ByggNexus</p>
          <p className="text-xs text-emerald-600 mt-0.5">Et annet verktoy for byggebransjen utviklet av Hamim Ihrari</p>
        </div>
        <span className="material-icons text-emerald-500">open_in_new</span>
      </a>

      <div className="bg-blue-50 border border-blue-200 rounded-xl px-4 py-3 text-sm text-blue-800">
        <span className="font-semibold">NS 3940:2023 og TEK17: </span>
        BYA males fra utsiden av yttervegg. Alle overbygde arealer teller 100 % (paragraf 5-2).
        BRA males fra innside av yttervegg. Takhøyde minimum 1,9 m (paragraf 5-1).
      </div>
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
            totalBYA={totalBYA}
            tomteAreal={tomte}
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
