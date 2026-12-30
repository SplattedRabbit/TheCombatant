/**
 * @module    sourceRegistry
 * @summary   Canonical D&D 3.5e rulebook source registry, normalizer, and per-character filter helpers.
 * @exports   RULEBOOK_SOURCES, ALL_CHARACTER_SOURCES, normalizeSourceCode, ensureValidAllowedSources, hasConfiguredAllowedSources, resolveAllowedSources, isSourceAllowed
 * @reads     keine
 * @stateOps  keine
 * @depends   keine
 * @notHere   React context / UI -> src/context/RulebookContext.tsx, src/components/dialogs/RulebookSelectionModal.tsx
 */

export const RULEBOOK_SOURCES = [
  { id: 'phb',  label: "Player's Handbook",      shortLabel: 'PHB',  required: true },
  { id: 'dmg',  label: "Dungeon Master's Guide", shortLabel: 'DMG',  required: false },
  { id: 'phb2', label: "Player's Handbook II",   shortLabel: 'PHB2', required: false },
  { id: 'ca',   label: 'Complete Adventurer',    shortLabel: 'CA',   required: false },
  { id: 'cs',   label: 'Complete Scoundrel',     shortLabel: 'CS',   required: false },
  { id: 'moe',  label: 'Magic of Eberron',       shortLabel: 'MoE',  required: false },
];

export const ALL_CHARACTER_SOURCES = RULEBOOK_SOURCES.map((s) => s.id);
const VALID_SOURCE_SET = new Set(ALL_CHARACTER_SOURCES);

/**
 * Normalizes any rulebook string (e.g. 'PHB2 p.33', 'CS p.35', 'CAd', 'DMG', 'phb2')
 * into one of the canonical source IDs: 'phb' | 'dmg' | 'phb2' | 'ca' | 'cs'.
 * Unknown or empty values default to 'phb' so entries never silently vanish.
 */
export function normalizeSourceCode(rawSource) {
  if (!rawSource || typeof rawSource !== 'string') return 'phb';
  const s = rawSource.toLowerCase().trim();
  if (!s) return 'phb';
  if (s === 'phb2' || s.startsWith('phb2 ') || s.startsWith('phb ii') || s.includes("player's handbook ii")) {
    return 'phb2';
  }
  if (s === 'dmg' || s.startsWith('dmg ') || s.includes("dungeon master's guide")) {
    return 'dmg';
  }
  if (s === 'ca' || s === 'cad' || s.startsWith('ca ') || s.startsWith('cad ') || s.includes('complete adventurer')) {
    return 'ca';
  }
  if (s === 'cs' || s.startsWith('cs ') || s.includes('complete scoundrel')) {
    return 'cs';
  }
  if (s === 'moe' || s.startsWith('moe ') || s.includes('magic of eberron')) {
    return 'moe';
  }
  if (s === 'phb' || s.startsWith('phb ') || s.includes("player's handbook")) {
    return 'phb';
  }
  return 'phb';
}

/**
 * Deduplicates, filters to valid IDs, and guarantees 'phb' is always included.
 */
export function ensureValidAllowedSources(sources) {
  const result = new Set(['phb']);
  if (Array.isArray(sources)) {
    for (const raw of sources) {
      if (typeof raw !== 'string') continue;
      const norm = raw.toLowerCase().trim();
      if (VALID_SOURCE_SET.has(norm)) {
        result.add(norm);
      }
    }
  }
  return ALL_CHARACTER_SOURCES.filter((id) => result.has(id));
}

/**
 * Returns true if the character has explicitly chosen their allowed rulebooks.
 */
export function hasConfiguredAllowedSources(pc) {
  const list = pc?.settings?.allowedSources;
  return Array.isArray(list) && list.length > 0;
}

/**
 * Resolves effective allowed sources for filtering.
 * Falls back to ALL_CHARACTER_SOURCES when the character has not yet configured settings.
 */
export function resolveAllowedSources(pc) {
  if (hasConfiguredAllowedSources(pc)) {
    return ensureValidAllowedSources(pc.settings.allowedSources);
  }
  return [...ALL_CHARACTER_SOURCES];
}

/**
 * Checks whether an entry's raw source string is allowed under the given allowedSources list.
 * Homebrew / custom sources are always allowed.
 */
export function isSourceAllowed(rawSource, allowedSources) {
  if (typeof rawSource === 'string') {
    const lower = rawSource.toLowerCase().trim();
    if (lower === 'homebrew' || lower === 'custom') return true;
  }
  const activeList = Array.isArray(allowedSources) && allowedSources.length > 0
    ? allowedSources
    : ALL_CHARACTER_SOURCES;
  const code = normalizeSourceCode(rawSource);
  return activeList.includes(code);
}
