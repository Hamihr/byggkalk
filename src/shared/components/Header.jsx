import { memo } from 'react';
import { motion } from 'framer-motion';

const PAGE_LABELS = {
  dash:        'Oversikt',
  bra:         'Bruksareal (BRA)',
  bya:         'Bebygd areal (BYA)',
  ugrad:       'Utnyttelsesgrad',
  romoversikt: 'Romoversikt',
  rapport:     'Rapport & Eksport',
  regler:      'Regelverk',
  om:          'Om ByggKalk Pro',
};

const T = {
  bg:        'rgba(251,250,247,0.92)',
  border:    'rgba(19,19,49,0.08)',
  text:      '#131331',
  dim:       '#5a5d7e',
  dim2:      '#8e90a8',
  indigo:    '#777BCC',
  peachSoft: 'rgba(255,189,133,0.18)',
  peachBd:   'rgba(255,189,133,0.50)',
  peachT:    '#a36531',
};

export const Header = memo(function Header({ tab, projectName, lastSaved, onMenuToggle, isMobile, onGoRapport }) {
  return (
    <header style={{
      position: 'sticky', top: 0, zIndex: 20,
      background: T.bg,
      backdropFilter: 'blur(12px)',
      borderBottom: `1px solid ${T.border}`,
      padding: '0 20px',
      height: 52,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 12,
      boxShadow: '0 1px 0 rgba(19,19,49,0.04)',
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        {isMobile && (
          <button
            onClick={onMenuToggle}
            style={{
              padding: 6, borderRadius: 7, background: 'transparent',
              border: `1px solid ${T.border}`, color: T.dim, cursor: 'pointer',
              display: 'grid', placeItems: 'center',
            }}
          >
            <span className="material-icons" style={{ fontSize: 18 }}>menu</span>
          </button>
        )}

        {/* Breadcrumb */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          {projectName && (
            <>
              <span style={{ fontSize: 12, color: T.dim2 }}>Prosjekter</span>
              <span style={{ fontSize: 12, color: T.dim2 }}>/</span>
              <span style={{ fontSize: 12, color: T.dim, fontWeight: 500 }}>{projectName}</span>
              <span style={{ fontSize: 12, color: T.dim2 }}>/</span>
            </>
          )}
          <h1 style={{
            fontSize: 13, fontWeight: 700,
            color: T.text, letterSpacing: '-0.01em',
            lineHeight: 1,
          }}>
            {PAGE_LABELS[tab] || tab}
          </h1>
        </div>
      </div>

      {/* Right: eksport-knapp + lagret-status */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        {lastSaved && (
          <motion.span
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            style={{
              fontSize: 11, fontWeight: 600, color: T.peachT,
              background: T.peachSoft, border: `1px solid ${T.peachBd}`,
              padding: '3px 10px', borderRadius: 999,
              letterSpacing: '0.03em',
            }}
          >
            ● Lagret {lastSaved}
          </motion.span>
        )}
        {onGoRapport && tab !== 'rapport' && (
          <motion.button
            onClick={onGoRapport}
            whileHover={{ scale: 1.03, boxShadow: '0 6px 18px -4px rgba(119,123,204,0.45)' }}
            whileTap={{ scale: 0.97 }}
            style={{
              display: 'inline-flex', alignItems: 'center', gap: 5,
              background: T.indigo, color: 'white',
              padding: '5px 13px', borderRadius: 7,
              fontSize: 12, fontWeight: 600, border: 'none', cursor: 'pointer',
              boxShadow: '0 4px 12px -4px rgba(119,123,204,0.4)',
            }}
          >
            <span className="material-icons" style={{ fontSize: 14 }}>picture_as_pdf</span>
            Eksporter
          </motion.button>
        )}
      </div>
    </header>
  );
});
