/**
 * @module    PCCompanionWrapper
 * @summary   Wrapper component for the animal companion and familiar sheet.
 * @exports   PCCompanionWrapper
 * @reads     pc
 * @depends   React, CompanionSheet, FamiliarSheet
 */

import React from 'react';
import { CompanionSheet } from '../companion/CompanionSheet';
import { FamiliarSheet } from '../companion/FamiliarSheet';
import type { Combatant } from '../../../types/combat';

interface PCCompanionWrapperProps {
  pc: Combatant;
  type: 'companion' | 'familiar';
  onUpdate: () => void;
}

export const PCCompanionWrapper: React.FC<PCCompanionWrapperProps> = ({ pc, type, onUpdate }) => {
  return type === 'companion' ? (
    <CompanionSheet pc={pc} onUpdate={onUpdate} />
  ) : (
    <FamiliarSheet pc={pc} onUpdate={onUpdate} />
  );
};

