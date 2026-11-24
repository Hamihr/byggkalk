import { memo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

// Spectrum palette tokens (matched to design-a-calc)
const T = {
  bg:         '#ffffff',
  bg2:        '#fdfcf8',
  indigo:     '#777BCC',
  indigoSoft: 'rgba(119,123,204,0.10)',
  indigoBd:   'rgba(119,123,204,0.35)',
  indigoT:    '#3e4790',
  indigoDark: '#5a5fb8',
  text:       '#131331',
  dim:        '#5a5d7e',
  dim2:       '#8e90a8',
  border:     'rgba(19,19,49,0.08)',
  borderMd:   'rgba(19,19,49,0.14)',
  peachSoft:  'rgba(255,189,133,0.18)',
  peachBd:    'rgba(255,189,133,0.50)',
  peachT:     '#a36531',
  iceSoft:    'rgba(210,240,255,0.50)',
};

const NAV = [
  { id: 'dash',        label: 'Oversikt',     icon: 'dashboard' },
  { id: 'bra',         label: 'BRA',          icon: 'square_foot' },
  { id: 'bya',         label: 'BYA',          icon: 'home_work' },
  { id: 'ugrad',       label: 'U-grad',       icon: 'thermostat' },
  { id: 'romoversikt', label: 'Romoversikt',  icon: 'table_rows' },
  { id: 'rapport',     label: 'Rapport',      icon: 'description' },
  { id: 'regler',      label: 'Regelverk',    icon: 'gavel' },
  { id: 'om',          label: 'Om',           icon: 'info' },
];

export const SideNav = memo(function SideNav({
  tab, go, projects, activeId, switchProject, addProject, renameProject, deleteProject, onGoLanding,
}) {
  const [editingId, setEditingId] = useState(null);
  const [tempName,  setTempName]  = useState('');

  return (
    <aside style={{
      width: 224,
      height: '100%',
      display: 'flex',
      flexDirection: 'column',
      background: T.bg2,
      borderRight: `1px solid ${T.border}`,
      flexShrink: 0,
    }}>
      {/* ── Logo ── */}
      <button
        onClick={onGoLanding}
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 10,
          padding: '16px 14px',
          borderBottom: `1px solid ${T.border}`,
          background: 'transparent',
          border: 'none',
          cursor: 'pointer',
          textAlign: 'left',
          width: '100%',
          transition: 'background 0.15s',
        }}
        onMouseEnter={e => e.currentTarget.style.background = T.indigoSoft}
        onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
        title="Gå til forsiden"
      >
        <div style={{
          width: 28, height: 28, borderRadius: 7,
          background: `linear-gradient(135deg, ${T.indigo}, ${T.indigoDark})`,
          display: 'grid', placeItems: 'center',
          fontWeight: 700, fontSize: 12, color: 'white',
          flexShrink: 0,
          boxShadow: '0 4px 12px -4px rgba(119,123,204,0.5)',
        }}>BK</div>
        <div>
          <p style={{ fontSize: 14, fontWeight: 700, color: T.text, letterSpacing: '-0.02em', lineHeight: 1 }}>
            ByggKalk<span style={{ color: T.indigo }}>.pro</span>
          </p>
          <p style={{ fontSize: 10, color: T.dim2, marginTop: 2, fontWeight: 500 }}>NS 3940:2023</p>
        </div>
      </button>

      {/* ── Prosjekter ── */}
      <div style={{ padding: '14px 10px 8px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8, padding: '0 4px' }}>
          <span style={{ fontSize: 10, fontWeight: 600, color: T.dim2, letterSpacing: '0.12em', textTransform: 'uppercase' }}>
            Prosjekter
          </span>
          <button
            onClick={addProject}
            style={{
              width: 20, height: 20, display: 'grid', placeItems: 'center',
              borderRadius: 5, background: 'transparent',
              border: `1px solid ${T.borderMd}`,
              color: T.dim, cursor: 'pointer', transition: 'all 0.15s',
            }}
            onMouseEnter={e => { e.currentTarget.style.background = T.indigoSoft; e.currentTarget.style.borderColor = T.indigoBd; e.currentTarget.style.color = T.indigo; }}
            onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.borderColor = T.borderMd; e.currentTarget.style.color = T.dim; }}
            title="Nytt prosjekt"
          >
            <span className="material-icons" style={{ fontSize: 13 }}>add</span>
          </button>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 2, maxHeight: 140, overflowY: 'auto' }}>
          <AnimatePresence>
            {projects.map(p => (
              <motion.div
                key={p.id}
                initial={{ opacity: 0, x: -8 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -8 }}
                transition={{ duration: 0.18 }}
                onClick={() => switchProject(p.id)}
                style={{
                  display: 'flex', alignItems: 'center', gap: 8,
                  padding: '7px 10px', borderRadius: 8, cursor: 'pointer',
                  background: p.id === activeId ? T.indigoSoft : 'transparent',
                  border: `1px solid ${p.id === activeId ? T.indigoBd : 'transparent'}`,
                  transition: 'all 0.15s',
                }}
                className="group"
              >
                <span className="material-icons" style={{
                  fontSize: 13, flexShrink: 0,
                  color: p.id === activeId ? T.indigo : T.dim2,
                }}>folder</span>

                {editingId === p.id ? (
                  <input
                    autoFocus
                    style={{
                      flex: 1, fontSize: 12, background: 'white',
                      border: `1px solid ${T.indigo}`, borderRadius: 5,
                      padding: '2px 6px', outline: 'none', color: T.text,
                    }}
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
                    style={{
                      flex: 1, fontSize: 12, fontWeight: 500,
                      color: p.id === activeId ? T.indigoT : T.dim,
                      overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
                    }}
                    onDoubleClick={e => { e.stopPropagation(); setEditingId(p.id); setTempName(p.name); }}
                  >
                    {p.name}
                  </span>
                )}

                <button
                  onClick={e => { e.stopPropagation(); deleteProject(p.id); }}
                  style={{
                    opacity: 0, background: 'transparent', border: 'none',
                    color: T.dim2, cursor: 'pointer', padding: 2,
                    borderRadius: 4, transition: 'opacity 0.15s',
                  }}
                  className="group-hover:opacity-100"
                >
                  <span className="material-icons" style={{ fontSize: 12 }}>close</span>
                </button>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      </div>

      <div style={{ margin: '0 12px', borderTop: `1px solid ${T.border}` }} />

      {/* ── Navigasjon ── */}
      <nav style={{ flex: 1, padding: '10px 10px', display: 'flex', flexDirection: 'column', gap: 2, overflowY: 'auto' }}>
        <span style={{
          fontSize: 10, fontWeight: 600, color: T.dim2,
          letterSpacing: '0.12em', textTransform: 'uppercase',
          padding: '4px 6px 8px', display: 'block',
        }}>Beregninger</span>

        {NAV.map(item => {
          const active = tab === item.id;
          return (
            <motion.button
              key={item.id}
              onClick={() => go(item.id)}
              whileTap={{ scale: 0.97 }}
              style={{
                width: '100%', display: 'flex', alignItems: 'center', gap: 9,
                padding: '8px 10px', borderRadius: 8,
                background: active ? T.indigoSoft : 'transparent',
                border: `1px solid ${active ? T.indigoBd : 'transparent'}`,
                color: active ? T.indigoT : T.dim,
                fontSize: 13, fontWeight: active ? 600 : 500,
                cursor: 'pointer', transition: 'all 0.15s',
                textAlign: 'left',
              }}
              onMouseEnter={e => { if (!active) { e.currentTarget.style.background = 'rgba(19,19,49,0.03)'; e.currentTarget.style.color = T.text; } }}
              onMouseLeave={e => { if (!active) { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = T.dim; } }}
            >
              <span className="material-icons" style={{
                fontSize: 16, color: active ? T.indigo : T.dim2, flexShrink: 0,
              }}>{item.icon}</span>
              {item.label}
              {active && (
                <motion.div
                  layoutId="nav-dot"
                  style={{
                    marginLeft: 'auto', width: 5, height: 5, borderRadius: '50%',
                    background: T.indigo,
                  }}
                />
              )}
            </motion.button>
          );
        })}
      </nav>

      {/* ── Footer / Pro-badge ── */}
      <div style={{ padding: '10px 12px 14px', borderTop: `1px solid ${T.border}`, display: 'flex', flexDirection: 'column', gap: 8 }}>
        {/* Pro badge */}
        <div style={{
          padding: '10px 12px', borderRadius: 10,
          background: `linear-gradient(135deg, rgba(210,240,255,0.5), rgba(255,189,133,0.18))`,
          border: `1px solid ${T.indigoBd}`,
        }}>
          <p style={{ fontSize: 11, fontWeight: 700, color: T.indigoT, marginBottom: 2 }}>ByggKalk Pro</p>
          <p style={{ fontSize: 10, color: T.dim }}>NS 3940:2023 · TEK17</p>
        </div>

        {/* ByggNexus */}
        <a
          href="https://www.byggnexus.com/"
          target="_blank"
          rel="noopener noreferrer"
          style={{
            display: 'flex', alignItems: 'center', gap: 8,
            padding: '7px 10px', borderRadius: 8,
            color: '#065f46', textDecoration: 'none',
            fontSize: 12, fontWeight: 600, transition: 'background 0.15s',
          }}
          onMouseEnter={e => e.currentTarget.style.background = 'rgba(16,185,129,0.08)'}
          onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
        >
          <span className="material-icons" style={{ fontSize: 14, color: '#059669' }}>construction</span>
          Besøk ByggNexus
          <span className="material-icons" style={{ fontSize: 11, color: '#6ee7b7', marginLeft: 'auto' }}>open_in_new</span>
        </a>

        <p style={{ fontSize: 10, color: T.dim2, textAlign: 'center', paddingTop: 2 }}>
          Data lagres lokalt i nettleseren
        </p>
      </div>
    </aside>
  );
});
