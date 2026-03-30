import { memo } from 'react';

export const OmPage = memo(function OmPage() {
  return (
    <div className="space-y-6 pb-8 max-w-2xl">
      <div>
        <h2 className="text-xl font-bold text-gray-900 mb-1">Om ByggKalk Pro</h2>
        <p className="text-sm text-gray-500">Verktøy for byggtekniske beregninger etter norske standarder</p>
      </div>

      {/* Seksjon 1: Presisjon */}
      <div className="card p-6 space-y-2">
        <h3 className="text-base font-bold text-gray-900">Presisjon i hver kvadratmeter</h3>
        <p className="text-sm text-gray-600 leading-relaxed">
          ByggKalk Pro ble utviklet med ett tydelig mål: Å gjøre beregning av bruksareal (BRA) og
          bebygd areal (BYA) mer nøyaktig, effektivt og oversiktlig. Arealoppmåling kan være et
          minefelt av unntak og tolkninger, men dette verktøyet er bygget for å sikre at alle
          utregninger er i strengt samsvar med de nyeste kravene i NS 3940:2023 og TEK17.
        </p>
      </div>

      {/* Seksjon 2: Utvikler */}
      <div className="card p-6 space-y-4">
        <h3 className="text-base font-bold text-gray-900">Utviklet for bransjen, bygget på fagkunnskap</h3>
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-full bg-blue-700 flex items-center justify-center flex-shrink-0">
            <span className="text-white text-xl font-bold">HI</span>
          </div>
          <div>
            <p className="text-sm font-semibold text-gray-900">Hamim Ihrari</p>
            <p className="text-sm text-gray-500">Byggfagstudent ved Fagskolen i Oslo</p>
            <a
              href="mailto:hamimihrari@gmail.com"
              className="text-sm text-blue-600 hover:underline font-medium"
            >
              hamimihrari@gmail.com
            </a>
          </div>
        </div>
        <p className="text-sm text-gray-600 leading-relaxed">
          Verktøyet er utviklet av Hamim Ihrari, byggfagstudent ved Fagskolen i Oslo. Med en dyp
          forståelse for konstruksjon, statikk og norske byggeregler, er ByggKalk Pro designet for
          å være akkurat det fagfolk og studenter trenger: Et pålitelig verktøy som fjerner tvil,
          reduserer menneskelige feil og genererer klare rapporter.
        </p>
      </div>

      {/* Seksjon 3: ByggNexus */}
      <div className="card p-6 space-y-3">
        <h3 className="text-base font-bold text-gray-900">En del av noe større</h3>
        <p className="text-sm text-gray-600 leading-relaxed">
          ByggKalk Pro er mer enn bare en frittstående kalkulator; det er en del av et voksende
          digitalt økosystem for byggebransjen. Utforsk gjerne søsterplattformen ByggNexus for
          flere løsninger som forenkler en kompleks byggehverdag.
        </p>
        <a
          href="https://www.byggnexus.com/"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold px-4 py-2 rounded-lg transition-colors"
        >
          <span className="material-icons text-base">construction</span>
          Besøk ByggNexus
          <span className="material-icons text-base">open_in_new</span>
        </a>
      </div>

      {/* Viktig merknad */}
      <div className="bg-amber-50 border border-amber-200 rounded-xl px-4 py-4 text-sm text-amber-800">
        <p className="font-semibold mb-1">Viktig merknad</p>
        <p className="leading-relaxed">
          Dette er et pedagogisk verktøy for studenter. Alle kritiske beregninger i reelle
          prosjekter må kontrolleres mot gjeldende standarder og utføres av ansvarlig prosjekterende.
        </p>
      </div>

      {/* Standarder-oversikt */}
      <div className="bg-blue-50 border border-blue-100 rounded-xl px-4 py-3 text-xs text-blue-700 space-y-1">
        <p><span className="font-semibold">Standarder:</span> NS 3940:2023, TEK17, plan- og bygningsloven</p>
        <p><span className="font-semibold">Beregninger:</span> BRA, BYA, BTA, TBA, utnyttelsesgrad, naboavstand</p>
        <p><span className="font-semibold">Eksport:</span> PDF (jsPDF) og Excel (.xlsx)</p>
        <p><span className="font-semibold">Lagring:</span> Data lagres lokalt i nettleseren og deles ikke med tredjeparter</p>
      </div>
    </div>
  );
});
