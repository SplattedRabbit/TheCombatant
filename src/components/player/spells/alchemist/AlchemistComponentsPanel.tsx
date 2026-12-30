/**
 * @module    AlchemistComponentsPanel
 * @summary   Alchemist Savant-exclusive Reagents Inventory Table.
 *            Lists all canonical expensive D&D 3.5e spell components & foci (from reagents-data.js)
 *            with direct quantity counters, search/filter pills, and an Alchemical Stock section.
 * @exports   AlchemistComponentsPanel
 * @reads     pc.alchemistComponents, pc.classes, pc.learnedSpells
 * @stateOps  updatePCBatch
 * @depends   REAGENTS_REGISTRY, alchemistComponentRules, CombatState, CombatSpells
 */

import React, { useMemo, useState } from 'react';
import { CombatState } from '@core/state.js';
import { CombatSpells } from '@core/spells.js';
import { createDefaultAlchemistComponents, isAlchemistSavant } from '@core/rules.js';
import { REAGENTS_REGISTRY } from '../../../../../js/data/reagents-data.js';
import { BrewItemModal } from './BrewItemModal';
import { SafeNumberInput } from '../../../shared/SafeNumberInput';
import { generateUUID } from '../../../../utils/uuid';
import type {
  AlchemistComponentEntry,
  AlchemistComponentsState,
  Combatant,
} from '../../../../types/combat';

interface AlchemistComponentsPanelProps {
  pc: Combatant;
}

interface ReagentDef {
  id: string;
  name: string;
  costGp: number;
  kind: 'material' | 'focus';
  spellKeys: string[];
  note?: string;
}

const ALCHEMICAL_PRESETS = [
  "Alchemist's Fire",
  'Acid Flask',
  'Spellvial',
  'Alchemical Mixture',
  'Universal Potion',
  'Poison',
];

function formatSpellName(spellKey: string): string {
  const sp = CombatSpells.REGISTRY?.[spellKey];
  if (sp?.name) return sp.name;
  return spellKey
    .split('_')
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
}

function cloneOrInitState(pc: Combatant): AlchemistComponentsState {
  if (pc.alchemistComponents) {
    return {
      ...createDefaultAlchemistComponents(),
      ...pc.alchemistComponents,
      reagentStock: pc.alchemistComponents.reagentStock
        ? { ...pc.alchemistComponents.reagentStock }
        : {},
      entries: Array.isArray(pc.alchemistComponents.entries)
        ? pc.alchemistComponents.entries.map((e) => ({ ...e }))
        : [],
    };
  }
  return createDefaultAlchemistComponents();
}

