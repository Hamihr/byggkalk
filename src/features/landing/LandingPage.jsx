import { memo } from 'react';

const FEATURES = [
  {
    icon: 'square_foot',
    title: 'BRA-beregning',
    desc: 'Innvendig, balkong, eksternt og kjeller etter NS 3940:2023',
    tag: 'NS 3940',
  },
  {
    icon: 'home_work',
    title: 'BYA-beregning',
    desc: 'Bebygd areal med parkering etter TEK17 paragraf 5-7',
    tag: 'TEK17',
  },
  {
    icon: 'thermostat',
    title: 'Utnyttelsesgrad',
    desc: '%-BYA med naboavstandskalkulator (pbl paragraf 29-4)',
    tag: 'pbl 29-4',
  },
  {
    icon: 'description',
    title: 'Rapport og eksport',
    desc: 'Profesjonell PDF og Excel med alle beregningsdata',
    tag: 'PDF / XLSX',
  },
];

export const LandingPage = memo(function LandingPage({ onStart }) {
  return (
    <div
      className="min-h-screen flex flex-col text-slate-800"
      style={{
        backgroundColor: '#f8fafc',
        backgroundImage:
          'linear-gradient(rgba(148,163,184,.15) 1px, transparent 1px), linear-gradient(90deg, rgba(148,163,184,.15) 1px, transparent 1px)',
        backgroundSize: '24px 24px',
      }}
    >
      {/* ── Header ── */}
      <header className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-white/70 backdrop-blur-sm">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 bg-blue-800 rounded-lg flex items-center justify-center">
            <span className="material-icons text-white text-lg">architecture</span>
          </div>
          <div>
            <span className="text-sm font-bold text-slate-900 leading-none block">ByggKalk</span>
            <span className="text-[10px] text-blue-700 font-semibold tracking-widest uppercase">Pro</span>
          </div>
        </div>
        <a
          href="https://www.byggnexus.com/"
          target="_blank"
          rel="noopener noreferrer"
          className="text-xs text-slate-500 hover:text-blue-800 transition-colors flex items-center gap-1 font-medium"
        >
          ByggNexus
          <span className="material-icons text-xs">open_in_new</span>
        </a>
      </header>

      {/* ── Hero ── */}
      <main className="flex-1 flex flex-col items-center justify-center px-6 py-16 text-center">
        {/* Standard-badge */}
        <div className="inline-flex items-center gap-2 border border-blue-200 bg-blue-50 rounded-full px-3 py-1 mb-6">
          <span className="w-1.5 h-1.5 bg-blue-700 rounded-full" />
          <span className="text-xs text-blue-700 font-semibold tracking-wide">NS 3940:2023 · TEK17</span>
        </div>

        <h1 className="text-3xl sm:text-4xl font-bold text-slate-900 leading-tight max-w-2xl mb-4">
          Presisjonsberegning av{' '}
          <span className="text-blue-800">BRA</span> og{' '}
          <span className="text-amber-600">BYA</span>{' '}
          etter norske standarder
        </h1>

        <p className="text-slate-500 text-sm sm:text-base max-w-xl mb-2 leading-relaxed">
          Faglig verktøy for raske og nøyaktige beregninger av bruksareal og bebygd areal.
          Eksporter profesjonelle rapporter i PDF og Excel.
        </p>
        <p className="text-slate-400 text-xs mb-8">
          Utviklet av Hamim Ihrari, byggfagstudent ved Fagskolen i Oslo
        </p>

        <button
          onClick={onStart}
          className="inline-flex items-center gap-2 bg-blue-800 hover:bg-blue-700 text-white font-bold px-7 py-3 rounded-lg text-base transition-colors shadow-md shadow-blue-900/20 border border-blue-900"
        >
          Kom i gang
          <span className="material-icons text-xl">arrow_forward</span>
        </button>

        <p className="text-xs text-slate-400 mt-3">Ingen registrering - data lagres lokalt i nettleseren</p>

        {/* ── Feature-kort ── */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-16 max-w-3xl w-full">
          {FEATURES.map(f => (
            <div
              key={f.title}
              className="bg-white border border-slate-200 rounded-lg p-4 text-left shadow-sm hover:border-blue-300 hover:shadow-md transition-all"
            >
              <div className="flex items-start justify-between mb-2">
                <span className="material-icons text-blue-700 text-xl">{f.icon}</span>
                <span className="text-[10px] font-semibold text-slate-400 border border-slate-200 rounded px-1.5 py-0.5 bg-slate-50">
                  {f.tag}
                </span>
              </div>
              <p className="text-xs font-bold text-slate-800 mb-1">{f.title}</p>
              <p className="text-[11px] text-slate-500 leading-relaxed">{f.desc}</p>
            </div>
          ))}
        </div>
      </main>

      {/* ── Footer ── */}
      <footer className="border-t border-slate-200 bg-white/70 backdrop-blur-sm px-6 py-7">
        <div className="max-w-3xl mx-auto grid sm:grid-cols-2 gap-6">
          {/* Utvikler */}
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-full bg-blue-800 flex items-center justify-center flex-shrink-0 text-white font-bold text-sm">
              HI
            </div>
            <div>
              <p className="text-sm font-semibold text-slate-900">Hamim Ihrari</p>
              <p className="text-xs text-slate-500">Byggfagstudent ved Fagskolen i Oslo</p>
              <a
                href="mailto:hamimihrari@gmail.com"
                className="text-xs text-blue-700 hover:underline mt-0.5 block"
              >
                hamimihrari@gmail.com
              </a>
            </div>
          </div>

          {/* ByggNexus */}
          <a
            href="https://www.byggnexus.com/"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-start gap-3 group"
          >
            <div className="w-10 h-10 rounded-lg bg-emerald-700 flex items-center justify-center flex-shrink-0">
              <span className="material-icons text-white text-xl">construction</span>
            </div>
            <div>
              <p className="text-sm font-semibold text-slate-900 group-hover:text-emerald-700 transition-colors flex items-center gap-1">
                ByggNexus
                <span className="material-icons text-xs text-slate-400">open_in_new</span>
              </p>
              <p className="text-xs text-slate-500 leading-relaxed">
                Sjekk ogsa ut ByggNexus - et annet verktoy for byggebransjen utviklet av Hamim Ihrari
              </p>
            </div>
          </a>
        </div>

        <div className="max-w-3xl mx-auto mt-5 pt-4 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-400">
          <span>ByggKalk Pro · NS 3940:2023 · TEK17</span>
          <span>Data lagres lokalt i nettleseren</span>
        </div>
      </footer>
    </div>
  );
});
