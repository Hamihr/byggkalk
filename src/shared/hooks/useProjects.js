import { useState, useEffect, useCallback } from 'react';
import { loadProjects, saveProjects, loadActiveId, saveActiveId, emptyProject } from '../utils/storage.js';
import { classifyRomType, emptyParkering } from '../../constants/norms.js';
import { ETASJER, WALL_NAMES } from '../../constants/roomTypes.js';

let _ctr = 1;
const stableId = () => 'r' + (_ctr++);

function buildDefaultWalls(count = 4) {
  return Array.from({ length: Math.max(1, Math.min(8, Number(count) || 4)) }, (_, idx) => ({
    id: `w${idx + 1}`,
    label: WALL_NAMES[idx] || `Vegg ${idx + 1}`,
    type: idx < 4 ? 'Yttervegg' : 'Innervegg',
    thickness: '',
  }));
}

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
            ? { ...p, rI, rB, rE, kl, tba, bya, parkering, tomte, ugType, ugMan, ugMaks, adresse, yttervegg, innervegg, bodInput }
            : p
        );
        saveProjects(updated);
        saveActiveId(activeId);
        setLastSaved(new Date().toLocaleTimeString('nb-NO'));
        return updated;
      });
    }, 500);
    return () => clearTimeout(timer);
  }, [rI, rB, rE, kl, tba, bya, parkering, tomte, ugType, ugMan, ugMaks, adresse, activeId, yttervegg, innervegg, bodInput]);

  // ─── Prosjektbytte ───────────────────────────────────────────────────────
  const switchProject = useCallback((id) => {
    setProjectsRaw(prev => {
      const updated = prev.map(p =>
        p.id === activeId
          ? { ...p, rI, rB, rE, kl, tba, bya, parkering, tomte, ugType, ugMan, ugMaks, adresse, yttervegg, innervegg, bodInput }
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
  }, [activeId, rI, rB, rE, kl, tba, bya, parkering, tomte, ugType, ugMan, ugMaks, adresse, yttervegg, innervegg, bodInput]);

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

  const deleteProject = useCallback((id) => {
    setProjectsRaw(prev => {
      if (prev.length <= 1) return prev;
      if (!window.confirm('Slett prosjektet?')) return prev;
      const updated = prev.filter(p => p.id !== id);
      saveProjects(updated);
      if (id === activeId) {
        const next = updated[0];
        switchProject(next.id);
      }
      return updated;
    });
  }, [activeId, switchProject]);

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
  const addRI  = useCallback(() => setRI(prev => [...prev, makeNewRoom('Stue', 'P-ROM')]), []);
  const addRB  = useCallback(() => setRB(prev => [...prev, makeNewRoom('Innglasset balkong', 'P-ROM')]), []);
  const addRE  = useCallback(() => setRE(prev => [...prev, makeNewRoom('Bod', 'S-ROM')]), []);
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
