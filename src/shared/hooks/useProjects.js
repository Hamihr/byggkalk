import { useState, useEffect, useCallback } from 'react';
import { loadProjects, saveProjects, loadActiveId, saveActiveId, emptyProject } from '../utils/storage.js';
import { classifyRomType, emptyParkering } from '../../constants/norms.js';
import { ETASJER } from '../../constants/roomTypes.js';
// FIX: P1-5 — bruker buildDefaultWalls fra braCalc.js som 'Single Source of Truth'
import { buildDefaultWalls } from '../../features/bra/utils/braCalc.js';

let _ctr = 1;
const stableId = () => 'r' + (_ctr++);

function makeNewRoom(type, romKlasse) {
  return {
    id: stableId(),
    type,
    romKlasse: romKlasse || classifyRomType(type),
    l: '', b: '', v: '', h: '',
    etasje: ETASJER[0],
    unit: 'Felles',
    wallCount: 4,
    walls: buildDefaultWalls(4),
    x: 80, y: 80,
  };
}

export function useProjects() {
  const initProjects = () => {
    const saved = loadProjects();
    if (saved && saved.length > 0) return saved;
    return [emptyProject('Prosjekt 1')];
  };

  const [projects, setProjectsRaw] = useState(initProjects);
  const [activeId, setActiveIdRaw] = useState(() => {
    const saved = loadActiveId();
    const ps = loadProjects();
    if (saved && ps && ps.find(p => p.id === saved)) return saved;
    return ps?.[0]?.id || null;
  });

  const activeProject = projects.find(p => p.id === activeId) || projects[0];

  // ─── Rom-state fra aktivt prosjekt ───────────────────────────────────────
  const [rI,  setRI]  = useState(activeProject?.rI  || []);
  const [rB,  setRB]  = useState(activeProject?.rB  || []);
  const [rE,  setRE]  = useState(activeProject?.rE  || []);
  const [kl,  setKL]  = useState(activeProject?.kl  || []);
  const [tba, setTBA] = useState(activeProject?.tba || []);
  const [bya, setBya] = useState(activeProject?.bya || []);
  const [parkering,  setParkering]  = useState(activeProject?.parkering || emptyParkering());
  const [kjellerBYA, setKjellerBYA] = useState(activeProject?.kjellerBYA || { enabled: false, l: '', b: '' });
  const [byaMode,    setByaMode]    = useState(activeProject?.byaMode    || 'manual');
  const [tomte,      setTomte]      = useState(activeProject?.tomte     || '');
  const [ugType,     setUgType]     = useState(activeProject?.ugType    || 'pctbya');
  const [ugMan,      setUgMan]      = useState(activeProject?.ugMan     || '');
  const [ugMaks,     setUgMaks]     = useState(activeProject?.ugMaks    || '');
  const [adresse,    setAdresse]    = useState(activeProject?.adresse   || '');
  const [yttervegg,  setYttervegg]  = useState(activeProject?.yttervegg || '');
  const [innervegg,  setInnervegg]  = useState(activeProject?.innervegg || '');
  const [bodInput,   setBodInput]   = useState(activeProject?.bodInput  || '');
  const [lastSaved,  setLastSaved]  = useState('');

  // ─── Autosave med debounce ───────────────────────────────────────────────
  useEffect(() => {
    const timer = setTimeout(() => {
      setProjectsRaw(prev => {
        const updated = prev.map(p =>
          p.id === activeId
            ? { ...p, rI, rB, rE, kl, tba, bya, parkering, kjellerBYA, byaMode, tomte, ugType, ugMan, ugMaks, adresse, yttervegg, innervegg, bodInput }
            : p
        );
        saveProjects(updated);
        saveActiveId(activeId);
        setLastSaved(new Date().toLocaleTimeString('nb-NO'));
        return updated;
      });
    }, 500);
    return () => clearTimeout(timer);
  }, [rI, rB, rE, kl, tba, bya, parkering, kjellerBYA, byaMode, tomte, ugType, ugMan, ugMaks, adresse, activeId, yttervegg, innervegg, bodInput]);

  // ─── Prosjektbytte ───────────────────────────────────────────────────────
  const switchProject = useCallback((id) => {
    setProjectsRaw(prev => {
      const updated = prev.map(p =>
        p.id === activeId
          ? { ...p, rI, rB, rE, kl, tba, bya, parkering, kjellerBYA, byaMode, tomte, ugType, ugMan, ugMaks, adresse, yttervegg, innervegg, bodInput }
          : p
      );
      saveProjects(updated);
      const target = updated.find(p => p.id === id);
      if (target) {
        setRI(target.rI || []);
        setRB(target.rB || []);
        setRE(target.rE || []);
        setKL(target.kl || []);
        setTBA(target.tba || []);
        setBya(target.bya || []);
        setParkering(target.parkering || emptyParkering());
        setKjellerBYA(target.kjellerBYA || { enabled: false, l: '', b: '' });
        setByaMode(target.byaMode || 'manual');
        setTomte(target.tomte || '');
        setUgType(target.ugType || 'pctbya');
        setUgMan(target.ugMan || '');
        setUgMaks(target.ugMaks || '');
        setAdresse(target.adresse || '');
        setYttervegg(target.yttervegg || '');
        setInnervegg(target.innervegg || '');
        setBodInput(target.bodInput || '');
      }
      saveActiveId(id);
      setActiveIdRaw(id);
      return updated;
    });
  }, [activeId, rI, rB, rE, kl, tba, bya, parkering, kjellerBYA, tomte, ugType, ugMan, ugMaks, adresse, yttervegg, innervegg, bodInput]);

  const addProject = useCallback(() => {
    const name = window.prompt('Navn på nytt prosjekt:', 'Nytt prosjekt');
    if (!name) return;
    const p = emptyProject(name.trim());
    setProjectsRaw(prev => {
      const updated = [...prev, p];
      saveProjects(updated);
      return updated;
    });
    setTimeout(() => switchProject(p.id), 0);
  }, [switchProject]);

  const renameProject = useCallback((id, name) => {
    setProjectsRaw(prev => {
      const updated = prev.map(p => p.id === id ? { ...p, name } : p);
      saveProjects(updated);
      return updated;
    });
  }, []);

  // FIX: P1-1 — window.confirm og switchProject er fjernet fra setProjectsRaw-updateren.
  // State-updatere skal være rene funksjoner uten side effects (React strict mode).
  const deleteProject = useCallback((id) => {
    if (projects.length <= 1) return;
    if (!window.confirm('Slett prosjektet?')) return;
    setProjectsRaw(prev => {
      const updated = prev.filter(p => p.id !== id);
      saveProjects(updated);
      return updated;
    });
    if (id === activeId) {
      const next = projects.find(p => p.id !== id);
      if (next) switchProject(next.id);
    }
  }, [projects, activeId, switchProject]);

  // ─── Commit-funksjoner ───────────────────────────────────────────────────
  const makeCommit = (setter) => (id, type, l, b, v, h, etasje, unit, extra = {}) => {
    setter(prev => prev.map(r =>
      r.id === id ? { ...r, type, romKlasse: extra.romKlasse || r.romKlasse || classifyRomType(type), l, b, v, h, etasje, unit, ...extra } : r
    ));
  };

  const commitRI  = useCallback(makeCommit(setRI),  []);
  const commitRB  = useCallback(makeCommit(setRB),  []);
  const commitRE  = useCallback(makeCommit(setRE),  []);
  const commitKL  = useCallback(makeCommit(setKL),  []);
  const commitTBA = useCallback(makeCommit(setTBA), []);

  const commitBYA = useCallback((id, type, l, b, v) => {
    setBya(prev => prev.map(r => r.id === id ? { ...r, type, l, b, v } : r));
  }, []);

  // ─── Delete-funksjoner ───────────────────────────────────────────────────
  const makeDelete = (setter) => (id) => setter(prev => prev.filter(r => r.id !== id));
  const deleteRI  = useCallback(makeDelete(setRI),  []);
  const deleteRB  = useCallback(makeDelete(setRB),  []);
  const deleteRE  = useCallback(makeDelete(setRE),  []);
  const deleteKL  = useCallback(makeDelete(setKL),  []);
  const deleteTBA = useCallback(makeDelete(setTBA), []);
  const deleteBYA = useCallback(makeDelete(setBya), []);

  // ─── Add-funksjoner ──────────────────────────────────────────────────────
  const addRI  = useCallback((etasje) => setRI(prev => [...prev, { ...makeNewRoom('Stue', 'P-ROM'), etasje: etasje || ETASJER[0] }]), []);
  // FIX: Avvik 7 — BRA-b standardklasse endret fra 'P-ROM' til 'S-ROM'.
  // BRA-b er en egen arealkategori (AREAL-3 i NS 3940:2023) og teller ikke som P-ROM.
  const addRB  = useCallback((etasje) => setRB(prev => [...prev, { ...makeNewRoom('Innglasset balkong', 'S-ROM'), etasje: etasje || ETASJER[0] }]), []);
  const addRE  = useCallback((etasje) => setRE(prev => [...prev, { ...makeNewRoom('Bod', 'S-ROM'), etasje: etasje || ETASJER[0] }]), []);
  const addKL  = useCallback(() => setKL(prev => [...prev, makeNewRoom('Kjeller', 'S-ROM')]), []);
  const addTBA = useCallback(() => setTBA(prev => [...prev, makeNewRoom('Åpen balkong', 'S-ROM')]), []);
  const addBYA = useCallback(() => setBya(prev => [...prev, {
    id: stableId(), type: 'Garasje', l: '', b: '', v: '', x: 80, y: 80,
  }]), []);

  const updatePos = useCallback((id, x, y) => {
    const up = setter => setter(prev => prev.map(r => r.id === id ? { ...r, x, y } : r));
    up(setRI); up(setRB); up(setRE); up(setKL); up(setTBA); up(setBya);
  }, []);

  return {
    projects, activeId, activeProject,
    rI, rB, rE, kl, tba, bya,
    parkering, setParkering,
    kjellerBYA, setKjellerBYA,
    byaMode, setByaMode,
    tomte, setTomte,
    ugType, setUgType,
    ugMan, setUgMan,
    ugMaks, setUgMaks,
    adresse, setAdresse,
    yttervegg, setYttervegg,
    innervegg, setInnervegg,
    bodInput, setBodInput,
    lastSaved,
    switchProject, addProject, renameProject, deleteProject,
    commitRI, commitRB, commitRE, commitKL, commitTBA, commitBYA,
    deleteRI, deleteRB, deleteRE, deleteKL, deleteTBA, deleteBYA,
    addRI, addRB, addRE, addKL, addTBA, addBYA,
    updatePos,
  };
}
