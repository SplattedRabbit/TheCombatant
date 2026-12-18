/**
 * @module    idUtils
 * @summary   Central unique ID generator for domain models and state entries.
 * @exports   generateEntityId
 * @reads     keine
 * @stateOps  keine
 * @depends   keine
 * @notHere   Domain-specific factories → js/models/model-core.js
 */

/**
 * Generates a compact, collision-resistant entity ID with an optional prefix.
 * @param {string} [prefix='']
 * @returns {string}
 */
export function generateEntityId(prefix = '') {
  const core = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  return prefix ? `${prefix}${core}` : core;
}
