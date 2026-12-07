# Implementierungsplan: Rest-Härtung, D&D-Regelbugs & DDD-Refactoring

> **Branch:** `refactoring` (Basis: `main` @ `d524774`)  
> **Bezug:** [AUDIT_REPORT.md](file:///c:/Users/styles/PRIVATE/TheCombatant/TheCombatant/docs/AUDIT_REPORT.md) & [Planned_Features.md](file:///c:/Users/styles/PRIVATE/TheCombatant/TheCombatant/Planned_Features.md)  
> **Ziel:** Inkrementelle, abwärtskompatible Umsetzung aller verbleibenden Härtungs-, Regel- und Architektur-Punkte in klar getrennten, einzeln test- und deploybaren Arbeitspaketen.

---

## Gesamt-Roadmap

| Phase | Fokus | Umfang | Status |
| :--- | :--- | :--- | :--- |
| **Phase A** | **CI, Crash-Reset & Import-Härtung** | Vitest in CI/Deploy, `ErrorBoundary`-Keys, `PCInventoryPackage`-Guards, `pdf-parse`-Cleanup | ✅ Erledigt |
| **Phase B** | **Offene D&D 3.5e Regelbugs (45/45)** | Multiclass Spell-DC & *Spell Focus* (#1.1), Inquisitor *Turn Undead* (#1.2), Battle Trickster (#1.3) | ✅ Erledigt |
| **Phase C** | **Schema-Migration & Context-Entkopplung** | `schemaVersion`-Pipeline in `StorageManager.js`, `PCContext` bereinigen, schlanke Roster-Queries | ✅ Erledigt |
| **Phase D** | **Performance & Schichten-Architektur (DDD)** | `useSyncExternalStore`-Slices, `Rules → State` & `state-core`-Direct-Imports auflösen | ✅ Erledigt |
| **Phase E** | **Modularisierung, Typing & Legacy-Cleanup** | Top-UI-Komponenten modularisiert, Legacy-Normalisierung im Migrator | ✅ Teilweise umgesetzt (Top 3 gesplittet + Migrator) |

---

## Phase A: CI, Crash-Reset & Import-Härtung (`P1-04`, `P1-06`, `P2-04`)

### A.1 — Vitest-UI-Tests in CI & GitHub-Pages-Deploy aktivieren
- **Dateien:**
  - [.github/workflows/ci.yml](file:///c:/Users/styles/PRIVATE/TheCombatant/TheCombatant/.github/workflows/ci.yml)
  - [.github/workflows/deploy.yml](file:///c:/Users/styles/PRIVATE/TheCombatant/TheCombatant/.github/workflows/deploy.yml)
- **Änderungen:**
  - Nach den Node-Tests jeweils `- name: Run UI Component Tests (Vitest)` mit `run: npm run test:ui` einfügen.
- **Nutzen:** Jede Regression in React-Komponenten, Wizard oder Storage-Adapter stoppt fehlerhafte Builds automatisch vor dem Deployment.

### A.2 — `ErrorBoundary` Storage-Reset vervollständigen
- **Datei:** [ErrorBoundary.tsx](file:///c:/Users/styles/PRIVATE/TheCombatant/TheCombatant/src/components/ErrorBoundary.tsx#L4-L43)
- **Änderungen:**
  - `APP_STORAGE_KEYS` um `'dd_local_pc_id'` ergänzen.
  - In `handleReset()` zusätzlich alle App-eigenen Prefix-Keys (`dd_cloud_cache_`, `dnd_active_char_`, `dnd_active_camp_`) über eine Schleife über `Object.keys(localStorage)` entfernen — ohne `localStorage.clear()` aufzurufen (Supabase-Auth-Session bleibt erhalten!).

### A.3 — `PCInventoryPackage` Größen-, Prototype- & Werte-Guards
- **Datei:** [PCInventoryPackage.js](file:///c:/Users/styles/PRIVATE/TheCombatant/TheCombatant/js/state/pc/equipment/PCInventoryPackage.js#L140-L160)
- **Änderungen:**
  - Maximale JSON-Input-Größe prüfen (z. B. `512 * 1024` Bytes / Zeichen bei String-Input) und max. Item-Anzahl pro Array (z. B. `200`).
  - Rekursive Bereinigung gefährlicher Keys (`__proto__`, `constructor`, `prototype`) beim Parsen.
  - Numerische Felder (`enhancement`, `magicBonus`, `charges`) gegen `NaN`/`Infinity` absichern und vernünftig clampen (z. B. `-5` bis `+20` für Enhancement).
- **Verifikation:** Neue Grenzwert-Tests in [inventory_package_import.test.js](file:///c:/Users/styles/PRIVATE/TheCombatant/TheCombatant/Tests/inventory_package_import.test.js).

### A.4 — `pdf-parse` aus Runtime-Dependencies entfernen
- **Datei:** [package.json](file:///c:/Users/styles/PRIVATE/TheCombatant/TheCombatant/package.json#L15)
- **Änderungen:**
  - `"pdf-parse": "^1.1.1"` aus `"dependencies"` entfernen (historische Extraktionsskripte in `scratch/archive/` benötigen es nicht im App-Install). `npm install` aktualisiert `package-lock.json`.

---

## Phase B: Die 3 offenen D&D 3.5e Regelbugs (`Planned_Features.md` §1)

### B.1 — Multiclass Spell-DC Attribut-Hijack & *Spell Focus* (#1.1)
- **Dateien:**
  - [PCCompactGrimoireView.tsx](file:///c:/Users/styles/PRIVATE/TheCombatant/TheCombatant/src/components/player/spells/PCCompactGrimoireView.tsx#L98-L117)
  - [GrimoireLevelGroup.tsx](file:///c:/Users/styles/PRIVATE/TheCombatant/TheCombatant/src/components/player/spells/grimoire/GrimoireLevelGroup.tsx#L142)
  - [GrimoireSpellRow.tsx](file:///c:/Users/styles/PRIVATE/TheCombatant/TheCombatant/src/components/player/spells/grimoire/GrimoireSpellRow.tsx#L38)
  - Neu / Erweiterung in `js/rules/RulesSpells.js`: Zentrale reine Funktion `getSpellSaveDC(pc, spell, level, sourceClass?)`
- **Änderungen:**
  1. Caster-Modifikator nicht mehr global über die erste Caster-Klasse bestimmen, sondern pro Zauber anhand der verknüpften Klasse / `spell.classLevels` auflösen (`wizard`/`duskblade`/`beguiler`/`assassin` → INT, `cleric`/`druid`/`paladin`/`ranger` → WIS, `sorcerer`/`bard` → CHA).
  2. `pc.feats` auf `spell_focus` (+1) und `greater_spell_focus` (+2) für die passende `spell.school` prüfen und in `getSpellSaveDC()` einrechnen.
  3. UI-Komponenten rufen nur noch `getSpellSaveDC(...)` auf (bereinigt gleichzeitig den DDD-Regel-Leak in der UI!).

### B.2 — Shadowbane Inquisitor *Turn Undead* Stacking (#1.2)
- **Dateien:**
  - [PaladinRules.js](file:///c:/Users/styles/PRIVATE/TheCombatant/TheCombatant/js/rules/classes/PaladinRules.js#L50-L66)
  - `js/rules/classes/ShadowbaneInquisitorRules.js`
  - [PCGeneral.js](file:///c:/Users/styles/PRIVATE/TheCombatant/TheCombatant/js/state/pc/PCGeneral.js)
  - [cumulativeFeatures.ts](file:///c:/Users/styles/PRIVATE/TheCombatant/TheCombatant/src/components/player/features/registry/cumulativeFeatures.ts#L139-L165)
- **Änderungen:**
  1. Effektive Paladin-Stufe für *Turn Undead* als `paladinLevel + shadowbaneInquisitorLevel` berechnen (Complete Adventurer S. 69 RAW).
  2. `PaladinRules.recalculateDailyAbilities` und `cleanup`: `Turn Undead` nur entfernen, wenn weder `cleric` noch `effectiveTurnLevel >= 4` vorliegt.
  3. In `cumulativeFeatures.ts`: `shadowbane_inquisitor` in die `Turn Undead`-Quellen und effektive Stufe (`effLvl`) aufnehmen.

### B.3 — Battle Trickster Stufe-2 Bonus-Feat, Bonus-Tricks & *Tricky Fighting* (#1.3)
- **Dateien:**
  - [helpers.feats.ts](file:///c:/Users/styles/PRIVATE/TheCombatant/TheCombatant/src/components/player/wizard/helpers.feats.ts#L21-L185)
  - `src/components/player/CharacterWizardDialog.tsx`
  - `src/components/player/levelup/levelUpSaveHelper.ts`
  - [BattleTricksterRules.js](file:///c:/Users/styles/PRIVATE/TheCombatant/TheCombatant/js/rules/classes/BattleTricksterRules.js#L18-L20)
- **Änderungen:**
  1. `CLASS_FEAT_SLOT_REGISTRY.battle_trickster` in `helpers.feats.ts` für Klassenstufe 2 registrieren (*Fighter Bonus Feat* oder *Skill Trick Feat*, `allowedCategories: ['combat', 'skill_trick']` bzw. `allowedFeats`).
  2. Kostenlose Bonus-Tricks auf Battle-Trickster-Stufe 1 und 3 im Wizard von der 2-Skillpunkt-Abzugsrechnung ausnehmen und beim Speichern mit `{ isBonus: true }` markieren.
  3. `BattleTricksterRules.getTrickyFightingBonus(level)` von `level >= 2` auf `level >= 3` korrigieren (RAW Complete Scoundrel Tabelle 2-3).
- **Verifikation Phase B:** Gezielte Node- & Vitest-Tests für alle 3 Regel-Fixes + `npm run test:all`.

---

## Phase C: Schema-Migration, Context-Entkopplung & schlanke Queries (`P1-04`, `P2-02`, `P2-03`)

### C.1 — `schemaVersion` & zentrale Migrations-Pipeline (`StorageManager.js` + `PCContext.tsx`)
- **Dateien:**
  - [StorageManager.js](file:///c:/Users/styles/PRIVATE/TheCombatant/TheCombatant/js/state/StorageManager.js#L89-L145)
  - [PCContext.tsx](file:///c:/Users/styles/PRIVATE/TheCombatant/TheCombatant/src/context/PCContext.tsx#L17-L100)
- **Änderungen:**
  1. `CURRENT_SCHEMA_VERSION = 1` in `StorageManager.js` / `model-core.js` einführen und beim Speichern setzen.
  2. Zentrale Funktion `migrateLoadedState(rawState)` in `StorageManager.js` schaffen (läuft automatisch in `applyLoadedState`).
  3. Die automatische Cantrip- und `prestigeSpellLinks`-Migration aus `PCContext.tsx` (`useEffect`) in diese Hydration-/Migrations-Pipeline verschieben → `PCContext.tsx` wird zu einem reinen Read-Only-Provider ohne versteckte State-Mutationen.

### C.2 — `CombatEngineContext` Lifecycle & schlanke Roster-Queries
- **Dateien:**
  - [CombatEngineContext.tsx](file:///c:/Users/styles/PRIVATE/TheCombatant/TheCombatant/src/context/CombatEngineContext.tsx#L118-L137)
  - [SupabaseStorageAdapter.ts](file:///c:/Users/styles/PRIVATE/TheCombatant/TheCombatant/src/services/storage/SupabaseStorageAdapter.ts#L539-L703)
- **Änderungen:**
  1. `CombatEngineContext`: Context-Value via `useMemo` stabilisieren; bei Unmount optionalen Cleanup sauber absichern.
  2. `SupabaseStorageAdapter.listCharacters()` & `listCampaigns()`: Perspektivisch auf gezielte Spalten- bzw. JSONB-Projektionen umstellen (oder Metadata-Cache nutzen), um volle JSON-Blobs bei Roster-Listings einzusparen.

---

## Phase D: Performance & Schichten-Architektur / DDD (`P2-01`, `P3-01`, `P3-02`)

### D.1 — Selektive `useSyncExternalStore`-Hooks statt Voll-Rehydrierung
- **Datei:** [useCombatState.ts](file:///c:/Users/styles/PRIVATE/TheCombatant/TheCombatant/src/hooks/useCombatState.ts)
- **Strategie (Strangler Fig):**
  - Bestehendes `useCombatState()` zunächst für Abwärtskompatibilität belassen, aber intern memoized halten (`version`-Counter auf `CombatState`).
  - Neue granulare Hooks `useActivePC()`, `useEncounterMeta()` auf Basis von `useSyncExternalStore` einführen und schrittweise in Subkomponenten umstellen, damit ein 1-HP-Schaden nicht alle Combatants neu instanziiert.

### D.2 — Schichtenverletzungen auflösen (`Rules → State`, `Models → State`, `state-core.js`-Imports)
- **Betroffene Dateien:**
  - [AttackEngine.js](file:///c:/Users/styles/PRIVATE/TheCombatant/TheCombatant/js/rules/AttackEngine.js#L12)
  - [CombatantModifiers.js](file:///c:/Users/styles/PRIVATE/TheCombatant/TheCombatant/js/models/helpers/modifiers/CombatantModifiers.js#L17)
  - 8 Dateien mit direktem `state-core.js`-Import (`CampaignService.ts`, `CharacterService.ts`, `RealtimeSyncBridge.ts`, `UnlinkedCharacterBanner.tsx`, `wizardSaveHelper.ts`, `CombatEngineContext.tsx`, `SyncProtocol.js`, `DeltaRenderer.js`)
- **Änderungen:**
  1. `AttackEngine` & `CombatantModifiers`: `allCombatants` als expliziten Parameter vom State-Aufrufer (`PCGeneral.js` / UI) entgegennehmen und den `CombatState`-Import aus `js/rules/` und `js/models/` entfernen.
  2. Fehlende Hilfsfunktionen (`getState`, `StateEvents`, `getActivePC`, `setLocalPCId`) sauber über die Fassade `js/state.js` re-exportieren und die 8 Direktimporte von `state-core.js` darauf umstellen.

---

## Phase E: Modularisierung, Typensicherheit & Legacy-Cleanup (`P3-03`, `P3-04`, `Planned_Features.md` §2)

### E.1 — Die 14 UI-Komponenten ≤ 450 Zeilen zerlegen
- Schrittweises Splitting beginnend bei den größten Dateien:
  1. `FeatsTabContent.tsx` (617 Z.)
  2. `StrikeCardViews.tsx` (542 Z.)
  3. `OffHandSlot.tsx` (523 Z.)
  4. `PCOffenseTab.tsx` (514 Z.) & `phbCoreMartial.ts` (514 Z.)
  5. `SpellLibraryList.tsx` (506 Z.) & `PCFeaturesTab.tsx` (496 Z.)
  *(Restliche 7 Komponenten zwischen 454 und 491 Z. folgen im selben Muster).*

### E.2 — `any`-Abbau & Bilinguale Altlasten
- **Typing:** `src/services/` und `src/types/combat.ts` zuerst von `any` befreien; ESLint-/TS-Regel für neue Dateien schärfen.
- **Legacy-Cleanup:** Über den in Phase C eingeführten `schemaVersion`-Migrator alte Felder (`baseZa`, `baseWil`, `baseBw`, `zaMisc`, `wilMisc`) beim Laden einmalig auf kanonisches Englisch (`baseFort`, `baseWill`, `baseSpeed`, `fortMisc`, `willMisc`) normalisieren und danach die `99` Alias-Referenzen und `nameDe`-Fallbacks entfernen.

---

## Qualitäts-Gate pro Phase / Commit
Vor jedem Merge von `refactoring` → `main`:
1. `npm run typecheck` (`0` Fehler)
2. `node scripts/run_agent_tests.js` (`100 %` grün)
3. `npm run test:ui` (`100 %` grün)
4. `npm run build` (inkl. `scratch/update_sw.js` Cache-Bump)