export const AlchemistComponentsPanel: React.FC<AlchemistComponentsPanelProps> = ({ pc }) => {
  const [filter, setFilter] = useState<'all' | 'mine' | 'stock'>('all');
  const [search, setSearch] = useState('');
  const [showAddForm, setShowAddForm] = useState(false);
  const [showBrewModal, setShowBrewModal] = useState(false);
  const [newName, setNewName] = useState('');
  const [newKind, setNewKind] = useState<'expensive' | 'focus' | 'reagent'>('expensive');
  const [newCostGp, setNewCostGp] = useState<number>(0);
  const [newQty, setNewQty] = useState<number>(1);

  const learnedSet = useMemo(
    () => new Set(Array.isArray(pc.learnedSpells) ? pc.learnedSpells : []),
    [pc.learnedSpells],
  );

  const stockMap = useMemo(
    () => pc.alchemistComponents?.reagentStock || {},
    [pc.alchemistComponents?.reagentStock],
  );

  const filteredReagents = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (REAGENTS_REGISTRY as ReagentDef[]).filter((r) => {
      const qty = Number(stockMap[r.id]) || 0;
      const usedByMine = r.spellKeys.some((k) => learnedSet.has(k));
      if (filter === 'mine' && !usedByMine) return false;
      if (filter === 'stock' && qty <= 0) return false;
      if (!q) return true;
      const spellNames = r.spellKeys.map(formatSpellName).join(' ').toLowerCase();
      return (
        r.name.toLowerCase().includes(q) ||
        (r.note || '').toLowerCase().includes(q) ||
        spellNames.includes(q)
      );
    });
  }, [filter, search, stockMap, learnedSet]);

  if (!isAlchemistSavant(pc)) return null;

  const state = cloneOrInitState(pc);
  const customEntries = state.entries.filter((e) => e.kind === 'expensive' || e.kind === 'focus');
  const alchemicalStockEntries = state.entries.filter((e) => e.kind === 'reagent');
  const inStockCount = (REAGENTS_REGISTRY as ReagentDef[]).filter((r) => (Number(stockMap[r.id]) || 0) > 0).length;

  const mutateState = (updater: (next: AlchemistComponentsState) => void) => {
    CombatState.updatePCBatch((freshPC) => {
      const next = cloneOrInitState(freshPC);
      updater(next);
      freshPC.alchemistComponents = next;
    });
  };

  const handleAdjustCatalogQty = (reagentId: string, delta: number) => {
    mutateState((next) => {
      if (!next.reagentStock) next.reagentStock = {};
      const nextQty = Math.max(0, (Number(next.reagentStock[reagentId]) || 0) + delta);
      if (nextQty === 0) {
        delete next.reagentStock[reagentId];
      } else {
        next.reagentStock[reagentId] = nextQty;
      }
    });
  };

  const handleAdjustEntry = (entryId: string, delta: number) => {
    mutateState((next) => {
      const target = next.entries.find((e) => e.id === entryId);
      if (!target) return;
      target.qty = Math.max(0, (Number(target.qty) || 0) + delta);
    });
  };

  const handleDeleteEntry = (entryId: string) => {
    mutateState((next) => {
      next.entries = next.entries.filter((e) => e.id !== entryId);
    });
  };

  const handleQuickAddAlchemical = (label: string) => {
    mutateState((next) => {
      const existing = next.entries.find((e) => e.kind === 'reagent' && e.name.toLowerCase() === label.toLowerCase());
      if (existing) {
        existing.qty = (Number(existing.qty) || 0) + 1;
        return;
      }
      const created: AlchemistComponentEntry = {
        id: generateUUID(),
        name: label,
        kind: 'reagent',
        qty: 1,
      };
      next.entries.push(created);
    });
  };

  const handleAddManual = () => {
    const trimmed = newName.trim();
    if (!trimmed) return;
    const parsedCost = Math.max(0, Math.floor(newCostGp) || 0);
    const parsedQty = Math.max(0, Math.floor(newQty) || 0);
    mutateState((next) => {
      next.entries.push({
        id: generateUUID(),
        name: trimmed,
        kind: newKind,
        qty: parsedQty,
        ...(parsedCost > 0 ? { unitCostGp: parsedCost } : {}),
      });
    });
    setNewName('');
    setNewCostGp(0);
    setNewQty(1);
    setShowAddForm(false);
  };

  const pillStyle = (active: boolean): React.CSSProperties => ({
    fontSize: '8px',
    fontWeight: 700,
    padding: '2px 7px',
    borderRadius: '10px',
    border: active ? '1px solid var(--red)' : '0.5px solid var(--pb)',
    background: active ? 'var(--red)' : 'rgba(200,169,110,0.12)',
    color: active ? '#fff' : 'var(--inkm)',
    cursor: 'pointer',
  });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', fontSize: '9px' }}>
      {/* Info bar + Brew button */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '6px', background: 'rgba(46, 125, 50, 0.08)', border: '0.5px solid rgba(46, 125, 50, 0.3)', borderRadius: '3px', padding: '4px 6px', fontSize: '8px', color: '#1b5e20' }}>
        <span><strong>Standard reagents (≤ 1 gp)</strong> are covered by your pouch.</span>
        <button
          type="button"
          className="btn btn-p"
          onClick={() => setShowBrewModal(true)}
          style={{ fontSize: '8px', padding: '2px 7px', flexShrink: 0, fontFamily: 'var(--font-title)', fontWeight: 700 }}
        >
          🧪 Brew Item
        </button>
      </div>

      {/* Filter pills + Search */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px', alignItems: 'center' }}>
        <button type="button" style={pillStyle(filter === 'all')} onClick={() => setFilter('all')}>
          All ({REAGENTS_REGISTRY.length})
        </button>
        <button type="button" style={pillStyle(filter === 'mine')} onClick={() => setFilter('mine')}>
          My Spells
        </button>
        <button type="button" style={pillStyle(filter === 'stock')} onClick={() => setFilter('stock')}>
          In Stock ({inStockCount})
        </button>
        <button
          type="button"
          className="btn"
          onClick={() => setShowAddForm((v) => !v)}
          style={{ fontSize: '8px', padding: '1px 6px', marginLeft: 'auto' }}
        >
          {showAddForm ? 'Cancel' : '+ Custom'}
        </button>
      </div>

      <input
        type="text"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        placeholder="Search reagent or spell (e.g. Ruby dust, Identify)..."
        className="cinput"
        style={{ width: '100%', fontSize: '9px', padding: '3px 6px', height: '22px', boxSizing: 'border-box' }}
      />

      {showAddForm && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px', padding: '5px', background: 'rgba(200,169,110,0.1)', border: '0.5px solid var(--pb)', borderRadius: '3px' }}>
          <input type="text" value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="Custom reagent / item" className="cinput" style={{ flex: '1 1 130px', fontSize: '9px', padding: '2px 5px', height: '20px' }} />
          <select value={newKind} onChange={(e) => setNewKind(e.target.value as 'expensive' | 'focus' | 'reagent')} style={{ fontSize: '9px', height: '20px', border: '0.5px solid var(--pb)', borderRadius: '2px' }}>
            <option value="expensive">Material</option>
            <option value="focus">Focus</option>
            <option value="reagent">Alchemical</option>
          </select>
          <SafeNumberInput
            value={newCostGp}
            min={0}
            onValueChange={(val) => setNewCostGp(val)}
            placeholder="gp"
            title="Unit cost in gp"
            style={{ width: '48px', fontSize: '9px', padding: '2px 4px', height: '20px', border: '0.5px solid var(--pb)', borderRadius: '2px' }}
          />
          <SafeNumberInput
            value={newQty}
            min={0}
            onValueChange={(val) => setNewQty(val)}
            placeholder="Qty"
            title="Quantity"
            style={{ width: '40px', fontSize: '9px', padding: '2px 4px', height: '20px', border: '0.5px solid var(--pb)', borderRadius: '2px' }}
          />
          <button type="button" className="btn btn-p" onClick={handleAddManual} style={{ fontSize: '8.5px', padding: '1px 8px', height: '20px' }}>Save</button>
        </div>
      )}

      {/* Main Reagent Inventory Table */}
      <div style={{ border: '0.5px solid var(--pb)', borderRadius: '3px', overflow: 'hidden', maxHeight: '300px', overflowY: 'auto' }}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 46px 64px', gap: '4px', padding: '3px 6px', background: 'var(--red)', color: '#fff', fontSize: '7.5px', fontWeight: 700, textTransform: 'uppercase', position: 'sticky', top: 0 }}>
          <span>Reagent / Used By</span>
          <span style={{ textAlign: 'right' }}>gp</span>
          <span style={{ textAlign: 'center' }}>Qty</span>
        </div>

        {filteredReagents.length === 0 ? (
          <div style={{ padding: '10px', fontSize: '8.5px', color: 'var(--inkl)', fontStyle: 'italic', textAlign: 'center' }}>
            No reagents match this filter.
          </div>
        ) : (
          filteredReagents.map((r, idx) => {
            const qty = Number(stockMap[r.id]) || 0;
            const usedByMine = r.spellKeys.some((k) => learnedSet.has(k));
            const spellsLabel = r.spellKeys.map(formatSpellName).join(', ');
            return (
              <div
                key={r.id}
                style={{
                  display: 'grid',
                  gridTemplateColumns: '1fr 46px 64px',
                  alignItems: 'center',
                  gap: '4px',
                  padding: '3px 6px',
                  background: qty > 0
                    ? 'rgba(46, 125, 50, 0.08)'
                    : idx % 2 === 0
                      ? 'rgba(200,169,110,0.08)'
                      : 'rgba(255,255,255,0.5)',
                  borderBottom: '0.5px solid rgba(200,169,110,0.25)',
                }}
              >
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontWeight: 700, color: usedByMine ? 'var(--red)' : 'var(--ink)', fontSize: '8.5px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {r.kind === 'focus' ? '🔮 ' : '💎 '}
                    {r.name}
                    {usedByMine && qty === 0 && (
                      <span style={{ marginLeft: '4px', fontSize: '6.5px', color: '#b71c1c', background: 'rgba(198,40,40,0.14)', padding: '0 3px', borderRadius: '2px', fontWeight: 700 }}>
                        Missing
                      </span>
                    )}
                  </div>
                  <div style={{ fontSize: '7px', color: 'var(--inkl)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={`${spellsLabel}${r.note ? ` — ${r.note}` : ''}`}>
                    {usedByMine ? '★ ' : ''}{spellsLabel}
                  </div>
                </div>
                <div style={{ textAlign: 'right', fontSize: '8px', color: 'var(--inkm)', fontWeight: 600 }}>
                  {r.costGp}
                </div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '2px' }}>
                  <button type="button" className="btn" onClick={() => handleAdjustCatalogQty(r.id, -1)} disabled={qty <= 0} style={{ padding: '0 4px', fontSize: '9px', height: '17px' }}>−</button>
                  <strong style={{ minWidth: '16px', textAlign: 'center', color: qty > 0 ? '#1b5e20' : 'var(--inkl)' }}>{qty}</strong>
                  <button type="button" className="btn" onClick={() => handleAdjustCatalogQty(r.id, 1)} style={{ padding: '0 4px', fontSize: '9px', height: '17px' }}>+</button>
                </div>
              </div>
            );
          })
        )}

        {customEntries.map((entry) => (
          <div
            key={entry.id}
            style={{
              display: 'grid',
              gridTemplateColumns: '1fr 46px 64px',
              alignItems: 'center',
              gap: '4px',
              padding: '3px 6px',
              background: entry.qty > 0 ? 'rgba(46, 125, 50, 0.08)' : 'rgba(200,169,110,0.08)',
              borderBottom: '0.5px solid rgba(200,169,110,0.25)',
            }}
          >
            <div style={{ minWidth: 0, display: 'flex', alignItems: 'center', gap: '4px' }}>
              <span style={{ fontWeight: 700, fontSize: '8.5px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {entry.kind === 'focus' ? '🔮 ' : '💎 '}
                {entry.name}
              </span>
              <button type="button" className="btn" onClick={() => handleDeleteEntry(entry.id)} style={{ padding: '0 3px', fontSize: '7px', height: '14px', color: 'var(--inkl)' }} title="Remove">✕</button>
            </div>
            <div style={{ textAlign: 'right', fontSize: '8px', color: 'var(--inkm)' }}>{entry.unitCostGp || '—'}</div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '2px' }}>
              <button type="button" className="btn" onClick={() => handleAdjustEntry(entry.id, -1)} disabled={entry.qty <= 0} style={{ padding: '0 4px', fontSize: '9px', height: '17px' }}>−</button>
              <strong style={{ minWidth: '16px', textAlign: 'center' }}>{entry.qty}</strong>
              <button type="button" className="btn" onClick={() => handleAdjustEntry(entry.id, 1)} style={{ padding: '0 4px', fontSize: '9px', height: '17px' }}>+</button>
            </div>
          </div>
        ))}
      </div>

      {/* Alchemical Stock (Real Consumables) */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
        <div style={{ fontSize: '8px', fontWeight: 700, color: 'var(--red)', textTransform: 'uppercase' }}>
          🧪 Alchemical Stock ({alchemicalStockEntries.length})
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '3px' }}>
          {ALCHEMICAL_PRESETS.map((preset) => (
            <button key={preset} type="button" className="btn" onClick={() => handleQuickAddAlchemical(preset)} style={{ fontSize: '7.5px', padding: '1px 5px', background: 'rgba(200,169,110,0.12)' }}>
              + {preset}
            </button>
          ))}
        </div>
        {alchemicalStockEntries.map((entry) => (
          <div key={entry.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '2px 6px', background: 'rgba(200,169,110,0.08)', border: '0.5px solid var(--pb)', borderRadius: '3px' }}>
            <strong style={{ fontSize: '8.5px' }}>🧪 {entry.name}</strong>
            <div style={{ display: 'flex', alignItems: 'center', gap: '2px' }}>
              <button type="button" className="btn" onClick={() => handleAdjustEntry(entry.id, -1)} disabled={entry.qty <= 0} style={{ padding: '0 5px', fontSize: '9px', height: '17px' }}>−</button>
              <strong style={{ minWidth: '16px', textAlign: 'center' }}>{entry.qty}</strong>
              <button type="button" className="btn" onClick={() => handleAdjustEntry(entry.id, 1)} style={{ padding: '0 5px', fontSize: '9px', height: '17px' }}>+</button>
              <button type="button" className="btn" onClick={() => handleDeleteEntry(entry.id)} style={{ padding: '0 3px', fontSize: '7px', height: '17px', color: 'var(--inkl)' }} title="Remove">✕</button>
            </div>
          </div>
        ))}
      </div>

      <BrewItemModal
        isOpen={showBrewModal}
        pc={pc}
        onClose={() => setShowBrewModal(false)}
      />
    </div>
  );
};
