import { memo, useState } from 'react';

const NAV = [
  { id: 'dash',        label: 'Oversikt',       icon: 'dashboard' },
  { id: 'bra',         label: 'BRA',             icon: 'square_foot' },
  { id: 'bya',         label: 'BYA',             icon: 'home_work' },
  { id: 'ugrad',       label: 'U-grad',          icon: 'thermostat' },
  { id: 'romoversikt', label: 'Romoversikt',     icon: 'table_rows' },
  { id: 'rapport',     label: 'Rapport',         icon: 'description' },
  { id: 'regler',      label: 'Regelverk',       icon: 'gavel' },
  { id: 'om',          label: 'Om',              icon: 'info' },
];

export const SideNav = memo(function SideNav({
  tab, go, projects, activeId, switchProject, addProject, renameProject, deleteProject, onGoLanding,
}) {
  const [editingId, setEditingId] = useState(null);
  const [tempName,  setTempName]  = useState('');

  return (
    <aside className="flex flex-col h-full bg-white border-r border-gray-200 w-64">
      {/* Logo — klikk for å gå tilbake til landingssiden */}
      <button
        onClick={onGoLanding}
        className="px-5 py-4 border-b border-gray-100 text-left w-full hover:bg-gray-50 transition-colors group"
        title="Gå til forsiden"
      >
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center group-hover:bg-blue-700 transition-colors">
            <span className="material-icons text-white text-lg">architecture</span>
          </div>
          <div>
            <p className="text-sm font-bold text-gray-900 leading-none">ByggKalk</p>
            <p className="text-[10px] text-gray-400 font-medium">Pro · NS 3940</p>
          </div>
        </div>
      </button>

      {/* Prosjekter */}
      <div className="px-3 pt-3 pb-2">
        <div className="flex items-center justify-between mb-1.5">
          <span className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider px-1">Prosjekter</span>
          <button
            onClick={addProject}
            className="w-5 h-5 flex items-center justify-center rounded text-gray-400 hover:text-blue-600 hover:bg-blue-50 transition-colors"
            title="Nytt prosjekt"
          >
            <span className="material-icons text-base">add</span>
          </button>
        </div>

        <div className="space-y-0.5 max-h-40 overflow-y-auto">
          {projects.map(p => (
            <div
              key={p.id}
              onClick={() => switchProject(p.id)}
              className={`flex items-center gap-1.5 px-2 py-1.5 rounded-lg cursor-pointer group transition-colors ${
                p.id === activeId ? 'bg-blue-50 text-blue-700' : 'text-gray-600 hover:bg-gray-50'
              }`}
            >
              <span className={`material-icons text-sm flex-shrink-0 ${p.id === activeId ? 'text-blue-500' : 'text-gray-400'}`}>
                folder
              </span>

              {editingId === p.id ? (
                <input
                  autoFocus
                  className="flex-1 text-xs bg-white border border-blue-300 rounded px-1 py-0.5 outline-none"
                  value={tempName}
                  onChange={e => setTempName(e.target.value)}
                  onBlur={() => { renameProject(p.id, tempName || p.name); setEditingId(null); }}
                  onKeyDown={e => {
                    if (e.key === 'Enter') { renameProject(p.id, tempName || p.name); setEditingId(null); }
                    if (e.key === 'Escape') setEditingId(null);
                  }}
                  onClick={e => e.stopPropagation()}
                />
              ) : (
                <span
                  className="flex-1 text-xs font-medium truncate"
                  onDoubleClick={e => { e.stopPropagation(); setEditingId(p.id); setTempName(p.name); }}
                >
                  {p.name}
                </span>
              )}

              <button
                onClick={e => { e.stopPropagation(); deleteProject(p.id); }}
                className="opacity-0 group-hover:opacity-100 text-gray-400 hover:text-red-500 transition-all ml-auto flex-shrink-0"
              >
                <span className="material-icons text-sm">close</span>
              </button>
            </div>
          ))}
        </div>
      </div>

      <div className="mx-3 border-t border-gray-100 my-1" />

      {/* Navigasjon */}
      <nav className="flex-1 px-3 py-2 space-y-0.5 overflow-y-auto">
        <span className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider px-1 block mb-1.5">
          Beregninger
        </span>
        {NAV.map(item => (
          <button
            key={item.id}
            onClick={() => go(item.id)}
            className={`w-full flex items-center gap-2.5 px-2 py-2 rounded-lg text-sm font-medium transition-colors ${
              tab === item.id
                ? 'bg-blue-600 text-white shadow-sm'
                : 'text-gray-600 hover:bg-gray-100'
            }`}
          >
            <span className={`material-icons text-lg ${tab === item.id ? 'text-white' : 'text-gray-400'}`}>
              {item.icon}
            </span>
            {item.label}
          </button>
        ))}
      </nav>

      {/* Footer */}
      <div className="px-4 py-3 border-t border-gray-100 space-y-2">
        <p className="text-[10px] text-gray-400 text-center">Data lagres lokalt i nettleseren</p>
        <a
          href="https://www.byggnexus.com/"
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-1.5 px-2 py-1.5 rounded-lg text-emerald-700 hover:bg-emerald-50 transition-colors w-full"
        >
          <span className="material-icons text-sm text-emerald-600">construction</span>
          <span className="text-xs font-semibold">Besøk ByggNexus</span>
          <span className="material-icons text-xs text-emerald-400 ml-auto">open_in_new</span>
        </a>
      </div>
    </aside>
  );
});
