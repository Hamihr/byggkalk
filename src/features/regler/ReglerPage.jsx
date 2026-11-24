import { memo, useState, useMemo } from 'react';
import { REGLER } from '../../constants/regler.js';

const KATEGORIER = ['Alle', ...new Set(REGLER.map(r => r.kat))];

function RegelKort({ regel }) {
  const [open, setOpen] = useState(false);
  const hasFormel = Array.isArray(regel.formel) && regel.formel.length > 0;

  return (
    <div
      className="card overflow-hidden cursor-pointer hover:shadow-md transition-shadow"
      onClick={() => setOpen(o => !o)}
    >
      <div className="flex items-center justify-between px-4 py-3">
        <div className="flex items-center gap-3">
          <span
            className="w-2 h-2 rounded-full flex-shrink-0"
            style={{ backgroundColor: regel.farge }}
          />
          <div>
            <span className="text-[10px] font-semibold uppercase tracking-wide"
              style={{ color: regel.farge }}>
              {regel.kat}
            </span>
            <h4 className="text-sm font-semibold text-gray-800 leading-snug">{regel.tittel}</h4>
          </div>
        </div>
        <div className="flex items-center gap-2 flex-shrink-0">
          {hasFormel && (
            <span className="text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded"
              style={{ background: `${regel.farge}18`, color: regel.farge, border: `1px solid ${regel.farge}40` }}>
              formel
            </span>
          )}
          <svg
            className={`w-4 h-4 text-gray-400 transition-transform ${open ? 'rotate-180' : ''}`}
            fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
          </svg>
        </div>
      </div>
      {open && (
        <div className="border-t border-gray-100 px-4 py-3 bg-gray-50 space-y-3">
          <p className="text-sm text-gray-700 leading-relaxed">{regel.tekst}</p>
          {hasFormel && (
            <div className="rounded-lg overflow-hidden border"
              style={{ borderColor: `${regel.farge}30` }}>
              {/* Formel-header */}
              <div className="px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider"
                style={{ background: `${regel.farge}12`, color: regel.farge }}>
                Formel
              </div>
              {/* Formellinjer */}
              <div className="divide-y" style={{ divideColor: `${regel.farge}15` }}>
                {regel.formel.map((linje, i) => (
                  <div key={i} className="flex items-start gap-3 px-3 py-2"
                    style={{ background: i % 2 === 0 ? 'white' : `${regel.farge}05` }}>
                    <span className="font-mono text-xs font-bold mt-0.5 flex-shrink-0"
                      style={{ color: regel.farge, opacity: 0.5, minWidth: 16 }}>
                      {i + 1}
                    </span>
                    <code
                      className="text-sm font-mono flex-1 break-all"
                      style={{ fontFamily: "'JetBrains Mono', 'Fira Mono', monospace", color: '#131331' }}>
                      {linje}
                    </code>
                    {regel.formelForklaring?.[i] && (
                      <span className="text-[11px] text-gray-500 leading-tight mt-0.5 text-right"
                        style={{ minWidth: 120, maxWidth: 180 }}>
                        {regel.formelForklaring[i]}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export const ReglerPage = memo(function ReglerPage() {
  const [kat, setKat]    = useState('Alle');
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    let res = REGLER;
    if (kat !== 'Alle') res = res.filter(r => r.kat === kat);
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      res = res.filter(r =>
        r.tittel.toLowerCase().includes(q) ||
        r.tekst.toLowerCase().includes(q) ||
        r.kat.toLowerCase().includes(q)
      );
    }
    return res;
  }, [kat, search]);

  return (
    <div className="space-y-5 pb-8">
      <div>
        <h2 className="text-xl font-bold text-gray-900 mb-1">Regelverksguide</h2>
        <p className="text-sm text-gray-500">NS 3940:2023 · TEK17 · Plan- og bygningsloven</p>
      </div>

      {/* Søk */}
      <div className="relative">
        <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400"
          fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
            d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
        </svg>
        <input
          type="text"
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder="Søk i regelverket..."
          className="input-field pl-9 w-full"
        />
      </div>

      {/* Kategorifilter */}
      <div className="flex gap-2 flex-wrap">
        {KATEGORIER.map(k => (
          <button
            key={k}
            onClick={() => setKat(k)}
            className={`text-xs px-3 py-1.5 rounded-full border font-semibold transition-colors ${
              kat === k
                ? 'bg-blue-600 text-white border-blue-600'
                : 'bg-white text-gray-600 border-gray-300 hover:border-blue-400'
            }`}
          >
            {k}
          </button>
        ))}
      </div>

      {/* Resultat-info */}
      <p className="text-xs text-gray-400">
        {filtered.length} av {REGLER.length} regler vises
      </p>

      {/* Regelkort */}
      <div className="space-y-3">
        {filtered.length === 0 ? (
          <div className="card px-4 py-10 text-center text-sm text-gray-400 italic">
            Ingen regler funnet for «{search}».
          </div>
        ) : (
          filtered.map(regel => <RegelKort key={regel.id} regel={regel} />)
        )}
      </div>

      {/* Bunntekst */}
      <div className="bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 text-xs text-gray-500">
        <p className="font-semibold mb-1">Kilder og ansvarsfraskrivelse</p>
        <p>
          Informasjonen er basert på NS 3940:2023, TEK17, plan- og bygningsloven og veilederen
          «Grad av utnytting» (Direktoratet for byggkvalitet, 2023). Reglene oppdateres jevnlig —
          kontroller alltid mot gjeldende reguleringsplan og aktuelle krav fra kommunen.
          ByggKalk Pro er et hjelpemiddel og erstatter ikke profesjonell rådgivning.
        </p>
      </div>
    </div>
  );
});
