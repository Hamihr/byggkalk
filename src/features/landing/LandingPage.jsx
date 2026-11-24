import { memo, useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Ruler, FileText, FileDown, Lock } from 'lucide-react';

// LinkedIn SVG
function LinkedInIcon({ size = 16, className = '' }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" className={className}>
      <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z"/>
      <rect x="2" y="9" width="4" height="12"/>
      <circle cx="4" cy="4" r="2"/>
    </svg>
  );
}

// ─── Spectrum tokens ──────────────────────────────────────────────────────────
const SP = {
  bg:          '#fbfaf7',
  bgTint:      '#f4f1eb',
  text:        '#131331',
  dim:         '#5a5d7e',
  dim2:        '#8e90a8',
  indigo:      '#777BCC',
  indigoDark:  '#5a5fb8',
  indigoSoft:  'rgba(119,123,204,0.10)',
  indigoBd:    'rgba(119,123,204,0.35)',
  indigoT:     '#3e4790',
  blue:        '#7EADFF',
  coral:       '#DB7274',
  coralSoft:   'rgba(219,114,116,0.10)',
  peach:       '#FFBD85',
  peachSoft:   'rgba(255,189,133,0.18)',
  peachBd:     'rgba(255,189,133,0.50)',
  peachT:      '#a36531',
  ice:         '#D2F0FF',
  iceSoft:     'rgba(210,240,255,0.55)',
  border:      'rgba(19,19,49,0.08)',
  borderMd:    'rgba(19,19,49,0.14)',
  cardShadow:  '0 24px 64px -16px rgba(119,123,204,0.18), 0 0 0 1px rgba(119,123,204,0.06)',
  glow:        'linear-gradient(135deg, #D2F0FF 0%, #7EADFF 25%, #777BCC 50%, #DB7274 75%, #FFBD85 100%)',
};

// ─── Animasjonsvarianter ──────────────────────────────────────────────────────
const STAGGER = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.08, delayChildren: 0.05 } },
};
const ITEM = {
  hidden:  { opacity: 0, y: 18 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.4, ease: [0.22, 1, 0.36, 1] } },
};
const STAGGER_FAST = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.06, delayChildren: 0.1 } },
};

// ─── Data ─────────────────────────────────────────────────────────────────────
const STATS = [
  { icon: Ruler,    label: '5 arealtyper',  sub: 'BRA-i · BRA-e · BRA-b · TBA · BYA' },
  { icon: FileText, label: 'NS 3940:2023',  sub: 'TEK17 · pbl §29-4' },
  { icon: FileDown, label: 'PDF + Excel',   sub: 'Profesjonelle rapporter' },
  { icon: Lock,     label: '100 % lokalt',  sub: 'Ingen registrering nødvendig' },
];

const FEATURES = [
  {
    num: '01',
    title: 'BRA-beregning',
    desc: 'Innvendig, balkong, eksternt og kjeller per NS 3940:2023',
    tag: 'NS 3940',
    color: SP.iceSoft,
    tagColor: SP.indigoT,
    borderColor: SP.indigoBd,
    tab: 'bra',
  },
  {
    num: '02',
    title: 'BYA-beregning',
    desc: 'Bebygd areal med parkering etter TEK17 § 5-7',
    tag: 'TEK17',
    color: SP.peachSoft,
    tagColor: SP.peachT,
    borderColor: SP.peachBd,
    tab: 'bya',
  },
  {
    num: '03',
    title: 'Skråtak-kalkulator',
    desc: 'Automatisk 1,90-m-linje og effectiveX per NS 3940 §6.3.2',
    tag: '§6.3.2',
    color: 'rgba(219,114,116,0.08)',
    tagColor: '#b45b5d',
    borderColor: 'rgba(219,114,116,0.3)',
    tab: 'bra',
  },
  {
    num: '04',
    title: 'Utnyttelsesgrad',
    desc: '%-BYA mot reguleringsplan, med naboavstand (pbl § 29-4)',
    tag: 'pbl 29-4',
    color: 'rgba(126,173,255,0.12)',
    tagColor: '#2c5fb0',
    borderColor: 'rgba(126,173,255,0.4)',
    tab: 'ugrad',
  },
  {
    num: '05',
    title: 'PDF & Excel-rapport',
    desc: 'Profesjonell rapport klar for ansvarlig søker og kommunen',
    tag: 'Eksport',
    color: 'rgba(74,222,128,0.10)',
    tagColor: '#15803d',
    borderColor: 'rgba(74,222,128,0.35)',
    tab: 'rapport',
  },
  {
    num: '06',
    title: 'Oversikt & analyse',
    desc: 'KPI-dashboard med P-ROM/S-ROM-fordeling og visuell analyse',
    tag: 'Dashboard',
    color: 'rgba(255,189,133,0.14)',
    tagColor: '#a36531',
    borderColor: 'rgba(255,189,133,0.45)',
    tab: 'dash',
  },
];

