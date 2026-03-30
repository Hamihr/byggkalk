import { memo } from 'react';

const PAGE_LABELS = {
  dash:        'Oversikt',
  bra:         'Bruksareal (BRA)',
  bya:         'Bebygd areal (BYA)',
  ugrad:       'Utnyttelsesgrad',
  romoversikt: 'Romoversikt',
  rapport:     'Rapport & Eksport',
  regler:      'Regelverk',
};

export const Header = memo(function Header({ tab, projectName, lastSaved, onMenuToggle, isMobile }) {
  return (
    <header className="sticky top-0 z-10 bg-white/90 backdrop-blur border-b border-gray-200 px-4 sm:px-6 py-3">
      <div className="max-w-screen-xl mx-auto flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          {isMobile && (
            <button
              onClick={onMenuToggle}
              className="p-1.5 rounded-lg text-gray-500 hover:bg-gray-100 transition-colors"
            >
              <span className="material-icons">menu</span>
            </button>
          )}
          <div>
            <h1 className="text-sm font-semibold text-gray-900 leading-none">
              {PAGE_LABELS[tab] || tab}
            </h1>
            <p className="text-xs text-gray-400 mt-0.5">{projectName}</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {lastSaved && (
            <span className="text-xs text-gray-400 hidden sm:inline">
              Lagret {lastSaved}
            </span>
          )}
        </div>
      </div>
    </header>
  );
});
