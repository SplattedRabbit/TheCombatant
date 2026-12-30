/**
 * @module    search_moe
 * @summary   Fast indexed search tool for Magic of Eberron (data/moe/) using prebuilt inverted token index.
 * @exports   CLI script: node scratch/search_moe.js "<query>" | --page <N>
 * @reads     data/moe/moe_tokens.json, data/moe/moe_index.json, data/moe/page_*.txt
 * @stateOps  keine
 * @depends   fs, path
 */

import fs from 'fs';
import path from 'path';

const MOE_DIR = 'data/moe';
const TOKENS_PATH = path.join(MOE_DIR, 'moe_tokens.json');
const INDEX_PATH = path.join(MOE_DIR, 'moe_index.json');

const args = process.argv.slice(2);
if (args.length === 0) {
  console.log('Usage:');
  console.log('  node scratch/search_moe.js "<search query>"');
  console.log('  node scratch/search_moe.js --page <pageNumber>');
  process.exit(0);
}

if (!fs.existsSync(MOE_DIR)) {
  console.error(`Error: Directory ${MOE_DIR} does not exist.`);
  process.exit(1);
}

// Single-page reader mode
if (args[0] === '--page' && args[1]) {
  const pageNum = parseInt(args[1], 10);
  const pagePath = path.join(MOE_DIR, `page_${pageNum}.txt`);
  if (!fs.existsSync(pagePath)) {
    console.error(`Error: Page ${pageNum} not found (${pagePath}).`);
    process.exit(1);
  }
  console.log(`=== Magic of Eberron — Page ${pageNum} ===\n`);
  console.log(fs.readFileSync(pagePath, 'utf8'));
  process.exit(0);
}

const query = args.join(' ').trim();
const lowerQuery = query.toLowerCase();
const queryTokens = lowerQuery
  .replace(/[^a-z0-9]+/g, ' ')
  .split(' ')
  .filter((t) => t.length >= 3);

let candidatePages = null;
if (fs.existsSync(TOKENS_PATH) && queryTokens.length > 0) {
  const tokenMap = JSON.parse(fs.readFileSync(TOKENS_PATH, 'utf8'));
  for (const tok of queryTokens) {
    const pages = tokenMap[tok] || [];
    if (candidatePages === null) {
      candidatePages = new Set(pages);
    } else {
      const next = new Set(pages);
      candidatePages = new Set([...candidatePages].filter((p) => next.has(p)));
    }
    if (candidatePages.size === 0) break;
  }
}

let pageNumbers = [];
if (candidatePages !== null) {
  pageNumbers = [...candidatePages].sort((a, b) => a - b);
} else if (fs.existsSync(INDEX_PATH)) {
  const idx = JSON.parse(fs.readFileSync(INDEX_PATH, 'utf8'));
  pageNumbers = idx.pages.map((p) => p.page);
} else {
  pageNumbers = fs
    .readdirSync(MOE_DIR)
    .filter((f) => /^page_\d+\.txt$/.test(f))
    .map((f) => parseInt(f.match(/\d+/)[0], 10))
    .sort((a, b) => a - b);
}

const results = [];
for (const pageNum of pageNumbers) {
  const fileName = `page_${pageNum}.txt`;
  const filePath = path.join(MOE_DIR, fileName);
  if (!fs.existsSync(filePath)) continue;
  const text = fs.readFileSync(filePath, 'utf8');
  const lowerText = text.toLowerCase();
  const matchIdx = lowerText.indexOf(lowerQuery);
  if (matchIdx === -1) continue;

  const start = Math.max(0, matchIdx - 220);
  const end = Math.min(text.length, matchIdx + lowerQuery.length + 260);
  const snippet = text.slice(start, end).replace(/\s+/g, ' ').trim();
  results.push({ pageNum, fileName, snippet });
}

console.log(`Searching Magic of Eberron for: "${query}" (checked ${pageNumbers.length} indexed page(s))...`);
console.log(`Found ${results.length} matching page(s).\n`);

for (const res of results.slice(0, 8)) {
  console.log(`[Page ${res.pageNum}] (${res.fileName}):`);
  console.log(`... ${res.snippet} ...`);
  console.log('-'.repeat(50));
}

if (results.length > 8) {
  console.log(`(Showing first 8 of ${results.length} matching pages. Refine query or use --page <N>.)`);
}
