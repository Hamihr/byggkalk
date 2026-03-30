import { memo } from 'react';

export const OmPage = memo(function OmPage() {
  return (
    <div className="space-y-5 pb-8 max-w-2xl">
      <div>
        <h2 className="text-xl font-bold text-gray-900 mb-1">Om ByggKalk Pro</h2>
        <p className="text-sm text-gray-500">Verktoy for byggtekniske beregninger etter norske standarder</p>
      </div>

      {/* Utviklerinfo */}
      <div className="card p-6 space-y-4">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-full bg-blue-600 flex items-center justify-center flex-shrink-0">
            <span className="text-white text-xl font-bold">HI</span>
          </div>
          <div>
            <h3 className="text-base font-bold text-gray-900">Hamim Ihrari</h3>
            <p className="text-sm text-gray-500">Byggfagstudent ved Fagskolen i Oslo</p>
            <a
              href="mailto:hamimihrari@gmail.com"
              className="text-sm text-blue-600 hover:underline font-medium"
            >
              hamimihrari@gmail.com
            </a>
          </div>
        </div>

        <div className="border-t border-gray-100 pt-4 text-sm text-gray-600 leading-relaxed">
          <p>
            ByggKalk Pro er et verktoy for raske og noyaktige byggtekniske beregninger i henhold
            til norske standarder (NS 3940:2023 og TEK17). Verktoyets malsetting er a gjore
            tekniske arealberegninger tilgjengelig og korrekt for studenter, fagarbeidere og
            prosjekterende i byggebransjen.
          </p>
        </div>

        <div className="bg-blue-50 border border-blue-100 rounded-xl px-4 py-3 text-xs text-blue-700 space-y-1">
          <p><span className="font-semibold">Standarder:</span> NS 3940:2023, TEK17, plan- og bygningsloven</p>
          <p><span className="font-semibold">Beregninger:</span> BRA, BYA, BTA, TBA, utnyttelsesgrad, naboavstand</p>
          <p><span className="font-semibold">Eksport:</span> PDF (jsPDF) og Excel (.xlsx)</p>
        </div>
      </div>

      {/* ByggNexus */}
      <div className="card p-6 space-y-3">
        <div className="flex items-center gap-2 mb-1">
          <div className="w-8 h-8 bg-emerald-600 rounded-lg flex items-center justify-center">
            <span className="material-icons text-white text-base">construction</span>
          </div>
          <h3 className="text-base font-bold text-gray-900">ByggNexus</h3>
          <span className="text-[10px] font-semibold px-2 py-0.5 bg-emerald-100 text-emerald-700 rounded-full border border-emerald-200">
            Sosterverktoy
          </span>
        </div>
        <p className="text-sm text-gray-600 leading-relaxed">
          Sjekk ogsa ut ByggNexus - et annet verktoy for byggebransjen utviklet av Hamim Ihrari.
          ByggNexus tilbyr ytterligere funksjonalitet for prosjekterende og fagarbeidere i norsk byggebransje.
        </p>
        <a
          href="https://www.byggnexus.com/"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold px-4 py-2 rounded-lg transition-colors"
        >
          Besok ByggNexus
          <span className="material-icons text-base">open_in_new</span>
        </a>
      </div>

      {/* Ansvarsfraskrivelse */}
      <div className="bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 text-xs text-gray-500">
        <p className="font-semibold mb-1">Ansvarsfraskrivelse</p>
        <p>
          ByggKalk Pro er et hjelpemiddel og erstatter ikke profesjonell radgivning fra sivilingeniorer
          eller arkitekter. Kontroller alltid resultater mot gjeldende reguleringsplan og lokale
          byggeforskrifter. Data lagres lokalt i nettleseren din og deles ikke med tredjeparter.
        </p>
      </div>
    </div>
  );
});
