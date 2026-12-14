/**
 * @module    PrestigeSpellLinkSection
 * @summary   Dropdown selectors for linking spellcaster progression in Mystic Theurge and Arcane Trickster prestige classes.
 */

import React from 'react';
import { CLASSES_LIST } from '../constants';
import type { LevelConfigDraft, PrestigeSpellLinkEntry } from '../../../../services/levelup/levelUpAdapter';
import type { DraftPCState } from '../helpers';
import type { CharClass } from '../../../../types/combat';

export interface PrestigeSpellLinkSectionProps {
  currentConfig: LevelConfigDraft;
  currentDraft: DraftPCState | null;
  currentLevelIndex: number;
  updateLevelConfig: <K extends keyof LevelConfigDraft>(idx: number, key: K, val: LevelConfigDraft[K]) => void;
}

export const PrestigeSpellLinkSection: React.FC<PrestigeSpellLinkSectionProps> = ({
  currentConfig,
  currentDraft,
  currentLevelIndex,
  updateLevelConfig,
}) => {
  if (!currentDraft) return null;

  const classes: CharClass[] = currentDraft.classesList || currentDraft.draftPC?.classes || [];
  const mtRaw = currentConfig.prestigeSpellLinks?.mystic_theurge;
  const mtLinks: PrestigeSpellLinkEntry = typeof mtRaw === 'object' && mtRaw !== null ? mtRaw : {};

  if (currentConfig.classType === 'mystic_theurge') {
    return (
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: '8px',
          marginTop: '10px',
          padding: '10px',
          border: '1px solid var(--pb)',
          borderRadius: '4px',
          background: 'rgba(200, 169, 110, 0.05)',
        }}
      >
        <strong style={{ fontSize: '11px', color: 'var(--red)', fontFamily: 'var(--font-title)' }}>
          ✦ Mystic Theurge Spell Linking
        </strong>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
          <label style={{ fontSize: '10px', fontWeight: 'bold' }}>Arcane Class (+1 Caster Level)</label>
          <select
            value={mtLinks.arcane || ''}
            onChange={(e) => {
              const links = { ...mtLinks, arcane: e.target.value };
              updateLevelConfig(currentLevelIndex, 'prestigeSpellLinks', {
                ...currentConfig.prestigeSpellLinks,
                mystic_theurge: links,
              });
            }}
            className="cinput"
            style={{ width: '100%', fontSize: '11.5px', height: '28px', padding: '0 4px' }}
          >
            <option value="" disabled>
              -- Select Arcane Class --
            </option>
            {classes
              .filter((cl: CharClass) => ['wizard', 'sorcerer', 'bard'].includes(cl.classType))
              .map((cl: CharClass) => (
                <option key={cl.classType} value={cl.classType}>
                  {CLASSES_LIST.find((x) => x.key === cl.classType)?.name || cl.classType} (Lvl {cl.level})
                </option>
              ))}
          </select>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', marginTop: '6px' }}>
          <label style={{ fontSize: '10px', fontWeight: 'bold' }}>Divine Class (+1 Caster Level)</label>
          <select
            value={mtLinks.divine || ''}
            onChange={(e) => {
              const links = { ...mtLinks, divine: e.target.value };
              updateLevelConfig(currentLevelIndex, 'prestigeSpellLinks', {
                ...currentConfig.prestigeSpellLinks,
                mystic_theurge: links,
              });
            }}
            className="cinput"
            style={{ width: '100%', fontSize: '11.5px', height: '28px', padding: '0 4px' }}
          >
            <option value="" disabled>
              -- Select Divine Class --
            </option>
            {classes
              .filter((cl: CharClass) => ['cleric', 'druid', 'paladin', 'ranger'].includes(cl.classType))
              .map((cl: CharClass) => (
                <option key={cl.classType} value={cl.classType}>
                  {CLASSES_LIST.find((x) => x.key === cl.classType)?.name || cl.classType} (Lvl {cl.level})
                </option>
              ))}
          </select>
        </div>
      </div>
    );
  }

  if (currentConfig.classType === 'arcane_trickster') {
    return (
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: '8px',
          marginTop: '10px',
          padding: '10px',
          border: '1px solid var(--pb)',
          borderRadius: '4px',
          background: 'rgba(200, 169, 110, 0.05)',
        }}
      >
        <strong style={{ fontSize: '11px', color: 'var(--red)', fontFamily: 'var(--font-title)' }}>
          ✦ Arcane Trickster Spell Linking
        </strong>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
          <label style={{ fontSize: '10px', fontWeight: 'bold' }}>Arcane Class (+1 Caster Level)</label>
          <select
            value={typeof currentConfig.prestigeSpellLinks?.arcane_trickster === 'string' ? currentConfig.prestigeSpellLinks.arcane_trickster : ''}
            onChange={(e) => {
              updateLevelConfig(currentLevelIndex, 'prestigeSpellLinks', {
                ...currentConfig.prestigeSpellLinks,
                arcane_trickster: e.target.value,
              });
            }}
            className="cinput"
            style={{ width: '100%', fontSize: '11.5px', height: '28px', padding: '0 4px' }}
          >
            <option value="" disabled>
              -- Select Arcane Class --
            </option>
            {classes
              .filter((cl) => ['wizard', 'sorcerer', 'bard'].includes(cl.classType))
              .map((cl) => (
                <option key={cl.classType} value={cl.classType}>
                  {CLASSES_LIST.find((x) => x.key === cl.classType)?.name || cl.classType} (Lvl {cl.level})
                </option>
              ))}
          </select>
        </div>
      </div>
    );
  }

  if (currentConfig.classType === 'spellwarp_sniper') {
    const casterClasses = classes.filter((cl: CharClass) =>
      ['wizard', 'sorcerer', 'bard', 'cleric', 'druid', 'duskblade', 'beguiler'].includes(cl.classType)
    );
    return (
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: '8px',
          marginTop: '10px',
          padding: '10px',
          border: '1px solid var(--pb)',
          borderRadius: '4px',
          background: 'rgba(200, 169, 110, 0.05)',
        }}
      >
        <strong style={{ fontSize: '11px', color: 'var(--red)', fontFamily: 'var(--font-title)' }}>
          ✦ Spellwarp Sniper Spell Linking
        </strong>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
          <label style={{ fontSize: '10px', fontWeight: 'bold' }}>Spellcasting Class (+1 Caster Level & Slots)</label>
          <select
            value={typeof currentConfig.prestigeSpellLinks?.spellwarp_sniper === 'string' ? currentConfig.prestigeSpellLinks.spellwarp_sniper : ''}
            onChange={(e) => {
              updateLevelConfig(currentLevelIndex, 'prestigeSpellLinks', {
                ...currentConfig.prestigeSpellLinks,
                spellwarp_sniper: e.target.value,
              });
            }}
            className="cinput"
            style={{ width: '100%', fontSize: '11.5px', height: '28px', padding: '0 4px' }}
          >
            <option value="" disabled>
              -- Select Spellcasting Class --
            </option>
            {casterClasses.map((cl: CharClass) => (
              <option key={cl.classType} value={cl.classType}>
                {CLASSES_LIST.find((x) => x.key === cl.classType)?.name || cl.classType} (Lvl {cl.level})
              </option>
            ))}
          </select>
        </div>
      </div>
    );
  }

  return null;
};
