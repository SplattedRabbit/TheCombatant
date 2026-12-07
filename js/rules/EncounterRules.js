/**
 * @module    EncounterRules
 * @summary   Pure D&D 3.5e DMG Encounter Level (EL), Difficulty, and XP calculations.
 * @exports   parseCR, formatCR, calculatePartyMetrics, calculateEncounterLevel, getEncounterDifficulty, getMonsterXPForAPL, calculateEncounterSummary
 * @reads     combatants (passed explicitly as parameter)
 * @stateOps  keine
 * @depends   keine
 * @notHere   UI/DOM -> EncounterBuilderTab.tsx | State mutations -> EncounterManager.js
 */

/**
 * Parses a CR string or number (e.g. '1/2', '1/3', '1/4', '1/8', 3) into a numeric value.
 * @param {string|number} cr
 * @returns {number}
 */
export function parseCR(cr) {
  if (typeof cr === 'number') return Number.isFinite(cr) ? cr : 1;
  if (typeof cr !== 'string') return 1;
  const trimmed = cr.trim();
  if (trimmed.includes('/')) {
    const [num, den] = trimmed.split('/').map(Number);
    if (den > 0 && Number.isFinite(num)) return num / den;
  }
  const parsed = parseFloat(trimmed);
  return Number.isFinite(parsed) ? parsed : 1;
}

/**
 * Formats a numeric CR or EL back to D&D 3.5e notation (fractions below 1).
 * @param {number} val
 * @returns {string}
 */
export function formatCR(val) {
  if (val >= 1) return String(Math.round(val));
  if (val >= 0.45) return '1/2';
  if (val >= 0.3) return '1/3';
  if (val >= 0.2) return '1/4';
  return '1/8';
}

function crToPowerStep(crNum) {
  if (crNum >= 1) return crNum;
  if (crNum >= 0.45) return -1; // 2x CR 1/2 = EL 1, 4x = EL 3
  if (crNum >= 0.3) return -2;  // 3x CR 1/3 = EL 1
  if (crNum >= 0.2) return -3;  // 4x CR 1/4 = EL 1
  return -5;                    // 8x CR 1/8 = EL 1
}

function powerStepToEL(step) {
  if (step >= 1) return Math.round(step);
  if (step >= -0.2) return 1;
  if (step >= -1.8) return 0.5;
  if (step >= -2.5) return 1 / 3;
  if (step >= -4) return 0.25;
  return 0.125;
}

/**
 * Derives party size and Average Party Level (APL) from active PC combatants.
 * @param {Array} combatants
 * @returns {{ partySize: number, apl: number }}
 */
export function calculatePartyMetrics(combatants = []) {
  const pcs = (Array.isArray(combatants) ? combatants : []).filter(
    c => c && c.type === 'p' && !String(c.id || '').endsWith('-companion') && !String(c.id || '').endsWith('-familiar')
  );
  if (pcs.length === 0) {
    return { partySize: 4, apl: 1 };
  }
  const totalLevels = pcs.reduce((sum, pc) => {
    if (Array.isArray(pc.classes) && pc.classes.length > 0) {
      const clsSum = pc.classes.reduce((s, cl) => s + (parseInt(cl.level, 10) || 0), 0);
      return sum + Math.max(1, clsSum);
    }
    return sum + Math.max(1, parseInt(pc.level, 10) || 1);
  }, 0);
  return {
    partySize: pcs.length,
    apl: Math.max(1, Math.round(totalLevels / pcs.length)),
  };
}

/**
 * Calculates D&D 3.5e Encounter Level (EL) for a list of { cr, count } entries (DMG Table 3-1).
 * @param {Array<{ cr: string|number, count: number }>} entries
 * @returns {number}
 */
export function calculateEncounterLevel(entries = []) {
  let totalPower = 0;
  for (const entry of entries) {
    const count = Math.max(0, parseInt(entry?.count, 10) || 0);
    if (count === 0) continue;
    const step = crToPowerStep(parseCR(entry.cr));
    totalPower += count * Math.pow(2, step / 2);
  }
  if (totalPower <= 0) return 0;
  const combinedStep = 2 * Math.log2(totalPower);
  return powerStepToEL(combinedStep);
}

/**
 * Classifies encounter difficulty relative to Average Party Level (DMG p. 49).
 * @param {number} el
 * @param {number} apl
 * @returns {{ label: string, color: string }}
 */
export function getEncounterDifficulty(el, apl) {
  if (el <= 0) return { label: 'None', color: 'var(--inkl)' };
  const diff = el - apl;
  if (diff <= -2) return { label: 'Easy', color: '#1e8449' };
  if (diff <= 0) return { label: 'Challenging', color: '#b7791f' };
  if (diff <= 2) return { label: 'Very Difficult', color: '#d97706' };
  return { label: 'Overpowering', color: '#a93226' };
}

/**
 * Returns total XP awarded by a single monster of given CR to a party of given APL (DMG Table 2-6).
 * Note: DMG treats APL 1-3 identically as the base 300 XP tier for CR 1.
 * @param {string|number} cr
 * @param {number} apl
 * @returns {number}
 */
export function getMonsterXPForAPL(cr, apl) {
  const crNum = parseCR(cr);
  const effectiveAPL = Math.max(3, Math.min(20, Math.round(apl || 1)));
  if (crNum >= 1 && effectiveAPL - crNum >= 8) {
    return 0; // DMG p. 38: CR 8+ below APL awards 0 XP
  }
  if (effectiveAPL <= 3 && crNum <= 3) {
    // DMG Table 2-6: APL 1-3 row awards 300 * CR for CR <= 3 (CR 1 = 300, CR 2 = 600, CR 3 = 900)
    return Math.round(300 * crNum);
  }
  const baseXP = effectiveAPL * 300;
  if (crNum < 1) {
    // Fractional CRs scale directly as fractions of CR 1 XP
    const cr1XP = effectiveAPL <= 3 ? 300 : Math.round(baseXP * Math.pow(2, (1 - effectiveAPL) / 2));
    return Math.round(cr1XP * crNum);
  }
  const raw = baseXP * Math.pow(2, (crNum - effectiveAPL) / 2);
  return Math.round(raw / 25) * 25;
}

/**
 * Computes full encounter metrics (EL, Difficulty, Total XP, XP per Player).
 * @param {Array<{ cr: string|number, count: number }>} entries
 * @param {number} partySize
 * @param {number} apl
 */
export function calculateEncounterSummary(entries = [], partySize = 4, apl = 1) {
  const safePartySize = Math.max(1, parseInt(partySize, 10) || 4);
  const safeAPL = Math.max(1, parseInt(apl, 10) || 1);
  const el = calculateEncounterLevel(entries);
  const difficulty = getEncounterDifficulty(el, safeAPL);

  let totalXP = 0;
  let totalMonsters = 0;
  for (const entry of entries) {
    const count = Math.max(0, parseInt(entry?.count, 10) || 0);
    if (count === 0) continue;
    totalMonsters += count;
    totalXP += count * getMonsterXPForAPL(entry.cr, safeAPL);
  }

  return {
    el,
    elLabel: el > 0 ? formatCR(el) : '—',
    difficulty,
    totalMonsters,
    totalXP,
    xpPerPlayer: Math.floor(totalXP / safePartySize),
  };
}
