/**
 * @module    WizardSpecializationSection
 * @summary   Wizard school specialization & prohibited school selector synced across all Wizard levels in the Level Configurator.
 * @exports   WizardSpecializationSection
 * @reads     currentConfig.wizardSpecialization, wizardProhibited1, wizardProhibited2, allLevelConfigs
 * @stateOps  Calls updateLevelConfig for current and all Wizard level configs
 * @depends   React
 * @notHere   Class selection & HP/Attributes -> LevelHeaderAndStats.tsx
 */

import React from 'react';

const PROHIBITED_SCHOOLS = [
  { value: 'abj', label: 'Abjuration' },
  { value: 'con', label: 'Conjuration' },
  { value: 'enc', label: 'Enchantment' },
  { value: 'evo', label: 'Evocation' },
  { value: 'ill', label: 'Illusion' },
  { value: 'nec', label: 'Necromancy' },
  { value: 'tra', label: 'Transmutation' },
];

import type { LevelConfigDraft } from '../../../../services/levelup/levelUpAdapter';

interface WizardSpecializationSectionProps {
  currentLevelIndex: number;
  currentConfig: LevelConfigDraft;
  allLevelConfigs: LevelConfigDraft[];
  updateLevelConfig: <K extends keyof LevelConfigDraft>(idx: number, key: K, val: LevelConfigDraft[K]) => void;
}

export const WizardSpecializationSection: React.FC<WizardSpecializationSectionProps> = ({
  currentLevelIndex,
  currentConfig,
  allLevelConfigs,
  updateLevelConfig,
}) => {
  const syncWizardField = (field: 'wizardSpecialization' | 'wizardProhibited1' | 'wizardProhibited2', val: string) => {
    updateLevelConfig(currentLevelIndex, field, val);
    allLevelConfigs.forEach((cfg, idx) => {
      if (cfg.classType === 'wizard') {
        updateLevelConfig(idx, field, val);
      }
    });
  };

  return (
    <div
      style={{
        padding: '8px 10px',
        borderRadius: '3px',
        border: '1px solid var(--pb)',
        background: 'rgba(200, 169, 110, 0.08)',
        display: 'flex',
        flexDirection: 'column',
        gap: '6px',
        marginTop: '2px',
        boxSizing: 'border-box',
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span style={{ fontSize: '11px', fontWeight: 'bold', color: 'var(--red)', fontFamily: 'var(--font-title)' }}>
          🎭 Wizard School Specialization
        </span>
        <span style={{ fontSize: '8.5px', color: 'var(--inkm)' }}>
          {currentConfig.wizardSpecialization && currentConfig.wizardSpecialization !== 'none'
            ? '+1 Slot/Lvl (Specialist)'
            : 'Universalist'}
        </span>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '10px' }}>
        <span style={{ fontWeight: 'bold' }}>School:</span>
        <select
          value={currentConfig.wizardSpecialization || 'none'}
          onChange={(e) => syncWizardField('wizardSpecialization', e.target.value)}
          className="cinput"
          style={{ width: '140px', fontSize: '10px', height: '22px', padding: '0 4px', boxSizing: 'border-box' }}
        >
          <option value="none">Universalist (No School)</option>
          <option value="abj">Abjuration</option>
          <option value="con">Conjuration</option>
          <option value="div">Divination</option>
          <option value="enc">Enchantment</option>
          <option value="evo">Evocation</option>
          <option value="ill">Illusion</option>
          <option value="nec">Necromancy</option>
          <option value="tra">Transmutation</option>
        </select>
      </div>

      {currentConfig.wizardSpecialization && currentConfig.wizardSpecialization !== 'none' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', marginTop: '2px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '9.5px' }}>
            <span style={{ color: 'var(--red)', fontWeight: 'bold' }}>Prohibited 1:</span>
            <select
              value={currentConfig.wizardProhibited1 || ''}
              onChange={(e) => syncWizardField('wizardProhibited1', e.target.value)}
              className="cinput"
              style={{ width: '120px', fontSize: '9.5px', height: '20px', padding: '0 4px', boxSizing: 'border-box' }}
            >
              <option value="" disabled>-- Select School --</option>
              {PROHIBITED_SCHOOLS
                .filter((s) => s.value !== currentConfig.wizardSpecialization && s.value !== currentConfig.wizardProhibited2)
                .map((s) => (
                  <option key={s.value} value={s.value}>{s.label}</option>
                ))}
            </select>
          </div>

          {currentConfig.wizardSpecialization !== 'div' && (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '9.5px' }}>
              <span style={{ color: 'var(--red)', fontWeight: 'bold' }}>Prohibited 2:</span>
              <select
                value={currentConfig.wizardProhibited2 || ''}
                onChange={(e) => syncWizardField('wizardProhibited2', e.target.value)}
                className="cinput"
                style={{ width: '120px', fontSize: '9.5px', height: '20px', padding: '0 4px', boxSizing: 'border-box' }}
              >
                <option value="" disabled>-- Select School --</option>
                {PROHIBITED_SCHOOLS
                  .filter((s) => s.value !== currentConfig.wizardSpecialization && s.value !== currentConfig.wizardProhibited1)
                  .map((s) => (
                    <option key={s.value} value={s.value}>{s.label}</option>
                  ))}
              </select>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