// ─── Live preview-kort (hero høyre kolonne) ───────────────────────────────────
function HeroPreviewCard() {
  const etasjer = [
    { label: '2. etasje', bra: '88,6', type: '3 rom' },
    { label: '1. etasje', bra: '109,2', type: '5 rom' },
    { label: 'Kjeller',   bra: '32,0', type: '2 rom' },
  ];

  return (
    <motion.div
      initial={{ opacity: 0, x: 30 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1], delay: 0.2 }}
      style={{ position: 'relative' }}
    >
      <div style={{
        background: '#ffffff',
        borderRadius: 20,
        boxShadow: SP.cardShadow,
        border: `1px solid rgba(119,123,204,0.12)`,
        width: 340,
        overflow: 'hidden',
      }}>
        {/* Browser chrome */}
        <div style={{
          background: SP.bgTint, borderBottom: `1px solid ${SP.border}`,
          padding: '10px 14px', display: 'flex', alignItems: 'center', gap: 10,
        }}>
          <div style={{ display: 'flex', gap: 5 }}>
            {['#DB7274','#FFBD85','#74C97A'].map(c => (
              <div key={c} style={{ width: 9, height: 9, borderRadius: '50%', background: c }} />
            ))}
          </div>
          <div style={{
            flex: 1, background: 'white', borderRadius: 5, padding: '3px 10px',
            fontSize: 10, color: SP.dim2, border: `1px solid ${SP.border}`,
            fontFamily: "'JetBrains Mono', monospace",
          }}>byggkalk.pro · Tomannsbolig Bærum</div>
        </div>

        <div style={{ padding: '18px 20px' }}>
          {/* Header */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
            <span style={{ fontSize: 11, fontWeight: 700, color: SP.dim2, letterSpacing: '0.1em', textTransform: 'uppercase' }}>Arealberegning</span>
            <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
              <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#16a34a' }} />
              <span style={{ fontSize: 10, color: '#16a34a', fontWeight: 600 }}>Live</span>
            </div>
          </div>

          {/* Store tall */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 8, marginBottom: 16 }}>
            {[
              { l: 'BRA', v: '229,8', u: 'm²', c: SP.indigo },
              { l: 'BYA', v: '89,5',  u: 'm²', c: SP.blue   },
              { l: '%-BYA', v: '24,3', u: '%', c: SP.coral  },
            ].map(t => (
              <div key={t.l} style={{
                background: 'rgba(19,19,49,0.025)', borderRadius: 9, padding: '8px 10px',
                border: `1px solid ${SP.border}`,
              }}>
                <div style={{ fontSize: 9, color: SP.dim2, marginBottom: 3, fontWeight: 600, letterSpacing: '0.08em', textTransform: 'uppercase' }}>{t.l}</div>
                <div style={{ display: 'flex', alignItems: 'baseline', gap: 2 }}>
                  <span style={{ fontSize: 18, fontWeight: 800, color: t.c, fontFamily: "'JetBrains Mono', monospace", letterSpacing: '-0.03em' }}>{t.v}</span>
                  <span style={{ fontSize: 10, color: SP.dim }}>{t.u}</span>
                </div>
              </div>
            ))}
          </div>

          {/* Regulering-banner */}
          <motion.div
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.9 }}
            style={{
              background: 'rgba(74,222,128,0.10)', border: '1px solid rgba(74,222,128,0.35)',
              borderRadius: 8, padding: '7px 12px', marginBottom: 14,
              display: 'flex', alignItems: 'center', gap: 7,
            }}
          >
            <span className="material-icons" style={{ fontSize: 14, color: '#16a34a' }}>check_circle</span>
            <span style={{ fontSize: 11, fontWeight: 600, color: '#15803d' }}>Innenfor reguleringsplan · maks 30% BYA</span>
          </motion.div>

          {/* Etasjevis */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
              <span style={{ fontSize: 10, color: SP.dim2, fontWeight: 600, letterSpacing: '0.08em', textTransform: 'uppercase' }}>Etasje</span>
              <span style={{ fontSize: 10, color: SP.dim2, fontWeight: 600, letterSpacing: '0.08em', textTransform: 'uppercase' }}>BRA</span>
            </div>
            {etasjer.map((e, i) => (
              <motion.div
                key={e.label}
                initial={{ opacity: 0, x: 10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.7 + i * 0.1 }}
                style={{
                  display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                  padding: '6px 10px', borderRadius: 7,
                  background: i === 1 ? SP.indigoSoft : 'transparent',
                  border: `1px solid ${i === 1 ? SP.indigoBd : SP.border}`,
                }}
              >
                <div>
                  <span style={{ fontSize: 12, fontWeight: 600, color: SP.text }}>{e.label}</span>
                  <span style={{ fontSize: 10, color: SP.dim2, marginLeft: 6 }}>{e.type}</span>
                </div>
                <span style={{ fontSize: 13, fontWeight: 700, color: i === 1 ? SP.indigo : SP.dim, fontFamily: "'JetBrains Mono', monospace" }}>{e.bra} m²</span>
              </motion.div>
            ))}
          </div>
        </div>
      </div>

      {/* KPI-merker */}
      <motion.div
        style={{
          position: 'absolute', top: -10, right: -14,
          background: SP.indigo, color: 'white',
          fontSize: 11, fontWeight: 700, padding: '5px 12px', borderRadius: 999,
          boxShadow: '0 6px 18px -4px rgba(119,123,204,0.55)',
        }}
        initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.1 }}
      >BRA ✓</motion.div>
      <motion.div
        style={{
          position: 'absolute', bottom: -10, left: -14,
          background: SP.peach, color: SP.peachT,
          fontSize: 11, fontWeight: 700, padding: '5px 12px', borderRadius: 999,
          boxShadow: '0 6px 18px -4px rgba(255,189,133,0.5)',
        }}
        initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.2 }}
      >BYA ✓</motion.div>
    </motion.div>
  );
}

