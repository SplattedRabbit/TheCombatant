/**
 * @module    PCClassesManager
 * @summary   Race selector and multiclass manager (+ Class form, validation, and level changes) in PCAttributes.
 */

import React, { useState, useRef, useEffect, useMemo } from 'react';
import { CombatState } from '@core/state.js';
import { CombatRules } from '@core/rules.js';
import { showCustomAlert, showCustomConfirm } from '@core/ui/components/dialogs.js';
import { useRulebooks } from '../../../context/RulebookContext';

import type { Combatant } from '../../../types/combat';

interface ClassRegistryEntry {
  key: string;
  name: string;
  isPrestige?: boolean;
  source?: string;
  [key: string]: unknown;
}

interface PCClassesManagerProps {
  pc: Combatant;
}

export const PCClassesManager: React.FC<PCClassesManagerProps> = ({ pc }) => {
  const { isSourceAllowed } = useRulebooks();
  const [showAddForm, setShowAddForm] = useState(false);
  const [newClassKey, setNewClassKey] = useState('fighter');
  const [newClassLvl, setNewClassLvl] = useState(1);
  const [classFilter, setClassFilter] = useState<'all' | 'phb' | 'expansion' | 'prestige'>('all');
  const [classSearch, setClassSearch] = useState('');
  const prevFilterRef = useRef({ filter: 'all', search: '' });

  const classesCount = Array.isArray(pc.classes) ? pc.classes.length : 0;
  const availableClasses = useMemo(
    () => (CombatRules.CLASSES as ClassRegistryEntry[]) || [],
    []
  );

  const formatPrereqLines = (validation: { metDetails?: Array<Record<string, unknown>> }) => {
    return (validation.metDetails || []).map((req) => {
      const color = req.met ? '#2e7d32' : '#d32f2f';
      return `<div style="color: ${color}; margin-bottom: 10px;"><strong>${String(req.label || '')}</strong><br/>[Current: ${String(req.current ?? '')} / Required: ${String(req.required ?? '')}]</div>`;
    }).join('');
  };

  const handleRaceChange = (val: string) => {
    CombatState.updatePCBatch<Combatant & { baseBw?: number }>((freshPC) => {
      freshPC.race = val;
      freshPC.isHuman = (val === 'human');
      const lowSpeedRaces = ['dwarf', 'gnome', 'halfling', 'deep_halfling'];
      freshPC.baseBw = lowSpeedRaces.includes(val) ? 20 : 30;
      freshPC.levelAdjustment = (val === 'tiefling' || val === 'lizardfolk') ? 1 : 0;
      if (val === 'tiefling') {
        freshPC.resistances = 'Cold 5, Electricity 5, Fire 5';
      } else if (freshPC.resistances === 'Cold 5, Electricity 5, Fire 5') {
        freshPC.resistances = '';
      }
    });
  };

  const handleAddClass = () => {
    if (classesCount >= 5) {
      showCustomAlert("Class Limit", "More than 5 classes are not supported.");
      return;
    }
    const clsDef = availableClasses.find((x) => x.key === newClassKey);
    const isAlreadyChosen = pc.classes?.some((c) => c.classType === newClassKey);
    const validation = CombatRules.validatePrestigeClassPrereqs(pc, newClassKey);
    const isAvailable = !clsDef?.isPrestige || isAlreadyChosen || validation.success;

    const addClassNow = (specialTextConfirmed?: boolean) => {
      CombatState.updatePCBatch<Combatant & { rebuildStatModifiers?: () => void }>((freshPC) => {
        if (specialTextConfirmed) {
          freshPC.prestigeSpecialTextConfirmed = { ...freshPC.prestigeSpecialTextConfirmed, [newClassKey]: true };
        }
        if (!Array.isArray(freshPC.classes)) freshPC.classes = [];
        freshPC.classes.push({ classType: newClassKey, level: newClassLvl });
        freshPC.rebuildStatModifiers?.();
      });
      setShowAddForm(false);
    };

    if (!isAvailable) {
      const lines = formatPrereqLines(validation);
      if (CombatRules.isOnlySpecialTextUnmet(validation)) {
        showCustomConfirm(
          `Prerequisites for ${clsDef?.name || newClassKey}`,
          `<div style="text-align: left; max-height: 300px; overflow-y: auto; padding: 4px;"><p style="margin-bottom: 12px; color: var(--ink);">All requirements are met except for one special condition that must be manually confirmed:</p>${lines}<p style="margin-top: 12px; color: var(--ink);">Do you confirm that this condition is met?</p></div>`,
          () => addClassNow(true)
        );
      } else {
        showCustomAlert(
          `Prerequisites for ${clsDef?.name || newClassKey}`,
          `<div style="text-align: left; max-height: 300px; overflow-y: auto; padding: 4px;"><p style="margin-bottom: 12px; color: var(--ink);">You do not yet meet the prerequisites for this prestige class:</p>${lines}</div>`,
          "OK",
          "🔒"
        );
      }
      return;
    }
    addClassNow(false);
  };

  const handleRemoveClass = (idx: number) => {
    CombatState.updatePCBatch<Combatant & { rebuildStatModifiers?: () => void }>((freshPC) => {
      if (Array.isArray(freshPC.classes)) {
        freshPC.classes.splice(idx, 1);
        freshPC.rebuildStatModifiers?.();
      }
    });
  };

  const getClassCategory = (cls: ClassRegistryEntry): 'phb' | 'expansion' | 'prestige' => {
    if (cls.isPrestige) return 'prestige';
    if (cls.source === 'phb2' || cls.source === 'ca') return 'expansion';
    return 'phb';
  };

  const startedClassKeys = useMemo(
    () => new Set((pc.classes || []).map((c) => c.classType)),
    [pc.classes]
  );
  const filteredAddClasses = availableClasses.filter((cls) => {
    if (cls.key === 'custom') return false;
    if (!isSourceAllowed(cls.source) && !startedClassKeys.has(cls.key)) return false;
    const cat = getClassCategory(cls);
    if (classFilter !== 'all' && cat !== classFilter) return false;
    if (classSearch.trim()) {
      const q = classSearch.toLowerCase();
      return (cls.name || '').toLowerCase().includes(q);
    }
    return true;
  });

  useEffect(() => {
    const hasExpansionAccess =
      isSourceAllowed('phb2') ||
      isSourceAllowed('ca') ||
      availableClasses.some((c) => !c.isPrestige && (c.source === 'phb2' || c.source === 'ca') && startedClassKeys.has(c.key));
    if (classFilter === 'expansion' && !hasExpansionAccess) {
      setClassFilter('all');
    }
  }, [classFilter, isSourceAllowed, availableClasses, startedClassKeys]);

  useEffect(() => {
    const prev = prevFilterRef.current;
    if (prev.filter !== classFilter || prev.search !== classSearch) {
      prevFilterRef.current = { filter: classFilter, search: classSearch };
      const stillValid = filteredAddClasses.some((c) => c.key === newClassKey);
      if (!stillValid && filteredAddClasses.length > 0) {
        setNewClassKey(filteredAddClasses[0].key);
      }
    }
  }, [classFilter, classSearch, filteredAddClasses, newClassKey]);

  return (
    <div
      style={{
        background: 'rgba(139,26,26,0.04)',
        border: '0.5px solid rgba(139,26,26,0.15)',
        borderRadius: '2px',
        padding: '5px 6px',
        marginBottom: '4px',
        display: 'flex',
        flexDirection: 'column',
        gap: '4px'
      }}
    >
      {/* Race Selector */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '0.5px solid rgba(139,26,26,0.1)', paddingBottom: '4px', marginBottom: '2px' }}>
        <span style={{ fontFamily: 'var(--font-title)', fontSize: '9px', color: 'var(--red)', fontWeight: 600, letterSpacing: '0.3px' }}>🧬 Race</span>
        <select
          id="pcRaceSelect"
          value={pc.race || 'human'}
          onChange={(e) => handleRaceChange(e.target.value)}
          className="cinput"
          style={{ fontSize: '8px', height: '14px', padding: '0 2px', width: '80px', textAlign: 'center', outline: 'none', cursor: 'pointer' }}
        >
          <option value="human">Human</option>
          <option value="elf">Elf</option>
          <option value="dwarf">Dwarf</option>
          <option value="gnome">Gnome</option>
          <option value="halfling">Halfling</option>
          <option value="deep_halfling">Deep Halfling</option>
          <option value="half_elf">Half-Elf</option>
          <option value="half_orc">Half-Orc</option>
          <option value="tiefling">Tiefling</option>
          <option value="lizardfolk">Lizardfolk</option>
          <option value="anima_construct">Anima-Construct</option>
        </select>
      </div>

      {/* Classes & Levels Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span style={{ fontFamily: 'var(--font-title)', fontSize: '9px', color: 'var(--red)', fontWeight: 600, letterSpacing: '0.3px' }}>🎭 Classes &amp; Levels</span>
        <div style={{ display: 'flex', gap: '3px' }}>
          {classesCount < 4 && !showAddForm && (
            <button
              className="btn btn-p"
              onClick={() => setShowAddForm(true)}
              style={{ fontSize: '7px', padding: '1px 4px', lineHeight: 1, borderColor: 'var(--pb)', background: 'rgba(139,26,26,0.05)', color: 'var(--red)' }}
            >
              + Class
            </button>
          )}
        </div>
      </div>
      
      {/* Class List */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
        {classesCount > 0 && (
          pc.classes.map((c, idx: number) => (
            <div
              key={idx}
              style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'rgba(200, 169, 110, 0.1)', border: '0.5px solid var(--pb)', borderRadius: '1px', padding: '2px 4px', fontSize: '8px' }}
            >
              <select
                className="cinput pc-class-type-select"
                value={c.classType}
                onChange={(e) => {
                  const newType = e.target.value;
                  const clsDef = availableClasses.find((x) => x.key === newType);
                  const isAlreadyChosen = pc.classes?.some((x) => x.classType === newType);
                  const validation = CombatRules.validatePrestigeClassPrereqs(pc, newType);
                  const isAvailable = !clsDef?.isPrestige || isAlreadyChosen || validation.success;
                  if (!isAvailable) {
                    const lines = formatPrereqLines(validation);
                    if (CombatRules.isOnlySpecialTextUnmet(validation)) {
                      showCustomConfirm(
                        `Prerequisites for ${clsDef?.name || newType}`,
                        `<div style="text-align: left; max-height: 300px; overflow-y: auto; padding: 4px;"><p style="margin-bottom: 12px; color: var(--ink);">All requirements are met except for one special condition that must be manually confirmed:</p>${lines}<p style="margin-top: 12px; color: var(--ink);">Do you confirm that this condition is met?</p></div>`,
                        () => {
                          CombatState.updatePCBatch((freshPC) => {
                            freshPC.prestigeSpecialTextConfirmed = { ...freshPC.prestigeSpecialTextConfirmed, [newType]: true };
                          });
                          CombatState.updatePCClassType(idx, newType);
                        }
                      );
                    } else {
                      showCustomAlert(
                        `Prerequisites for ${clsDef?.name || newType}`,
                        `<div style="text-align: left; max-height: 300px; overflow-y: auto; padding: 4px;"><p style="margin-bottom: 12px; color: var(--ink);">You do not yet meet the prerequisites for this prestige class:</p>${lines}</div>`,
                        "OK",
                        "🔒"
                      );
                    }
                    return;
                  }
                  CombatState.updatePCClassType(idx, newType);
                }}
                style={{ fontSize: '8px', height: '13px', padding: 0, flex: 1, border: 'none', background: 'transparent', fontWeight: 600, color: 'var(--inkm)', outline: 'none', cursor: 'pointer' }}
              >
                <optgroup label="── Core (PHB) ──">
                  {availableClasses
                    .filter((x) => !x.isPrestige && (x.source === 'phb' || !x.source) && x.key !== 'custom')
                    .map((cls) => (
                      <option key={cls.key} value={cls.key}>{cls.name}</option>
                    ))}
                </optgroup>
                <optgroup label="── Erweiterungen ──">
                  {availableClasses
                    .filter((x) => !x.isPrestige && (x.source === 'phb2' || x.source === 'ca'))
                    .map((cls) => (
                      <option key={cls.key} value={cls.key}>{cls.name} [{cls.source?.toUpperCase()}]</option>
                    ))}
                </optgroup>
                <optgroup label="── Prestige ──">
                  {availableClasses
                    .filter((x) => x.isPrestige)
                    .map((cls) => {
                      const isAlreadyChosen = pc.classes?.some((x) => x.classType === cls.key);
                      const validation = CombatRules.validatePrestigeClassPrereqs(pc, cls.key);
                      const isAvailable = isAlreadyChosen || validation.success;
                      const hardLocked = !isAvailable && !CombatRules.isOnlySpecialTextUnmet(validation);
                      const suffix = hardLocked ? ' (Locked)' : (!isAvailable ? ' (Confirm Required)' : '');
                      return (<option key={cls.key} value={cls.key}>{cls.name}{suffix}</option>);
                    })}
                </optgroup>
              </select>
              
              <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                <select
                  className="cinput pc-class-lvl-select"
                  value={c.level}
                  onChange={(e) => CombatState.updatePCClassLevel(idx, parseInt(e.target.value) || 1)}
                  style={{ fontSize: '8px', height: '14px', padding: 0, width: '44px', textAlign: 'center', lineHeight: 1.2, cursor: 'pointer' }}
                >
                  {Array.from({ length: 20 }, (_, i) => i + 1).map((lvl) => (
                    <option key={lvl} value={lvl}>{lvl}</option>
                  ))}
                </select>
                <button
                  className="xbtn xbtn-del btn-remove-class"
                  onClick={() => handleRemoveClass(idx)}
                  style={{ padding: '0 3px', fontSize: '7.5px', height: '13px', lineHeight: '11px' }}
                  title="Remove Class"
                >
                  ✕
                </button>
              </div>
            </div>
          ))
        )}
      </div>
      
      {/* Add Class Form */}
      {showAddForm && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '3px', background: 'rgba(200,169,110,0.15)', border: '0.5px solid var(--pb)', borderRadius: '1.5px', padding: '3px', marginTop: '2px' }}>
          <div style={{ display: 'flex', gap: '2px', flexWrap: 'wrap' }}>
            {(['all', 'phb', 'expansion', 'prestige'] as const)
              .filter(
                (tab) =>
                  tab !== 'expansion' ||
                  isSourceAllowed('phb2') ||
                  isSourceAllowed('ca') ||
                  availableClasses.some((c) => !c.isPrestige && (c.source === 'phb2' || c.source === 'ca') && startedClassKeys.has(c.key))
              )
              .map(tab => (
              <button
                key={tab}
                onClick={() => setClassFilter(tab)}
                style={{
                  fontSize: '6.5px', padding: '1px 4px', lineHeight: 1.3, cursor: 'pointer',
                  border: '0.5px solid var(--pb)', borderRadius: '1px',
                  fontFamily: 'var(--font-body)',
                  background: classFilter === tab ? 'var(--red)' : 'rgba(139,26,26,0.06)',
                  color: classFilter === tab ? '#fff' : 'var(--inkm)',
                  fontWeight: classFilter === tab ? 700 : 400,
                }}
              >
                {tab === 'all' ? 'All' : tab === 'phb' ? 'Core PHB' : tab === 'expansion' ? 'PHB2 / CA' : 'Prestige'}
              </button>
            ))}
          </div>
          <input
            type="text"
            placeholder="Search class..."
            value={classSearch}
            onChange={(e) => setClassSearch(e.target.value)}
            className="cinput"
            style={{ fontSize: '7.5px', height: '14px', padding: '0 4px', width: '100%' }}
          />
          <div style={{ display: 'flex', gap: '3px' }}>
            <select
              value={newClassKey}
              onChange={(e) => setNewClassKey(e.target.value)}
              className="cinput"
              style={{ fontSize: '7.5px', height: '14px', padding: '0 2px', flex: 1, cursor: 'pointer' }}
            >
              {filteredAddClasses.length === 0 ? (
                <option value="" disabled>No classes match</option>
              ) : (
                <>
                  {[
                    { label: 'Core Classes (PHB)', items: filteredAddClasses.filter((c) => !c.isPrestige && (!c.source || c.source === 'phb')) },
                    { label: "Player's Handbook II (PHB2)", items: filteredAddClasses.filter((c) => !c.isPrestige && c.source === 'phb2') },
                    { label: 'Complete Adventurer (CA)', items: filteredAddClasses.filter((c) => !c.isPrestige && c.source === 'ca') },
                    { label: 'Prestige Classes', items: filteredAddClasses.filter((c) => c.isPrestige) },
                  ]
                    .filter((g) => g.items.length > 0)
                    .map((group) => (
                      <optgroup key={group.label} label={group.label}>
                        {group.items.map((cls) => {
                          const isAlreadyChosen = pc.classes?.some((x) => x.classType === cls.key);
                          const validation = CombatRules.validatePrestigeClassPrereqs(pc, cls.key);
                          const isAvailable = !cls.isPrestige || isAlreadyChosen || validation.success;
                          const hardLocked = !isAvailable && !CombatRules.isOnlySpecialTextUnmet(validation);
                          const suffix = hardLocked ? ' 🔒' : (!isAvailable ? ' ⚠' : '');
                          return (
                            <option key={cls.key} value={cls.key}>
                              {cls.name}{suffix}
                            </option>
                          );
                        })}
                      </optgroup>
                    ))}
                </>
              )}
            </select>
            <select
              value={newClassLvl}
              onChange={(e) => setNewClassLvl(parseInt(e.target.value) || 1)}
              className="cinput"
              style={{ fontSize: '7.5px', height: '14px', padding: 0, width: '28px', textAlign: 'center', cursor: 'pointer' }}
            >
              {Array.from({ length: 20 }, (_, i) => i + 1).map((lvl) => (
                <option key={lvl} value={lvl}>{lvl}</option>
              ))}
            </select>
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '2px' }}>
            <button className="btn btn-p" onClick={handleAddClass} style={{ fontSize: '7px', padding: '1px 5px' }}>Add</button>
            <button className="btn" onClick={() => { setShowAddForm(false); setClassSearch(''); setClassFilter('all'); }} style={{ fontSize: '7px', padding: '1px 5px' }}>✕</button>
          </div>
        </div>
      )}
    </div>
  );
};
