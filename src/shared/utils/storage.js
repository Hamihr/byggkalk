import { classifyRomType, emptyParkering } from '../../constants/norms.js';

const PROJECTS_KEY = 'byggkalk_projects_v3';
const ACTIVE_KEY   = 'byggkalk_active_v1';
const LEGACY_KEY   = 'byggkalk_projects_v2';

// ─── Migrering v2 → v3 ───────────────────────────────────────────────────────

/**
 * Migrerer eksisterende v2-data til v3-format.
 * Legger til romKlasse (P-ROM/S-ROM) på hvert rom.
 * Konverterer parkering til ny struktur med stdUte/stdGarasje.
 * Sletter v2-nøkkelen etter vellykket migrering.
 * @returns {Array|null} Migrerte prosjekter, eller null hvis ingen v2-data
 */
export function migrateV2toV3() {
  let v2Raw;
  try { v2Raw = localStorage.getItem(LEGACY_KEY); } catch { return null; }
  if (!v2Raw) return null;

  let v2Projects;
  try { v2Projects = JSON.parse(v2Raw); } catch { return null; }
  if (!Array.isArray(v2Projects)) return null;

  const v3Projects = v2Projects.map(p => ({
    ...p,
    rI:  (p.rI  || []).map(r => ({ ...r, romKlasse: classifyRomType(r.type) })),
    // FIX: Avvik 7 — BRA-b migreres til 'S-ROM' (ikke 'P-ROM')
    rB:  (p.rB  || []).map(r => ({ ...r, romKlasse: 'S-ROM' })),
    rE:  (p.rE  || []).map(r => ({ ...r, romKlasse: 'S-ROM' })),
    kl:  (p.kl  || []).map(r => ({ ...r, romKlasse: 'S-ROM' })),
    tba: (p.tba || []),
    bya: (p.bya || []),
    parkering: {
      stdUte:    p.parkering?.std  || '',
      stdGarasje:'',
      hc:        p.parkering?.hc   || '',
      sykkel:    p.parkering?.sykkel || '',
    },
  }));

  try {
    localStorage.setItem(PROJECTS_KEY, JSON.stringify(v3Projects));
    localStorage.removeItem(LEGACY_KEY);
  } catch { return null; }

  return v3Projects;
}

// ─── Datarens: fjerner ugyldige romtyper fra eldre prosjektdata ──────────────
const CSS_KLASSE_TYPER = new Set(['blur', 'hidden', 'visible', 'flex', 'grid', 'block', 'inline', 'none']);
const DEFAULT_ROMTYPE  = { rI: 'Stue', rB: 'Innglasset balkong', rE: 'Bod', kl: 'Kjeller', tba: 'Åpen balkong' };

function sanitizeRomsInProject(p) {
  const rens = (arr, kat) => (arr || []).map(r => {
    const type = r.type;
    if (!type || typeof type !== 'string' || CSS_KLASSE_TYPER.has(type.trim().toLowerCase())) {
      return { ...r, type: DEFAULT_ROMTYPE[kat] || 'Annet' };
    }
    return r;
  });
  return {
    ...p,
    rI: rens(p.rI, 'rI'), rB: rens(p.rB, 'rB'),
    rE: rens(p.rE, 'rE'), kl: rens(p.kl, 'kl'), tba: rens(p.tba, 'tba'),
  };
}

// ─── Prosjektlagring ──────────────────────────────────────────────────────────

export function loadProjects() {
  // Prøv migrering fra v2 først
  const migrated = migrateV2toV3();
  if (migrated) return migrated.map(sanitizeRomsInProject);

  try {
    const raw = localStorage.getItem(PROJECTS_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.map(sanitizeRomsInProject) : null;
  } catch {
    return null;
  }
}

export function saveProjects(projects) {
  try { localStorage.setItem(PROJECTS_KEY, JSON.stringify(projects)); } catch {}
}

export function loadActiveId() {
  try { return localStorage.getItem(ACTIVE_KEY) || null; } catch { return null; }
}

export function saveActiveId(id) {
  try { localStorage.setItem(ACTIVE_KEY, id); } catch {}
}

// ─── Tom prosjektstruktur ─────────────────────────────────────────────────────

export function emptyProject(name = 'Nytt prosjekt') {
  return {
    id: String(Date.now()),
    name,
    rI: [], rB: [], rE: [], kl: [], tba: [], bya: [],
    parkering: emptyParkering(),
    kjellerBYA: { enabled: false, l: '', b: '' },
    byaMode: 'manual',
    tomte:   '',
    ugType:  'pctbya',
    ugMan:   '',
    ugMaks:  '',
    adresse: '',
    yttervegg: '',
    innervegg:  '',
    bodInput:   '',
  };
}
