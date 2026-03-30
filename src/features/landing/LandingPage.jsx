import { memo } from 'react';

const FEATURES = [
  { icon: 'square_foot',  title: 'BRA-beregning',      desc: 'Innvendig, balkong, eksternt og kjeller etter NS 3940' },
  { icon: 'home_work',    title: 'BYA-beregning',       desc: 'Bebygd areal med parkering etter TEK17 § 5-7' },
  { icon: 'thermostat',   title: 'Utnyttelsesgrad',     desc: '%-BYA med advarsel og naboavstand (pbl § 29-4)' },
  { icon: 'description',  title: 'Rapport og eksport',  desc: 'Profesjonell PDF og Excel (.xlsx) med alle data' },
];

export const LandingPage = memo(function LandingPage({ onStart }) {
  return (
    <div className="min-h-screen bg-gray-950 text-white flex flex-col" style={{
      backgroundImage: `radial-gradient(circle at 1px 1px, rgba(255,255,255,0.04) 1px, transparent 0)`,
      backgroundSize: '32px 32px',
    }}>
      {/* Topplinje */}
      <header className="flex items-center justify-between px-6 py-4 border-b border-white/10">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
            <span className="material-icons text-white text-lg">architecture</span>
          </div>
          <div>
            <span className="text-sm font-bold text-white leading-none block">ByggKalk</span>
            <span className="text-[10px] text-blue-400 font-medium">Pro</span>
          </div>
        </div>
        <a
          href="https://www.byggnexus.com/"
          target="_blank"
          rel="noopener noreferrer"
          className="text-xs text-gray-400 hover:text-white transition-colors flex items-center gap-1"
        >
          ByggNexus
          <span className="material-icons text-xs">open_in_new</span>
        </a>
      </header>

      {/* Hero */}
      <main className="flex-1 flex flex-col items-center justify-center px-6 py-16 text-center">
        <div className="inline-flex items-center gap-2 bg-blue-950 border border-blue-800 rounded-full px-3 py-1 mb-6">
          <span className="w-1.5 h-1.5 bg-blue-400 rounded-full animate-pulse" />
          <span className="text-xs text-blue-300 font-medium">NS 3940:2023 og TEK17</span>
        </div>

        <h1 className="text-3xl sm:text-4xl font-bold text-white leading-tight max-w-2xl mb-4">
          Presisjonsberegning av{' '}
          <span className="text-blue-400">BRA</span> og{' '}
          <span className="text-amber-400">BYA</span>{' '}
          etter norske standarder
        </h1>

        <p className="text-gray-400 text-sm sm:text-base max-w-xl mb-8 leading-relaxed">
          Et faglig verktøy for raske og nøyaktige beregninger av bruksareal og bebygd areal.
          Eksporter profesjonelle rapporter i PDF og Excel.
        </p>

        <button
          onClick={onStart}
          className="inline-flex items-center gap-2 bg-blue-600 hover:bg-blue-500 text-white font-bold px-6 py-3 rounded-xl text-base transition-all shadow-lg shadow-blue-900/40 hover:shadow-blue-700/50 hover:-translate-y-0.5"
        >
          Kom i gang
          <span className="material-icons text-xl">arrow_forward</span>
        </button>

        <p className="text-xs text-gray-600 mt-3">Ingen registrering - data lagres lokalt</p>

        {/* Funksjonskort */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-16 max-w-3xl w-full">
          {FEATURES.map(f => (
            <div key={f.title} className="bg-white/5 border border-white/10 rounded-xl p-4 text-left hover:bg-white/8 transition-colors">
              <span className="material-icons text-blue-400 text-xl mb-2 block">{f.icon}</span>
              <p className="text-xs font-semibold text-white mb-1">{f.title}</p>
              <p className="text-[11px] text-gray-500 leading-relaxed">{f.desc}</p>
            </div>
          ))}
        </div>
      </main>

      {/* Utviklerinfo + ByggNexus */}
      <footer className="border-t border-white/10 px-6 py-8">
        <div className="max-w-3xl mx-auto grid sm:grid-cols-2 gap-6">
          {/* Utvikler */}
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-full bg-blue-800 flex items-center justify-center flex-shrink-0 text-white font-bold text-sm">
              HI
            </div>
            <div>
              <p className="text-sm font-semibold text-white">Hamim Ihrari</p>
              <p className="text-xs text-gray-400">Byggfagstudent ved Fagskolen i Oslo</p>
              <a href="mailto:hamimihrari@gmail.com" className="text-xs text-blue-400 hover:underline mt-0.5 block">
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
            <div className="w-10 h-10 rounded-lg bg-emerald-800 flex items-center justify-center flex-shrink-0">
              <span className="material-icons text-emerald-300 text-xl">construction</span>
            </div>
            <div>
              <p className="text-sm font-semibold text-white group-hover:text-emerald-300 transition-colors flex items-center gap-1">
                ByggNexus
                <span className="material-icons text-xs text-gray-500">open_in_new</span>
              </p>
              <p className="text-xs text-gray-400 leading-relaxed">
                Sjekk også ut ByggNexus - et annet verktøy for byggebransjen utviklet av Hamim Ihrari
              </p>
            </div>
          </a>
        </div>
      </footer>
    </div>
  );
});