// ─── Seksjonstittel ───────────────────────────────────────────────────────────
function SectionTitle({ chip, title, chipColor, chipText = SP.indigoT }) {
  return (
    <motion.div
      style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12, marginBottom: 48 }}
      variants={STAGGER} initial="hidden" whileInView="visible" viewport={{ once: true, margin: '-40px' }}
    >
      <motion.span variants={ITEM} style={{
        fontSize: 11, fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase',
        padding: '5px 14px', borderRadius: 999,
        background: chipColor || SP.indigoSoft, color: chipText,
        border: `1px solid ${SP.indigoBd}`,
      }}>{chip}</motion.span>
      <motion.h2 variants={ITEM} style={{
        fontSize: 28, fontWeight: 700, color: SP.text,
        textAlign: 'center', lineHeight: 1.2, letterSpacing: '-0.025em',
        margin: 0,
      }}>{title}</motion.h2>
    </motion.div>
  );
}

// ─── Hoved-komponent ──────────────────────────────────────────────────────────
export const LandingPage = memo(function LandingPage({ onStart, onNavigate }) {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const handler = () => setScrolled(window.scrollY > 30);
    window.addEventListener('scroll', handler, { passive: true });
    return () => window.removeEventListener('scroll', handler);
  }, []);

  return (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      flexDirection: 'column',
      background: SP.bg,
      backgroundImage: `linear-gradient(rgba(119,123,204,0.04) 1px, transparent 1px), linear-gradient(90deg, rgba(119,123,204,0.04) 1px, transparent 1px)`,
      backgroundSize: '24px 24px',
      color: SP.text,
      fontFamily: "'Inter', system-ui, sans-serif",
    }}>

      {/* ══ Sticky Navbar ══════════════════════════════════════════════════════ */}
      <header style={{
        position: 'fixed', top: 0, left: 0, right: 0, zIndex: 50,
        transition: 'all 300ms ease',
        background: scrolled ? 'rgba(251,250,247,0.95)' : 'transparent',
        borderBottom: scrolled ? `1px solid ${SP.border}` : '1px solid transparent',
        backdropFilter: scrolled ? 'blur(16px)' : 'none',
        boxShadow: scrolled ? '0 1px 20px rgba(119,123,204,0.08)' : 'none',
      }}>
        <div style={{ maxWidth: 1100, margin: '0 auto', padding: '16px 24px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          {/* Logo */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{
              width: 30, height: 30, borderRadius: 7,
              background: `linear-gradient(135deg, ${SP.indigo}, ${SP.indigoDark})`,
              display: 'grid', placeItems: 'center',
              fontWeight: 700, fontSize: 12, color: 'white',
              boxShadow: '0 4px 12px -4px rgba(119,123,204,0.5)',
            }}>BK</div>
            <div>
              <span style={{ fontSize: 14, fontWeight: 700, color: SP.text, letterSpacing: '-0.02em', lineHeight: 1, display: 'block' }}>
                ByggKalk<span style={{ color: SP.indigo }}>.pro</span>
              </span>
              <span style={{ fontSize: 9, color: SP.dim2, fontWeight: 600, letterSpacing: '0.08em', textTransform: 'uppercase' }}>Pro</span>
            </div>
          </div>

          {/* Nav links */}
          <nav style={{ display: 'flex', alignItems: 'center', gap: 24 }}>
            {[['#funksjonalitet', 'Funksjonalitet'], ['#om', 'Om']].map(([href, label]) => (
              <a key={href} href={href} style={{
                fontSize: 13, fontWeight: 500, color: SP.dim,
                textDecoration: 'none', transition: 'color 0.15s',
              }}
              onMouseEnter={e => e.currentTarget.style.color = SP.indigo}
              onMouseLeave={e => e.currentTarget.style.color = SP.dim}
              >{label}</a>
            ))}
            <a href="https://www.byggnexus.com/" target="_blank" rel="noopener noreferrer"
              style={{ fontSize: 12, fontWeight: 600, color: SP.dim2, textDecoration: 'none', display: 'flex', alignItems: 'center', gap: 4 }}
              onMouseEnter={e => e.currentTarget.style.color = SP.indigo}
              onMouseLeave={e => e.currentTarget.style.color = SP.dim2}
            >ByggNexus <span className="material-icons" style={{ fontSize: 12 }}>open_in_new</span></a>
          </nav>
        </div>
      </header>

      {/* ══ Hero ═══════════════════════════════════════════════════════════════ */}
      <main style={{ flex: 1, paddingTop: 96 }}>

        {/* Glow blob */}
        <div style={{
          position: 'absolute', top: 0, left: '50%', transform: 'translateX(-50%)',
          width: 900, height: 500, borderRadius: '50%',
          background: SP.glow,
          opacity: 0.18,
          filter: 'blur(80px)',
          pointerEvents: 'none',
          zIndex: 0,
        }} />

        <section style={{ position: 'relative', zIndex: 1, maxWidth: 1100, margin: '0 auto', padding: '64px 24px 48px', display: 'flex', flexDirection: 'row', alignItems: 'center', gap: 64, flexWrap: 'wrap' }}>
          {/* Venstre: tekst */}
          <motion.div
            style={{ flex: 1, minWidth: 300, display: 'flex', flexDirection: 'column', alignItems: 'flex-start' }}
            variants={STAGGER} initial="hidden" animate="visible"
          >
            {/* Chip */}
            <motion.div variants={ITEM} style={{
              display: 'inline-flex', alignItems: 'center', gap: 8,
              padding: '5px 12px', borderRadius: 999,
              background: SP.iceSoft, border: `1px solid ${SP.indigoBd}`,
              fontSize: 12, color: SP.indigoT, fontWeight: 600,
              marginBottom: 24,
            }}>
              <span style={{ width: 6, height: 6, borderRadius: '50%', background: SP.indigo }} />
              NS 3940:2023 · TEK17 · oppdatert 2026
            </motion.div>

            {/* H1 */}
            <motion.h1 variants={ITEM} style={{
              fontSize: 'clamp(32px, 5vw, 56px)',
              lineHeight: 1.05,
              fontWeight: 700,
              letterSpacing: '-0.035em',
              color: SP.text,
              marginBottom: 20,
              margin: '0 0 20px',
            }}>
              Presisjonsberegning av{' '}
              <span style={{ color: SP.indigo }}>BRA</span> og{' '}
              <span style={{ color: SP.blue }}>BYA</span>{' '}
              etter norske standarder
            </motion.h1>

            <motion.p variants={ITEM} style={{
              fontSize: 17, lineHeight: 1.6, color: SP.dim,
              maxWidth: 480, marginBottom: 8,
            }}>
              Faglig verktøy for raske og nøyaktige beregninger av bruksareal og bebygd areal.
              Eksporter profesjonelle rapporter i PDF og Excel.
            </motion.p>

            <motion.p variants={ITEM} style={{ fontSize: 12, color: SP.dim2, marginBottom: 32 }}>
              Utviklet av Hamim Ihrari, byggfagstudent ved Fagskolen i Oslo
            </motion.p>

            {/* CTA */}
            <motion.div variants={ITEM} style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <motion.button
                onClick={onStart}
                whileHover={{ scale: 1.02, boxShadow: '0 12px 32px -8px rgba(119,123,204,0.55)' }}
                whileTap={{ scale: 0.97 }}
                style={{
                  display: 'inline-flex', alignItems: 'center', gap: 8,
                  background: SP.indigo, color: 'white',
                  padding: '13px 22px', borderRadius: 10,
                  fontSize: 15, fontWeight: 700, border: 'none', cursor: 'pointer',
                  boxShadow: '0 8px 24px -8px rgba(119,123,204,0.45)',
                  transition: 'all 0.2s',
                }}
              >
                Kom i gang
                <span className="material-icons" style={{ fontSize: 18 }}>arrow_forward</span>
              </motion.button>
            </motion.div>

            <motion.p variants={ITEM} style={{ fontSize: 11, color: SP.dim2, marginTop: 12 }}>
              Ingen registrering — data lagres lokalt i nettleseren
            </motion.p>
          </motion.div>

          {/* Høyre: live preview-kort */}
          <div style={{ flexShrink: 0, display: 'flex', justifyContent: 'center' }}>
            <HeroPreviewCard />
          </div>
        </section>

        {/* ══ Stats-banner ═══════════════════════════════════════════════════════ */}
        <motion.section
          style={{ maxWidth: 1100, margin: '0 auto', padding: '0 24px 64px', position: 'relative', zIndex: 1 }}
          variants={STAGGER_FAST} initial="hidden" whileInView="visible" viewport={{ once: true, margin: '-30px' }}
        >
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12 }}>
            {STATS.map(({ icon: Icon, label, sub }) => (
              <motion.div
                key={label}
                variants={ITEM}
                whileHover={{ scale: 1.02, boxShadow: '0 8px 28px -8px rgba(119,123,204,0.18)' }}
                style={{
                  background: 'white', border: `1px solid ${SP.border}`,
                  borderRadius: 12, padding: '12px 16px',
                  display: 'flex', alignItems: 'center', gap: 12,
                  boxShadow: '0 2px 8px -2px rgba(119,123,204,0.08)',
                  transition: 'all 0.2s',
                }}
              >
                <div style={{
                  width: 34, height: 34, borderRadius: 9,
                  background: SP.indigoSoft, border: `1px solid ${SP.indigoBd}`,
                  display: 'grid', placeItems: 'center', flexShrink: 0,
                }}>
                  <Icon size={15} style={{ color: SP.indigo }} />
                </div>
                <div>
                  <p style={{ fontSize: 12, fontWeight: 700, color: SP.text, lineHeight: 1 }}>{label}</p>
                  <p style={{ fontSize: 10, color: SP.dim2, marginTop: 3 }}>{sub}</p>
                </div>
              </motion.div>
            ))}
          </div>
        </motion.section>

        {/* Trust strip */}
        <section style={{
          borderTop: `1px solid ${SP.border}`, borderBottom: `1px solid ${SP.border}`,
          padding: '20px 24px', background: `rgba(210,240,255,0.15)`,
        }}>
          <div style={{ maxWidth: 1100, margin: '0 auto' }}>
            <p style={{ fontSize: 10, color: SP.dim2, textAlign: 'center', letterSpacing: '0.12em', textTransform: 'uppercase', marginBottom: 14 }}>
              Bygger på norske standarder og regelverk
            </p>
            <div style={{ display: 'flex', justifyContent: 'center', flexWrap: 'wrap', gap: '8px 32px', alignItems: 'center' }}>
              {['NS 3940:2023', 'TEK17', 'SAK10', 'DiBK', 'Standard Norge', 'Plan- og bygningsloven'].map(x => (
                <span key={x} style={{ fontSize: 13, fontWeight: 600, color: SP.dim, letterSpacing: '0.02em' }}>{x}</span>
              ))}
            </div>
          </div>
        </section>

        {/* ══ Hva er nytt ════════════════════════════════════════════════════════ */}
        <section style={{ maxWidth: 1100, margin: '0 auto', padding: '48px 24px 0' }}>
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-40px' }}
            transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
            style={{
              background: 'white',
              border: `1px solid ${SP.indigoBd}`,
              borderRadius: 16,
              padding: '24px 28px',
              boxShadow: '0 4px 20px -8px rgba(119,123,204,0.18)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 18 }}>
              <span style={{
                fontSize: 11, fontWeight: 700,
                background: SP.indigo, color: 'white',
                padding: '3px 10px', borderRadius: 7,
                fontFamily: "'JetBrains Mono', monospace",
              }}>v1.3.0</span>
              <span style={{ fontSize: 15, fontWeight: 700, color: SP.text, letterSpacing: '-0.01em' }}>
                Hva er nytt?
              </span>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 10 }}>
              {[
                { icon: 'roofing',       title: 'Skråtak-beregning',   desc: 'Rom med skråtak beregnes automatisk etter norsk standard' },
                { icon: 'layers',        title: 'Etasjefilter',         desc: 'Filtrer rom per etasje med ett klikk i BRA-beregningen' },
                { icon: 'checklist',     title: 'Sjekkliste',           desc: 'Se hva som gjenstår på oversiktssiden før du eksporterer' },
                { icon: 'fact_check',    title: 'Reguleringssjekk',     desc: 'Sjekk bygghøyde og avstand til grense direkte i rapporten' },
                { icon: 'badge',         title: 'Rapport-ID',           desc: 'Alle rapporter får et unikt ID-nummer automatisk' },
              ].map(item => (
                <div key={item.title} style={{
                  display: 'flex', gap: 10, alignItems: 'flex-start',
                  padding: '10px 12px', borderRadius: 10,
                  background: SP.indigoSoft, border: `1px solid ${SP.border}`,
                }}>
                  <span className="material-icons" style={{ fontSize: 18, color: SP.indigo, flexShrink: 0, marginTop: 1 }}>{item.icon}</span>
                  <div>
                    <p style={{ fontSize: 13, fontWeight: 700, color: SP.text, lineHeight: 1, marginBottom: 3 }}>{item.title}</p>
                    <p style={{ fontSize: 11.5, color: SP.dim, lineHeight: 1.5 }}>{item.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </motion.div>
        </section>

        {/* ══ Feature-seksjonen ═══════════════════════════════════════════════════ */}
        <section id="funksjonalitet" style={{ maxWidth: 1100, margin: '0 auto', padding: '80px 24px' }}>
          <SectionTitle chip="Funksjonalitet" title="Alt du trenger for arealberegning" />

          <motion.div
            style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 16 }}
            variants={STAGGER_FAST} initial="hidden" whileInView="visible" viewport={{ once: true, margin: '-40px' }}
          >
            {FEATURES.map(f => (
              <motion.div
                key={f.title}
                variants={ITEM}
                whileHover={{ scale: 1.02, boxShadow: '0 12px 36px -8px rgba(119,123,204,0.18)' }}
                whileTap={{ scale: 0.98 }}
                onClick={() => onNavigate && onNavigate(f.tab)}
                role="button"
                tabIndex={0}
                onKeyDown={e => e.key === 'Enter' && onNavigate && onNavigate(f.tab)}
                style={{
                  background: 'white', border: `1px solid ${SP.border}`,
                  borderRadius: 14, padding: 22,
                  cursor: 'pointer', transition: 'all 0.2s',
                  boxShadow: '0 2px 8px -2px rgba(119,123,204,0.06)',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 14 }}>
                  <div style={{
                    width: 38, height: 38, borderRadius: 9,
                    background: f.color, border: `1px solid ${f.borderColor}`,
                    display: 'grid', placeItems: 'center',
                  }}>
                    <span style={{
                      fontSize: 14, fontWeight: 700, color: f.tagColor,
                      fontFamily: "'JetBrains Mono', monospace",
                      letterSpacing: '-0.02em',
                    }}>{f.num}</span>
                  </div>
                  <span style={{
                    fontSize: 10, fontWeight: 700, color: f.tagColor,
                    background: f.color, border: `1px solid ${f.borderColor}`,
                    padding: '3px 9px', borderRadius: 999, letterSpacing: '0.05em',
                  }}>{f.tag}</span>
                </div>
                <p style={{ fontSize: 14, fontWeight: 700, color: SP.text, marginBottom: 6, letterSpacing: '-0.01em' }}>{f.title}</p>
                <p style={{ fontSize: 12.5, color: SP.dim, lineHeight: 1.55 }}>{f.desc}</p>
              </motion.div>
            ))}
          </motion.div>
        </section>

        {/* ══ Slik fungerer det ═══════════════════════════════════════════════════ */}
        <section style={{ maxWidth: 1100, margin: '0 auto', padding: '0 24px 80px' }}>
          <div style={{
            background: `linear-gradient(135deg, white 0%, ${SP.bgTint} 100%)`,
            borderRadius: 20, border: `1px solid ${SP.border}`,
            padding: '56px 48px',
            display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 56, alignItems: 'center',
          }}
          className="flex-col sm:grid"
          >
            <div>
              <p style={{ fontSize: 11, fontWeight: 700, color: SP.indigo, letterSpacing: '0.1em', textTransform: 'uppercase', marginBottom: 12 }}>
                Slik fungerer det
              </p>
              <h2 style={{ fontSize: 'clamp(22px, 3vw, 36px)', fontWeight: 700, color: SP.text, letterSpacing: '-0.025em', lineHeight: 1.15, marginBottom: 16 }}>
                Fra plantegning til godkjent søknad.
              </h2>
              <p style={{ fontSize: 15, color: SP.dim, lineHeight: 1.65, marginBottom: 28 }}>
                Legg inn rom, vegger og takhøyder. Appen beregner BRA og BYA etter NS 3940:2023 automatisk — og produserer en profesjonell rapport klar for kommunen.
              </p>
              <motion.button
                onClick={onStart}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.97 }}
                style={{
                  display: 'inline-flex', alignItems: 'center', gap: 8,
                  background: SP.indigo, color: 'white',
                  padding: '12px 20px', borderRadius: 10,
                  fontSize: 14, fontWeight: 600, border: 'none', cursor: 'pointer',
                  boxShadow: '0 6px 18px -6px rgba(119,123,204,0.45)',
                }}
              >
                Prøv nå →
              </motion.button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {[
                ['Legg inn rom',        'BRA-i, BRA-e, BRA-b, Kjeller, Loft og TBA'],
                ['Registrer BYA',       'Tiltak, parkering, carport og tillegg'],
                ['Sjekk utnyttelsesgrad','Sanntids %-BYA mot din reguleringsplan'],
                ['Eksporter rapport',   'PDF og Excel klar for ansvarlig søker'],
              ].map(([title, desc], i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, x: 20 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: i * 0.1, duration: 0.35, ease: 'easeOut' }}
                  style={{
                    display: 'grid', gridTemplateColumns: '36px 1fr', gap: 14, alignItems: 'center',
                    padding: '14px 18px', borderRadius: 12,
                    background: i === 0 ? SP.indigoSoft : 'rgba(19,19,49,0.02)',
                    border: `1px solid ${i === 0 ? SP.indigoBd : SP.border}`,
                  }}
                >
                  <div style={{
                    width: 28, height: 28, borderRadius: 7,
                    background: i === 0 ? SP.indigo : 'transparent',
                    border: `1px solid ${i === 0 ? SP.indigo : SP.borderMd}`,
                    color: i === 0 ? 'white' : SP.dim,
                    display: 'grid', placeItems: 'center',
                    fontWeight: 700, fontSize: 13,
                    fontFamily: "'JetBrains Mono', monospace",
                  }}>{i + 1}</div>
                  <div>
                    <p style={{ fontWeight: 600, fontSize: 14, color: SP.text, lineHeight: 1 }}>{title}</p>
                    <p style={{ fontSize: 12, color: SP.dim2, marginTop: 3 }}>{desc}</p>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        </section>

        {/* ══ Om-seksjon ═════════════════════════════════════════════════════════ */}
        <section id="om" style={{ maxWidth: 1100, margin: '0 auto', padding: '0 24px 80px' }}>
          <SectionTitle chip="Om prosjektet" title="Bygget av en byggfagstudent" chipColor="rgba(74,222,128,0.1)" chipText="#15803d" />

          <motion.div
            style={{ maxWidth: 640, margin: '0 auto' }}
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.4, ease: 'easeOut' }}
          >
            <div style={{
              background: 'white', border: `1px solid ${SP.border}`,
              borderRadius: 16, padding: '28px 28px',
              boxShadow: '0 4px 16px -4px rgba(119,123,204,0.10)',
              display: 'flex', gap: 20, alignItems: 'flex-start',
            }}>
              <div style={{
                width: 52, height: 52, borderRadius: '50%',
                background: `linear-gradient(135deg, ${SP.indigo}, ${SP.indigoDark})`,
                display: 'grid', placeItems: 'center', flexShrink: 0,
                color: 'white', fontWeight: 800, fontSize: 16,
                boxShadow: '0 6px 18px -4px rgba(119,123,204,0.4)',
              }}>HI</div>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 4 }}>
                  <p style={{ fontSize: 15, fontWeight: 700, color: SP.text }}>Hamim Ihrari</p>
                  <a href="https://www.linkedin.com/in/hamim-ihrari-527816390" target="_blank" rel="noopener noreferrer"
                    style={{ color: SP.indigo, transition: 'color 0.15s' }}>
                    <LinkedInIcon size={16} />
                  </a>
                </div>
                <p style={{ fontSize: 13, color: SP.dim, marginBottom: 10 }}>Byggfagstudent ved Fagskolen i Oslo</p>
                <p style={{ fontSize: 13, color: SP.dim, lineHeight: 1.65 }}>
                  ByggKalk Pro er utviklet for å gjøre arealberegning etter NS 3940:2023 og TEK17 enklere
                  og mer tilgjengelig for alle i byggebransjen — fra student til fagfolk.
                </p>
                <a href="mailto:hamimihrari@gmail.com" style={{ fontSize: 12, color: SP.indigo, marginTop: 8, display: 'block' }}>
                  hamimihrari@gmail.com
                </a>
              </div>
            </div>

            {/* ByggNexus */}
            <motion.a
              href="https://www.byggnexus.com/"
              target="_blank" rel="noopener noreferrer"
              whileHover={{ scale: 1.01, boxShadow: '0 8px 24px -8px rgba(5,150,105,0.2)' }}
              style={{
                display: 'flex', alignItems: 'center', gap: 16,
                background: 'white', border: '1px solid rgba(5,150,105,0.25)',
                borderRadius: 14, padding: '18px 22px', marginTop: 12,
                textDecoration: 'none', transition: 'all 0.2s',
                boxShadow: '0 2px 8px -2px rgba(5,150,105,0.08)',
              }}
            >
              <div style={{
                width: 40, height: 40, borderRadius: 10, background: '#059669',
                display: 'grid', placeItems: 'center', flexShrink: 0,
              }}>
                <span className="material-icons" style={{ color: 'white', fontSize: 18 }}>construction</span>
              </div>
              <div style={{ flex: 1 }}>
                <p style={{ fontSize: 13, fontWeight: 700, color: '#065f46' }}>
                  ByggNexus <span className="material-icons" style={{ fontSize: 11, verticalAlign: 'middle', color: '#6ee7b7' }}>open_in_new</span>
                </p>
                <p style={{ fontSize: 12, color: '#059669', marginTop: 2 }}>
                  Sjekk også ut ByggNexus — et annet fagverktøy for byggebransjen
                </p>
              </div>
            </motion.a>
          </motion.div>
        </section>
      </main>

      {/* ══ Footer ══════════════════════════════════════════════════════════════ */}
      <footer style={{
        borderTop: `1px solid ${SP.border}`,
        background: 'rgba(251,250,247,0.9)',
        backdropFilter: 'blur(8px)',
        padding: '20px 24px',
      }}>
        <div style={{
          maxWidth: 1100, margin: '0 auto',
          display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center',
          gap: 8, fontSize: 11, color: SP.dim2,
        }}>
          <span>© 2026 ByggKalk Pro · NS 3940:2023 · TEK17</span>
          <span>Data lagres lokalt i nettleseren</span>
          <a
            href="https://www.linkedin.com/in/hamim-ihrari-527816390"
            target="_blank" rel="noopener noreferrer"
            style={{ display: 'flex', alignItems: 'center', gap: 5, color: SP.dim, textDecoration: 'none', fontWeight: 500 }}
          >
            <LinkedInIcon size={12} />
            Utviklet av Hamim Ihrari
          </a>
        </div>
      </footer>
    </div>
  );
});
