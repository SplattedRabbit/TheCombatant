# AGENT.md — AI Agent Navigation & Selbstwartungsanleitung
# CombatApp (D&D 3.5e) | Lies diese Datei ZUERST, vor jeder anderen.
# WICHTIG: Die gesamte App-UI, D&D Begriffe und Code-Logik MÜSSEN zwingend auf Englisch (D&D 3.5e RAW) geschrieben werden!
# Deutsch wird AUSSCHLIESSLICH im direkten Chat mit dem Entwickler gesprochen.
---

## 1. Pflichtbefehle

> [!IMPORTANT]
> **Testumfang nach Änderungstyp** — `run_agent_tests.js` immer verwenden:
> - **UI-Fix / Datenpflege / Text:** Kein Testlauf erforderlich (Tier 1).
> - **Lokaler Bugfix / Modul-Änderung:** Gezielter Test des betroffenen Testfiles (Tier 2).
> - **Strukturelle Änderung / Rules / State:** Einmaliger globaler Testlauf vor Turn-Ende (Tier 3).

```powershell
# GEZIELTER TEST (Token-optimiert für Einzeldatei):
node scripts/run_agent_tests.js Tests/<file>.test.js

# GLOBALER TESTLAUF (Token-optimiert, einmalig vor Turn-Ende):
node scripts/run_agent_tests.js

# UI- & SYNC-TESTS (Vitest) + TYPECHECK:
npx tsc --noEmit
npx vitest run

# PLAYER'S HANDBOOK DURCHSUCHEN (NIE die TXT-Kapitel einzeln laden):
node scratch/search_phb.js "<Suchabfrage>"

# DUNGEON MASTER'S GUIDE DURCHSUCHEN (NIE die Seiten-TXT einzeln laden):
node scratch/search_dmg.js "<Suchabfrage>"

# MAGIC OF EBERRON DURCHSUCHEN (invertierter Index, NIE die Seiten-TXT einzeln laden):
node scratch/search_moe.js "<Suchabfrage>"
node scratch/search_moe.js --page <Seitenzahl>
```

**Weiteres aktiv nutzbares Werkzeug:**
- `scratch/zoom_diagnostics.js` — Browser-Console-Snippet (F12 → Console → Paste) zur Diagnose von Zoom-/Skalierungsproblemen der UI. Kein Node-Skript, wird direkt im Browser ausgeführt.

`scratch/` enthält daneben `scratch/archive/` mit historischen Datenerstellungs-/Extraktionsskripten (PDF-Parsing, Zauber-/Talent-Datenbank-Aufbau) ohne aktiven Bedarf, aber mit potenziellem Wiederverwendungswert.

---

## 2. Architektur in 5 Zeilen

```
Models  (js/models/)   → Daten & Domänenlogik, kein HTML, keine D&D-Regeln
Rules   (js/rules/)    → Pure D&D-3.5e-Funktionen, kein DOM, kein State
State   (js/state/)    → Mutiert Models, feuert Events — Zugang NUR via js/state.js
UI      (src/ & js/ui/)→ Rendert DOM/React, liest State, ruft Dialoge auf
Data    (js/data/)     → Statische Registries (Waffen, Rüstungen, Talente, Skills)

Richtung: UI → State → Models ← Rules
NIEMALS: Models → UI | Rules → State | HTML in Models
```

---

## 3. Feature → Datei-Index

| Feature               | Primärdatei(en)                                          | Sekundär / Aufrufer                          |
|-----------------------|----------------------------------------------------------|----------------------------------------------|
| Wild Shape            | `js/models/helpers/classes/DruidHelper.js`                | `Combatant.js`, `src/components/player/features/DruidFeaturesCard.tsx` |
| Natürliche Angriffe   | `src/components/player/offense/slots/NaturalAttacksSection.tsx` | `js/rules/attack/AttackContext.js`, `js/rules/attack/BaseAttackCalculator.js` |
| Magische Gegenstände  | `js/models/Item.js`, `js/data/magicItems-data.js` (Fassade), `js/data/magicItems/`, `src/components/player/armory/PCMagicItemsTab.tsx` | `js/state/PCManager.js` (`addPCItem*`)       |
| Waffen-UI             | `src/components/player/offense/WeaponStashCard.tsx`      | `AttackEngine.js`, `js/models/Weapon.js`, `js/state/pc/equipment/PCWeapons.js` |
| Rüstung               | `js/models/Armor.js`, `js/data/armor-data.js`, `src/components/player/offense/ArmorStashCard.tsx`, `js/state/pc/equipment/PCArmor.js` | `src/components/player/offense/PCOffenseTab.tsx` |
| Ausrüstung (State)    | `js/state/pc/PCEquipment.js` (Fassade), `js/state/pc/equipment/` (`PCWeapons.js`, `PCArmor.js`, `PCItems.js`, `PCInventoryPackage.js`) | `js/state/PCManager.js` |
| Inventar-Pakete (.json)| `js/state/pc/equipment/PCInventoryPackage.js`, `src/components/dialogs/modals/ImportInventoryPackageModal.tsx` | `ArmoryTab.tsx`, `DMStashTab.tsx`, `js/state/DMStash.js` |
| Ausrüstung (React)    | `src/components/player/offense/PCOffenseTab.tsx`, `src/components/player/offense/ActiveEquipmentSlots.tsx` | `src/components/player/PlayerSheet.tsx` |
| Kampf-Stances & Powers| `src/components/player/offense/ClassCombatAbilitiesCard.tsx`, `src/components/player/offense/stances/` | `src/components/player/offense/PCOffenseTab.tsx` |
| Angriffs-Engine       | `js/rules/AttackEngine.js`, `js/rules/attack/`           | `PCOffenseTab.tsx`, `src/components/dialogs/AttackChoiceDialog.tsx` |
| Rettungswürfe         | `js/rules/SaveCalculator.js`                             | `js/models/Combatant.js`, `helpers/modifiers/` |
| Zauber / Slots        | `src/components/player/spells/PCSpellbookTab.tsx`, `src/components/player/spells/PCSpellsTab.tsx`, `helpers/spells/CombatantSpells.js`, `js/rules/RulesData.js` (Fassade), `js/rules/data/` | `js/rules/SpellSlotCalculator.js`, `Combatant.js` |
| Mobile Spell View     | `src/components/mobile/MobileSpellView.tsx`, `MobileCastTab.tsx`, `MobilePrepareTab.tsx`, `MobileSpellCompendiumTab.tsx`, `MobileSpellDetailPage.tsx`, `css/mobile.css` | `src/App.tsx`, `PCSpellsHeaderBar.tsx`, `PlayerSheet.tsx`, `src/__tests__/MobileSpellView.test.tsx` |
| Klassen-Features      | `js/models/helpers/classes/CombatantClassFeatures.js`, `src/components/player/features/registry/` | `Combatant.js`, `src/components/player/features/` (`UnifiedFeatureCard.tsx`, `racialTraitsData.ts`) |
| Talente & Prereqs     | `js/data/feats-data.js` (Fassade), `js/data/feats/` (`combat/`, `general/`, `magic/`), `js/rules/RulesFeats.js`, `js/rules/featPrerequisites.js` | `PCManager.js` (`addPCFeat`), `src/components/player/feats/PCFeatsTab.tsx`, `src/components/player/wizard/helpers.feats.ts` |
| Auren & Buffs         | `js/models/helpers/modifiers/SpellModifierApplier.js` (`isBuffTargetingCombatant`), `js/rules/attack/AttackContext.js`, `js/rules/BuffRules.js` | `js/network/SyncProtocol.js` (Sync über Supabase Realtime) |
| Zwei-Waffen-Kampf     | `AttackEngine.js` (`buildContext`)                       | `offense/WeaponStashCard.tsx`, `offense/PCOffenseTab.tsx` |
| Doppelwaffen          | `Weapon.js` (`isDoubleWielded`)                          | `offense/WeaponStashCard.tsx`, `AttackEngine.js`, `offense/PCOffenseTab.tsx` |
| Initiative / RK       | `src/components/player/defenses/PCDefenses.tsx`, `src/components/player/defenses/PCDefensesTab.tsx` | `Combatant.js`, `helpers/modifiers/` |
| HP & Globe            | `src/components/player/attributes/PCHealthGlobe.tsx`     | `PCManager.js` (`applyDamage`/`applyHeal`)  |
| Netzwerk-Sync         | `js/network/SyncProtocol.js`, `src/services/network/RealtimeManager.ts`, `src/services/network/RealtimeSyncBridge.ts` | `js/network/MessageQueue.js`, `js/network/DeltaRenderer.js` |
| Table Audio (WebRTC)  | `src/services/audio/WebRTCAudioHostService.ts`, `WebRTCAudioClientService.ts`, `sdpUtils.ts`, `src/context/TableAudioContext.tsx` | `src/components/shared/` (`HeaderAudioButton.tsx`, `DMAudioControls.tsx`, `AudioVuMeter.tsx`, `PlayerAudioControls.tsx`), `docs/supabase/add_audio_host_flag.sql`, `src/__tests__/WebRTCAudio.test.ts` |
| CI / GitHub Pages     | `.github/workflows/deploy.yml` (2-Job `build` → `deploy`), `.github/workflows/ci.yml` | `package.json`, `scratch/update_sw.js` |
| Service Worker / Cache| `service-worker.js`, `scratch/update_sw.js`              | `index.html`                                 |
| DM-Screen & Stash     | `src/components/dm/DMScreen.tsx`, `DMCombatantsTable.tsx`, `InitBar.tsx`, `DMStashTab.tsx`, `js/state/DMStash.js` | `src/App.tsx`, `src/components/dialogs/modals/DistributeItemModal.tsx`, `LootRevealModal.tsx` |
| Combat Event Log      | `js/state/EncounterManager.js` (`logCombatEvent`), `src/components/dm/DMToolbox.tsx` | `js/state.js`, `js/network/SyncProtocol.js` |
| Encounter Builder     | `src/components/dm/EncounterBuilderTab.tsx`, `src/components/dm/CustomMonsterPanel.tsx`, `js/rules/EncounterRules.js`, `js/data/monsters-data.js` | `src/components/dm/DMScreen.tsx`, `js/state/EncounterManager.js` |
| Kampf-Verwaltung      | `js/state/EncounterManager.js`, `js/state/ConditionManager.js`, `js/state/ConcentrationManager.js`, `js/state/EncounterSamples.js` | `js/state.js`, `js/network/SyncProtocol.js`, `Tests/` |
| Dynamic Rulebooks     | `js/rules/sourceRegistry.js`, `src/context/RulebookContext.tsx`, `src/components/dialogs/RulebookSelectionModal.tsx` | `src/App.tsx`, `PlayerSheet.tsx`, `RulebookQuickPicker.tsx`, `Step1RaceName.tsx`, `Tests/sourceRegistry.test.js`, `src/__tests__/RulebookSelection.test.tsx` |
| Level-Up Wizard       | `src/components/player/levelup/LevelUpDialog.tsx`, `useLevelUpWizard.ts`, `levelUpSaveHelper.ts` (`normalizeFeatsList`), `src/services/levelup/levelUpAdapter.ts` | `src/components/player/wizard/helpers.ts`, `Combatant.js` |
| Mobile Level-Up Wizard| `src/components/mobile/levelup/MobileLevelUpView.tsx`, `MobileLevelUpClassStep.tsx`, `MobileLevelUpReviewStep.tsx`, `css/mobile.css` | `src/App.tsx`, `PlayerSheet.tsx`, `MobileSpellView.tsx`, `useLevelUpWizard.ts`, `src/__tests__/MobileLevelUpView.test.tsx` |
| Skills & Klassen-Skills| `js/rules/RulesSkills.js` (`isClassSkillForClass`, `isClassSkill`), `src/components/player/wizard/SkillsTabContent.tsx` | `src/components/player/levelup/steps/Step4Review.tsx`, `js/state/pc/PCGeneral.js` |
| Prestige Classes      | `js/rules/classValidation.js` (Voraussetzungen), `js/rules/prestigeClassEngine.js` (Stufen-Features), `js/data/prestigeClasses-data.js` (Fassade, mergt `-dmg.js`/`-cs.js`/`-ca.js`/`-moe.js`) | `src/components/player/features/PrestigeClassFeaturesCard.tsx`, `src/components/player/features/registry/prestige/moePrestige.ts`, `attributes/PCAttributes.tsx`, `wizard/Step3LevelConfig.tsx`, `Tests/prestige*.test.js` |
| Alchemist Savant & Reagents | `js/data/reagents-data.js`, `js/rules/alchemistComponentRules.js`, `js/rules/alchemistBrewRules.js` | `AlchemistComponentsPanel.tsx`, `BrewItemModal.tsx`, `grimoireActions.ts`, `PCSpellLibraryPanel.tsx`, `MobileSpellView.tsx`, `Tests/alchemist_*.test.js` |
| App-Skalierung & Zoom | `src/App.tsx`, `css/layout.css` (`zoom: var(--app-scale, 1)`) | `html, body` (kein `transform: scale` auf Root; native Pinch-Zoom-Unterstützung) |
| Modals & Overlays     | `src/context/DialogContext.tsx`, `src/components/dialogs/modals/DialogOverlay.tsx`, `css/popups.css` | Alle Dialoge montieren via `createPortal(..., document.body)`; Skalierung nur auf `.custom-alert-box` etc. |

---

## 4. State-API — häufige Aktionen

```js
// Felder & Batch
updatePCField(key, val)             // einzelnes Feld setzen
updatePCBatch(fn)                   // transaktionale Mutation (fn erhält activePC)
isHostSession(state?)               // zentrale Host/DM-Session-Prüfung (nie manuell role === 'host' duplizieren)
logCombatEvent(type, text, meta?)   // Eintrag im Combat Event Log erzeugen

// Waffen
addPCWeapon()                       // neue leere Waffe
updatePCWeapon(idx, field, val)     // Feld einer Waffe setzen (inkl. extraDamageDice, extraDamageType)
togglePCWeaponEquip(idx)            // an/ablegen

// Rüstung
addPCArmor(typeKey)                 // neue Rüstung (typeKey aus ARMOR_REGISTRY)
togglePCArmorEquip(idx)             // an/ablegen

// Magische Gegenstände & Inventar-Pakete
addPCItem()                         // neues leeres Item
updatePCItem(idx, field, val)
togglePCItemEquip(idx, slotKey)
addPCItemEffect(itemIdx)
updatePCItemEffect(itemIdx, effectIdx, key, val)
deletePCItemEffect(itemIdx, effectIdx)
importPCInventoryPackage(pkg, opts) // JSON-Ausrüstungspaket importieren (merge/replace + RAW autoEquip)
exportPCInventoryPackage(meta)      // Aktives PC-Inventar als dnd35e-inventory-package exportieren

// Talente & Klasse
addPCFeat(featId, option?)
updatePCClassType(classIdx, classType)

// Kampf-Toggles
togglePCDefensiveFighting(bool)
togglePCTotalDefense(bool)
```

---

## 5. Cache-Versionskonvention

Format: `dnd-combatsheet-vX.Y.Z-cache-vN`

- **N++** bei Bugfix / kleinerer Änderung innerhalb einer Version
- **N=1** wenn X, Y oder Z hochgehen
- `service-worker.js` Zeile 1 (`const CACHE_NAME = '...'`) ist die zentrale Versionsquelle und wird beim Build über `scratch/update_sw.js` automatisch aktualisiert.

---

## 6. Anti-Patterns (nie tun)

- HTML-Strings in `js/models/` erzeugen
- D&D-Rechenlogik direkt in UI-Dateien — immer Rule-Engine verwenden
- `js/state/state-core.js` direkt importieren — immer `js/state.js`
- PHB/DMG-Rohtexte in den Kontext laden — `scratch/search_phb.js` / `scratch/search_dmg.js` nutzen
- Zeilennummern in `AGENT.md` eintragen — veralten sofort, nur Funktionsnamen
- Halbe Ränge bei cross-class skills verbessern den Wurf nicht — beim Modifikator immer `Math.floor`
- `CombatState` direkt in Rules-Engines (`js/rules/`, `js/models/helpers/modifiers/`) importieren — Rules-Funktionen erhalten benötigte State-Daten (z. B. `allCombatants` für geteilte Buffs) als expliziten Parameter vom Aufrufer, Schreibzugriffe (z. B. `updatePCBatch`) als injizierten Callback (`AttackContext.js`, `BuffRules.js`, `SpellModifierApplier.js`).
- `window.__REACT_DIALOG_BRIDGE__` direkt aus React-Komponenten aufrufen. React-Komponenten müssen immer den `useDialog()` Hook verwenden. Die Bridge existiert ausschließlich als Fallback-Fassade für Vanilla JS (`js/ui/components/dialogs.js`).
- `transform: scale()` auf Vollbild-Overlays (`position: fixed; inset: 0; background: rgba(...)`) anwenden — das schrumpft den Backdrop bei Skalierung < 1.0 zusammen, hinterlässt unbeschattete Ränder und blockiert den nativen Pinch-Zoom auf Touchgeräten (iPad/Safari/Windows/Android).
- Modals oder Dialoge direkt als unportaliertes Kind-Element tief innerhalb von `#appRoot` rendern. Modals müssen ausnahmslos via React `createPortal(content, document.body)` an `document.body` gehängt werden.
- Scroll-Events (`scroll`, `visualViewport scroll`) abfangen, um `scrollX = 0` zu erzwingen — das zerstört den nativen Pinch-to-Zoom auf Tablets und Mobilgeräten.

---

## 6.1 Explizite Regel-, Homebrew- & Tabletop-First-Entscheidungen (NIEMALS RÜCKGÄNGIG MACHEN)

- **Zusammenlegung von Sneak Attack & Sudden Strike (Expliziter Nutzer-Homebrew):**
  - **Kontext:** Gemäß D&D 3.5e RAW (Complete Adventurer S. 8) addieren sich die Schadenswürfel von *Sneak Attack* und *Sudden Strike*, wenn die Bedingungen beider Fähigkeiten erfüllt sind (z. B. Gegner verliert Dex-Bonus zur RK), während reines Flankieren nur für Sneak Attack gilt.
  - **Entscheidung:** Im Kampf-Interface (`StrikeAbilitySlot.tsx`, `StrikeCardViews.tsx`, `DamageChoiceDialog.tsx`, `DamageFormulaBuilder.js`) muss der Spieler **NICHT** zwischen Sneak Attack oder Sudden Strike als zwei getrennte Angriffe im Dropdown wählen. Stattdessen werden beide Fähigkeiten zu einer **einzigen Angriffsoption** zusammengelegt:
    - Titel bei beidem vorhanden: `Sneak & Sudden Strike` (`+Xd6 (Combined Precision)`).
    - Titel bei nur Ninja: `Sudden Strike`.
    - Titel bei nur Schurke / PrC: `Sneak Attack`.
  - **Regel-Annahme:** Für die Berechnung wird davon ausgegangen, dass die Konditionen bei Durchführung erfüllt sind. Alle Würfel (`pc.getSneakAttackDiceCount()`) werden voll aufeinandergerechnet und zusammen ausgewürfelt.
  - **WICHTIG FÜR AGENTS:** Diese Zusammenlegung ist eine feste Benutzer-Entscheidung und darf **niemals** auf zwei getrennte, sich gegenseitig ausschließende Strike-Karten im Tactical Slot zurückgebaut werden!
- **Getrennte Strike-Karten für Smite Evil (Paladin) & Smite Corrupt (Shadowbane Inquisitor):**
  - Im Gegensatz zu Sneak/Sudden Strike besitzen *Smite Evil* und *Smite Corrupt* getrennte tägliche Ressourcen-Pools und unterschiedliche Zielkriterien. Bei Multiclass-Charakteren müssen beide als **separate** Optionen in `StrikeAbilitySlot.tsx` wählbar sein (`preferredSource: 'paladin' | 'inquisitor'`).
- **Tabletop-First Prinzip (Kein digitaler Würfelbot / Physisches Würfeln am Tisch):**
  - In der App dürfen **keine digitalen Zufallswürfelbots (`Math.random()`)** für Angriffe, Schaden, Heilung, Atemwaffen, Wild Empathy oder Tränke eingebaut werden. Die App zeigt stets die exakten **Würfelformeln, Modifikatoren, Breakdowns und Ziel-DCs** an, damit die Spieler physisch am Tisch würfeln.
- **Tischanforderungen (Conditions & Reichweiten Out-of-Scope für Rechen-Engine):**
  - Temporäre Zustände (*Blinded, Prone, Shaken, Sickened, Feared, Staggered*) sowie Entfernungen/Sichtlinien (z. B. 30 ft. / 60 ft. für Precision Damage) werden bewusst am physischen Spieltisch/Battlemat abgehandelt und nicht automatisch in die Angriffs-/Skill-Engine eingerechnet.
- **Alchemist-Savant-Exklusivität & Cast-Time-Reagenzien (Explizite Nutzer-Entscheidung):**
  - Das **Reagents-Inventar** (`js/data/reagents-data.js`, `AlchemistComponentsPanel.tsx`, `BrewItemModal.tsx`) sowie die Cast-Time-Prüfung (`consumeSpellReagents`) gelten **ausschließlich** für Charaktere mit `alchemist_savant` (`level >= 1`). Für alle anderen Zauberklassen bleiben Reagenzien-UI und Prüfungen zu 100 % unsichtbar/inaktiv.
  - Nach D&D 3.5e RAW (PHB S. 174) werden teure Materialkomponenten (`material`) erst beim **Casten** (nie beim *Prepare*) verbraucht; Foki (`focus`) werden geprüft, aber nicht verbraucht; **Undo** (`restorePreparedSpell`) erstattet verbrauchte `consumedReagentIds`.
  - Eberron-spezifische Inhalte (*Infusions*, *Alchemist's Frost/Spark*, *House Cannith*, *Dragonmarks*, *Homunculi*) sind bewusst entfernt und **dürfen nicht** wieder eingeführt werden; Einstiegsvoraussetzung folgt der offiziellen Adaptation *MoE S. 57* (`Skill Focus [Craft]`).

---

## 6.2 Skalierungs- & Viewport-Standards (iPad / Mobile / Desktop)

- **App-Canvas Skalierung via CSS `zoom` (nicht `transform`):**
  - `#appRoot` nutzt `zoom: var(--app-scale, 1);` in `css/layout.css`.
  - **Warum `zoom` statt `transform: scale()`?**
    - `zoom` skaliert den physischen Layout-Fluss nativ. Dadurch wächst und schrumpft `#appWrapper` / `body` automatisch und es sind keine künstlichen JavaScript-Höhenberechnungen (`syncBodyHeight()`, `ResizeObserver`) nötig.
    - WebKit/Safari und moderne Browser unterstützen nativen 2-Finger-Pinch-to-Zoom nur dann zuverlässig, wenn der Haupt-Container nicht durch `transform` in einen isolierten Matrix-Koordinatenraum gezwungen wird.
- **Modal- und Dialog-Portal-Architektur:**
  - **Backdrop / Overlay:** Vollbild-Hintergründe (`position: fixed; inset: 0; background: rgba(...)`) liegen immer direkt auf `document.body` und bleiben flach bei 100vw × 100vh ohne jede CSS-Skalierung.
  - **Innere Dialogkarten:** Nur die inneren Pergament-Boxen (`.custom-alert-box`, `.custom-scroll-box`, `.parchment-border`, `.ref-modal`, `.role-container`) erhalten `zoom: var(--app-scale, 1);` in `css/popups.css`.
  - **Single Source of Truth:** Neue Dialoge müssen entweder auf `DialogOverlay.tsx` basieren oder `createPortal(content, document.body)` implementieren.

---

## 6.3 Rüstungs- & Schild-Unterscheidung (`isShieldItem` Standard) & `isFinessable`

- **Schilde vs. Rüstung (`isShieldItem`):** Schilde und Körperrüstungen werden im selben `pc.armor`-Array verwaltet, sind aber zwei grundverschiedene Ausrüstungs-Slots, die gemäß D&D 3.5e RAW **gleichzeitig** angelegt werden dürfen (AC-Boni stacken, MaxDex nimmt das Minimum, ACP ist kumulativ).
  - Zum Prüfen, ob ein Gegenstand ein Schild ist, **muss ausnahmslos `isShieldItem(item)`** (aus `js/models/Armor.js`, re-exportiert in `js/models/model-core.js`) verwendet werden. Niemals `item.isShield` direkt auf Plain Objects abfragen!
  - Zweihändige Waffen (`grip === '2h'`) legen beim Ausrüsten via `isShieldItem` automatisch nur den Schild ab; die Körperrüstung bleibt unberührt.
- **Weapon Finesse vs. Leichte Waffen (`isFinessable`):** Waffen wie *Rapier*, *Whip* und *Spiked Chain* sind **nicht** leicht (`isLight: false`), sondern tragen das Flag `isFinessable: true` (`isFinessableWeapon(w)`). Dadurch profitieren sie von *Weapon Finesse*, behalten aber ihre korrekten Power-Attack-Multiplikatoren (1x für Rapier, 2x für Spiked Chain) und TWF-Abzüge.

---

## 6.4 ARPG Tactical Loadout Grid (5-Zonen-Standard)

Die 3 aktiven taktischen Slots im Combat-Tab (`MainHandSlot.tsx`, `OffHandSlot.tsx`, `StrikeAbilitySlot.tsx`) unterliegen einem strikten 5-Zonen-Raster zur Vermeidung von Deadspace und vertikalem Springen *(passive Körperrüstung wird in `ArmoryTab.tsx` / `PaperdollPanel.tsx` verwaltet)*:
1. **Zone 1 (Header):** Einheitliches Slot-Label in Versalien (`var(--font-title)`, 6.5–7px) mit Schnell-Ablage (`✕`).
2. **Zone 2 (Titel):** Durchgehend `var(--font-title)` (Cinzel serif, 9.5px, bold, `var(--red)`). Niemals gemischte Fonts zwischen Waffen und Schild/Strikes.
3. **Zone 3 (Badges):** Kompakte Eigenschafts-Pills (Schaden/Crit, Shield AC, Strike-Typ).
4. **Zone 4 (Mitte):** Einzeilige taktische Kurzübersicht (Iterativ-Angriffe, ACP/Fail). Keine schweren Mehrspalten-Tabellen, die benachbarte Kacheln vertikal verzerren.
5. **Zone 5 (Aktionsleiste):** Alle Buttons und Statusanzeigen schließen auf einer exakt ausgerichteten **18px-Basislinie** ab.
- **Leere Slot-Navigation:**
  - Main Hand (leer): Klick aktiviert sofort das Waffen-Arsenal.
  - Off-Hand (leer): Zwei getrennte Schnell-Buttons: `[🛡️ Shield]` (Armor & Shields) und `[⚔️ Weapon]` (Weapons).
  - Class Ability (leer): Hat eine Klasse keine Strike-Features (z. B. reiner Kleriker), rendert die Kachel eine ruhige Leerdarstellung (`🎯 Class Ability` • `No class attacks available`) **ohne** redundante Standard-Angriffsbuttons.

---

## 6.5 Zugelassene Regelbücher & Kampagnen-Umfang (Regelbasis)

Die autorisierte Regelbasis der CombatApp umfasst ausschließlich folgende offizielle D&D 3.5e Quellen:
- **Player's Handbook (PHB):** 11 Kernklassen, 22 Domänen, Talente, Zauber (`spells-phb.json`), Ausrüstung, Kernkampfregeln.
- **Dungeon Master's Guide (DMG):** Prestigeklassen (Assassin, Arcane Trickster, Mystic Theurge, Dragon Disciple, Eldritch Knight, Shadowdancer), Standard-Magiegegenstände.
- **Player's Handbook II (PHB II):** Erweiterte Klassen (*Duskblade, Beguiler, Knight, Dragon Shaman* inkl. Drachentotems & den 7 offiziellen Draconic Auras), Talente, Zauber (`spells-phb2.json`).
- **Complete Adventurer (CAd / CA):** Klassen (*Ninja, Scout, Spellthief*), Prestigeklasse *Shadowbane Inquisitor*, Talente, Zauber (`spells-ca.json`).
- **Complete Scoundrel (CS):** Prestigeklassen (*Battle Trickster, Spellwarp Sniper*), *Skill Tricks*, Talente, Zauber (`spells-cs.json`).
- **Magic of Eberron (MoE):** Ausschließlich Prestigeklasse *Alchemist Savant* (Buch S. 53–57, PDF S. 54–58; ohne Infusions, mit MoE-S.-57-Adaptation *Skill Focus [Craft (alchemy)]* und ohne weitere Inhalte aus dem Buch).
- **Magic Item Compendium (MIC):** 12-Slot Paperdoll System (*Head, Face, Neck, Shoulders, Torso, Body, Waist, Wrists, Hands, Rings, Feet, Slotless*), Gegenstände mit Ladungen/Daily Uses, Rüstungs-/Waffeneigenschaften (z. B. *Twilight*).

### Prinzip „Gruppen-Buffs & Empfangene Auren (Ally Buffs)“:
- **Rezeptive vs. Projizierende Berechtigung:** Die Klassen- und Stufenvoraussetzungen (`classRequirements`) eines Buffs bestimmen nur, wer die Fähigkeit *erzeugen / wirken* kann. **Auren (z. B. die Draconic Auras des Dragon Shamans, Paladin Aura of Courage) und Bardenlieder wirken jedoch auf Verbündete.**
- Im Buffmanagement (`BuffSearchSection.tsx`, `BuffRules.js`) dürfen Auren und Gruppen-Buffs **niemals** durch die Klassenstufe des suchenden Empfängers ausgeblendet werden. Jeder Charakter muss die Auren des Dragon Shamans im Buffmanagement finden und als empfangenen Gruppen-Buff aktivieren können.
- Beim Aktivieren einer empfangenen Draconic Aura kann die Dragon-Shaman-Stufe der Quelle (bzw. der Bonuswert +1 bis +5) vom Spieler eingegeben werden.
- **Stacking:** Nur identische Draconic Auren stacken nicht (höherer Bonus gilt). Verschiedene Draconic Auren (z. B. *Vigor* und *Power*) dürfen gleichzeitig aktiv sein.

---

## 6.6 Kritische Daten-, Sync- & Persistenz-Invarianten (Stand 2026-12)

- **Temp-HP (`ConditionManager.js`, `PCHealthGlobe.tsx`, `PCHeaderStatsWidget.tsx`):**
  - `applyTempHP` und `applyDamage` dürfen **`c.maxHP` und `c.hp` niemals durch Temp-HP erhöhen oder verringern**. Temp-HP leben ausschließlich in der Condition `{ n: 'Temp-HP', tmpVal }`; bei erneuter Anwendung gilt nach RAW `Math.max(oldVal, val)`.
  - Schaden zieht zuerst von `tmpVal` ab und überträgt nur den Überlauf (`val - absorbed`) auf `c.hp`. Heilung kappt sauber bei `c.maxHP`.
- **Attributs-Steigerungen (`Combatant.js`, `CombatantModifiers.js`, `levelUpSaveHelper.ts`):**
  - `levelIncreases` (Stufe 4, 8, 12, 16, 20) und `characterId` werden in `Combatant.toJSON()` mitserialisiert und über `applyLevelIncreases(pc)` (`isLevelIncrease`, Typ `'level'`) angewendet (physische Attribute `str/dex/con` werden in Wildshape unterdrückt).
  - `str.base` … `cha.base` bleiben reine Basiswerte, damit `createLevelUpDraft` sie bei Folge-Level-Ups sauber trennen kann.
- **Level-Up-Wizard (`LevelUpDialog.tsx`, `levelUpSaveHelper.ts`):**
  - `initialDraft` wird beim Öffnen einmalig eingefroren, damit eingehende Background-Syncs den offenen Wizard nicht verschieben. `currentConfig.feats` bleibt ein Array.
  - `handleCompleteLevelUp` wartet auf `storageService.flushPendingSaves()` und behandelt Optimistic-Locking-Konflikte explizit über `forceFlushPendingSaves()`.
  - `levelUpSaveHelper.ts` nutzt beim Legacy-Skillkosten-Fallback (`curSpent`) zwingend `prevClasses` (vor dem Multiclass-Update).
- **Table-Session-Sync & `localOnly` (`SyncProtocol.js`, `RealtimeSyncBridge.ts`, `EncounterManager.js`, `IStorageAdapter.ts`):**
  - Eingehende Host-Diffs und Snapshots (`state_diff`, `update_pc`, `importEncounterState(..., true)`) rufen `saveToStorage({ localOnly: true })` auf, damit auf dem Client keine unnötigen Supabase-Cloud-Writes entstehen.
  - `importEncounterState(..., true)` behandelt `'client'` und `'player'` identisch und ersetzt niemals die lokale Spielerfigur durch die Host-Kopie.
  - Pfadbasierte `state_diff`-Pakete auf dem Client filtern `playerOwnedSheetFields` heraus, bewahren aber die Objekt-Identität von `s.combatants[localIdx]` sowie alle Host-Kampffelder (`hp`, `conditions`, `activeBuffs`, `init`, `isBlinded` etc.).
  - Strukturelle `pc_diff`-Pakete auf dem Host sichern `hp`, `conditions`, `activeBuffs`, `init` und `rawInit` rund um `recalculatePCStats(c)`.
  - `RealtimeManager.ts` prüft beim `CLOSED`-Event zwingend `channel === this.activeChannel` (verhindert Reconnect-Race-Conditions nach Channel-Wechsel; abgesichert in `SyncProtocol.test.ts`).
  - **DM-Kampagnen-Laden & `getActivePC()` (`state-core.js`, `CampaignService.ts`, `SupabaseStorageAdapter.ts`, `DMScreen.tsx`):**
    - `getActivePC()` in `state-core.js` muss bei `isHostSession(s) === true` **sofort am Funktionsanfang** `null` zurückgeben (niemals vorher `localPCId = allPCs[0].id` setzen, sonst löscht `updateSession(true, 'host', ...)` beim Kampagnen-Laden Index 0 der Kampagne!).
    - `CampaignService.switchActiveCampaign()` ruft `CombatState.updateSession(true, 'host', roomCode)` **vor** `applyLoadedState()` auf und nutzt als `roomCode` zwingend den kanonischen `inviteCode` (niemals die `campaignId`-UUID).
    - `SupabaseStorageAdapter.loadState()` prüft bei gesetzter `activeCampaignId` + DM-Cache zuerst `campaigns` (`loadCampaign`), bevor `loadActiveCharacterState()` abgefragt wird; `AuthContext` überspringt `autoLoadRecentCharacter()` im aktiven DM-Kontext.
    - `RealtimeSyncBridge.ts` flusht eingehende `pc_sync`-Merges sofort (`flushPendingSaves()`).
    - **Optimistic-Locking & Sync-Konflikte (`CampaignCloudRepo.ts`, `CharacterCloudRepo.ts`, `SupabaseStorageAdapter.ts`, `DMScreen.tsx`, `CustomConfirmModal.tsx`):** Alle Cloud-Save-Pfade (inkl. `else`-Fallback und `saveCampaign`) lesen `updated_at` per `.select('updated_at').maybeSingle()` direkt aus Postgres zurück in `knownUpdatedAt`. Solange `lastStatus === 'conflict'` aktiv ist, pausiert `SupabaseStorageAdapter` automatische Cloud-Writes (lokaler Cache läuft weiter), sodass das Konflikt-Popup (`Load Cloud Version` vs. `Keep Local & Overwrite`) höchstens einmal pro Konflikt-Serie erscheint.
  - **Bekannte Alt-Themen (noch offen):** Bestandscharaktere mit historisch aufgeblähten `maxHP` oder früher verlorenen `levelIncreases` müssen manuell bereinigt werden.
- **WebRTC Table Audio Broadcast (`WebRTCAudioHostService.ts`, `WebRTCAudioClientService.ts`, `sdpUtils.ts`, `TableAudioContext.tsx`, Stand 2026-12):**
  - **Supabase Feature-Flag Gate (Pflicht):** Die DM-Audio-Controls und der Host-Service sind in Produktion zwingend über `public.profiles.can_stream_audio === true` (`canBroadcastTableAudio()` in `sdpUtils.ts`) gesperrt. Die SQL-Migration `docs/supabase/add_audio_host_flag.sql` (auch in `docs/supabase/schema.sql`) schützt das Flag zusätzlich per Trigger `prevent_self_audio_flag_elevation` gegen Selbst-Manipulation durch Clients. Andere DM-Accounts und Gäste sehen keinerlei Broadcast-UI.
  - **100 % Spoilerfrei & Opt-in:** Über Supabase Realtime (`rtc_audio_status`, `rtc_audio_probe`, `rtc_audio_join`, `rtc_audio_leave`, `rtc_audio_offer`, `rtc_audio_answer`, `rtc_audio_ice`) werden niemals Track-Titel, URLs oder Thumbnails übertragen. Spieler sehen nur `Live Table Audio Started` + `Join Audio`.
  - **Host-Pipeline (`WebRTCAudioHostService.ts`):** Tab-Capture via `getDisplayMedia({ video: true, audio: { ... }, suppressLocalAudioPlayback: false })`, sofortiges Stoppen des Video-Tracks, Web-Audio-Pipeline (`source → gain → analyser → dest`) mit stummem, verstecktem DOM-Keep-Alive-`<audio>`-Sink auf `dest.stream` (verhindert Chrome-Stummoptimierung), Opus 128 kbps CBR Stereo via `tuneOpusMusicSdp()`. Automatisches Re-Broadcasten von `rtc_audio_status`, falls sich der DM erst nach Stream-Start mit dem Live-Tisch verbindet.
  - **Client-Pipeline (`WebRTCAudioClientService.ts`):** DOM-eingehängtes `<audio>`-Element (`#combatant-table-audio-el`, niemals detached, niemals `display: none`), iOS `navigator.audioSession.type = 'playback'`, Entsperrung eines separaten Wegwerf-`<audio>` + `AudioContext`-Wakeup im `Join Audio`-Tap (`0c7a1c8`: Ausgabe über entsperrten `AudioContext` `createMediaStreamSource -> GainNode -> destination` mit stummem `<audio>` als Chromium-Pull-Sink gegen Mobile-Autoplay-Blockaden; `<audio>`-Fallback falls kein `AudioContext`), Re-Play bei ICE `connected`, expliziter Fallback `needsPlaybackUnlock` (`▶ Tap to Enable Sound` → `resumePlayback()`) sowie `getDiagnostics()` (`inbound-rtp` Bytes/Packets/AudioLevel). Event-Listener werden **zwingend vor** `onStatusChange()` registriert + 1,5s Probe-Retry + Presence-Probe.
  - **Same-Account Presence (`RealtimeManager.ts`):** `handlePresenceSync()` priorisiert `role === 'host'`, wenn mehrere Presences denselben `userId`-Key teilen (gleicher Account gleichzeitig als DM am PC und Player auf Zweitgerät).
  - **Verifizierter Stand & offener Mobile-Punkt (`edffd57`):**
    - **PC (DM) → Laptop (Player) über Production / GitHub Pages:** End-to-End verifiziert und voll funktionsfähig.
    - **In Verifikation (Handy/Mobile):** Nach den Fixes `b8d85d0`–`edffd57` (Empty-`MediaStream`-Unlock im Join-Tap, Tracks ohne `srcObject`-Swap, plain `<audio>` auf Android, Slider-Unmute, Watchdog & Event-Log) steht der erneute Live-Test auf Android / Samsung Internet an (`Planned_Features.md` §1.2).

---

## 6.7 Git-, Backup-, Deploy- & Übergabestand (Stand 2026-12-26)

- **Aktiver Branch:** `main` (synchron mit `origin/main` ab `99ddf28` — GitHub Pages deployt automatisch bei Push auf `main` über `.github/workflows/deploy.yml`, zweistufig `build` → `deploy`, Node-24-Actions `v5`/`v6`, inkl. manuellem `workflow_dispatch`).
- **Sauberer Backup-/Rollback-Branch:** `stable/7.0.0` (`origin/stable/7.0.0`). Alle übrigen Feature-/Refactor-Branches wurden abgeschlossen, gemergt und lokal wie remote bereinigt.
- **Supabase-Produktionsstand:** `docs/supabase/add_audio_host_flag.sql` ist aktiv ausgerollt; der Haupt-DM-Account hat `can_stream_audio = true` gesetzt. `.env.example` und die SQL-Setup-Reihenfolge (`docs/ARCHITECTURE.md`) sind im Repo vorhanden.
- **Umgesetzte Review-Hardening-Pakete (1–4), Clean Cut & Feature-Upgrades seit v7.0.0:**
  - **Clean Cut & Refactor-Abschluss (`9c5acac`–`99ddf28`):** ID-Generierung zentralisiert (`js/models/idUtils.js` + `generateUUID()`), `localPCId`-Auflösung vereinheitlicht, `console.*` in `src/` auf `utils/logger` umgestellt, `AbortSignal.timeout(8000)` in `js/spells.js`, alle 14 `react-hooks/exhaustive-deps` Warnings behoben und alle 6 UI-Komponenten über 450 Zeilen modularisiert.
  - **Mobile Spell Companion (`b6c883e`–`5d00c4b`):** Opt-in Mobile-Flow (`src/components/mobile/`, `css/mobile.css`) mit `Cast`/`Prepare`/`Spells` Tabs, Vollbild-Detailseite, `My Class`/`All Spells` Filter und Browser-Back.
  - **Armory Upgrade (`868f8e8`):** Custom Item-Sets (`pc.customSets`), 3 Relic-Slots, grüne Set-Hervorhebung, read-only `ItemInspectorModal`, Kampagnen-Sets & Relics im Compendium, sowie Fix für die Rollenauswahl bei lokalem Reload ohne Login.
  - **Skills & Paladin-Fixes (`96db2ec`):** Korrekte Klassenfertigkeiten (`sense_motive` Paladin, Cleric-Domain-Skills), Basis-INT-SP, Half-Rank-Handling, grüne/rote SP-Badge und bereinigter Sample-Charakter *Sir Valerius*.
  - **Security, Performance & QA (`00014c6`, `d4d96cc`, `87fadb2`, `8c42a03`–`99fb8e5`):** Kryptographische Invite-Codes + explizite Online-Join-Fehler, Metadaten-only-Abfragen in `listCampaigns`/`listCharacters`, `useAnchoredPopover`-Hook, zusätzliche UI-Tests, sowie kompletter `any`-Abbau über `src/` und `src/__tests__/` mit aktivem ESLint-Guardrail (`@typescript-eslint/no-explicit-any: 'error'`).
- **Verifizierte Test- & Build-Baseline:**
  - `tsc --noEmit`: `0` Fehler (0 `@ts-ignore`)
  - `npm run lint`: `0` Fehler, **`0` Warnings** (`@typescript-eslint/no-explicit-any: 'error'`)
  - `node scripts/run_agent_tests.js`: `519 / 519` bestanden (`45` Suites)
  - `npx vitest run`: `132 / 132` bestanden (`21` Dateien)
  - `src/components/**/*.tsx > 450 Zeilen`: **keine**
- **Offene Prioritäten (vollständige Roadmap in `Planned_Features.md`):**
  1. **Live-Check Mobile WebRTC Audio (`Planned_Features.md` §1.2):** Rückmeldung vom Samsung-Internet-/Handy-Test zu `edffd57` abwarten bzw. bei Bedarf TURN-Relay-Support (`Planned_Features.md` §3.5) ergänzen.
  2. **Neue geplante Features (`Planned_Features.md` §3.4, §3.6–§3.8):** Dynamische Regelwerk-Auswahl (`RulebookContext`), Prestige Class *Alchemist Savant* (*Complete Arcane*, ohne weitere Talente/Zauber aus dem Buch), Kurzbeschreibungen für alle Zauber (Normal + Mobile View) sowie Level-Up-Wizard für Mobile View.
  3. **Nebenbei:** Props-Drilling schrittweise via `usePC()` reduzieren (`Planned_Features.md` §2.2).

---

## 7. Dokumentations-Struktur (Single Source of Truth)

Das Projekt nutzt bewusst nur **5 zentrale Markdown-Dokumente**, um Redundanzen zu vermeiden:
- **`AGENT.md`** — Verbindliche KI-Agenten-Anleitung, Feature-Index, Invarianten & Selbstwartungsregeln.
- **`Planned_Features.md`** — Zentrales Backlog für offene Bugs/Regellücken, geplante Refactorings und zukünftige Features.
- **`README.md`** — Projektübersicht und Feature-Zusammenfassung für Nutzer & Entwickler.
- **`docs/ARCHITECTURE.md`** — Technische Referenz: 6-Schichten-Architektur, Entwickler-Setup, Qualitäts-Gates & Test-Strategie.
- **`docs/CHANGELOG.md`** — Vollständige Versions- und Release-Historie.

---

## 8. SELBSTWARTUNGSREGELN & TOKEN-OPTIMIERUNG

### 8.0 Token-Optimierungs-Workflow (Pflicht für alle Agenten)

1. **Navigation vor Suche:** Zuerst `AGENT.md` §3 (Feature-Index) & §4 (State-API) prüfen, statt das gesamte 420+-Dateien-Repo blind zu durchsuchen.
2. **Header-First-Read:** Bei größeren Dateien (`> 150` Zeilen) zuerst nur Zeilen `1–15` (`@module`-Header) lesen, um `@exports`, `@depends` und `@notHere` zu prüfen.
3. **Gezielte Ausschnitte statt Voll-Reads:** Große Dateien (`js/data/*` bis ~1.440Z) **niemals komplett laden** — per Textsuche (`Select-String` / `rg`) lokalisieren und nur den relevanten Bereich lesen. Für Core-Typen gezielt das passende Schicht-Modul (`src/types/core-state.d.ts`, `core-rules.d.ts`, `core-models.d.ts`, `core-data.d.ts`, `core-ui.d.ts`) statt der Fassade `core-modules.d.ts` öffnen; für Cloud-Storage gezielt `DebouncedSaveQueue.ts`, `CharacterCloudRepo.ts` oder `CampaignCloudRepo.ts` statt `SupabaseStorageAdapter.ts` lesen.
4. **Zentrale Helper nutzen (keine Duplikate):** Immer `isHostSession`, `isBuffTargetingCombatant`, `isClassSkillForClass`, `normalizeFeatsList` und `isShieldItem` importieren statt lokal nachzubauen.

### 8.1 Datei-Header

Neue **oder inhaltlich geänderte** `.js`-Dateien sowie `.ts`/`.tsx`-Service- und Helper-Module bekommen einen vollständigen `@module`-Header.  
**Beim reinen Lesen ohne eigene Änderungen: kein Header erforderlich.**

```js
/**
 * @module    <DateiName ohne .js>
 * @summary   <Ein Satz: Was tut diese Datei?>
 * @exports   <Exportierte Funktionen/Klassen, kommasepariert>
 * @reads     <pc-Felder oder State die gelesen werden>
 * @stateOps  <State-Aktionen die aufgerufen werden, oder "keine">
 * @depends   <Importierte Module, nur die wichtigsten>
 * @notHere   <Was gehört NICHT in diese Datei? Wo ist es stattdessen?>
 */
```

### 8.2 Feature-Tags

An **nicht-offensichtlichen Stellen** (Feature-Logik in generischer Datei, Cross-File-Abhängigkeit):

```js
// @feature:<feature-name>  (z.B. wildshape, twf, magicitem)
```

### 8.3 Konsistenz-Check nach Änderungstyp

| Änderungstyp | Erforderliche Schritte |
|---|---|
| Trivial (Text, Style, Datenpflege) | Nichts — direkt committen |
| Bugfix in Logik / Regeln | `@module`-Header prüfen, gezielter Test (Tier 2) |
| Neues Feature / neue Datei | Header + `@feature`-Tags + §3 aktualisieren + globaler Test (Tier 3) |
| Datei-Split | Header aller neuen Dateien, Fassade mit `@summary Fassade — re-exportiert X, Y, Z`, §3 aktualisieren |
| Neue State-Aktion | §4 (State-API) ergänzen |

---

## 9. Dateigrößen-Richtwerte & Modularisierungs-Standards

### 9.1 UI-Komponenten (`src/components/`) — Harter Standard
| Größe | Bedeutung | Status |
|---|---|---|
| **<= 450Z** | **Harter Standard für alle UI-Komponenten in `src/components/`** | **Vollständig eingehalten** (alle `.tsx`-Komponenten in `src/components/` liegen bei `<= 450Z`) |
| < 300Z | Ideal — modular, lesbar ohne Scroll, agent-freundlich. | Standard für extrahierte Subviews |
| > 450Z | **Unzulässig:** Sofort in Domain-Subkomponenten im passenden Subfolder aufteilen. | — |

### 9.2 Daten- & State-Dateien — Token-Optimiertes Fassaden-Pattern
Große statische Datenbestände und State-Registries in `js/` werden über Fassaden-Module zerlegt:
- **Fassaden-Datei** (z.B. `js/data/magicItems-data.js`, `js/rules/RulesData.js`, `js/state/pc/PCEquipment.js`): Schlanke Re-Export-Schnittstelle (< 40 Zeilen), garantiert 100% Abwärtskompatibilität aller bestehenden Importpfade.
- **Domain-Submodule** (z.B. `js/data/magicItems/*`, `js/rules/data/*`, `js/state/pc/equipment/*`): Enthalten isolierte Daten- oder Mutationsbereiche.
- **Token-Vorteil:** LLMs und Wartungs-Agenten laden bei gezielten Anpassungen nur die relevanten Subdateien in den Kontext, anstatt riesige 1500+-Zeilen-Monolithen zu verarbeiten.

---

## 10. Tiered Testing Routine (Token-Drosselung)

Um den Kontextfenster- und Tokenverbrauch für den AI-Agenten minimal zu halten, gilt für alle Testläufe folgende dreistufige Hierarchie (Tiered Testing):

* **Tier 1 (Trivial):** Reine UI-CSS-Änderungen, Tippfehler-Fixes oder statische Datenpflege benötigen **keinen** Testlauf.
* **Tier 2 (Lokal):** Bei logischen Änderungen an einem spezifischen Modul darf **nur das passende Testfile** ausgeführt werden (z. B. `node scripts/run_agent_tests.js Tests/skills.test.js`).
* **Tier 3 (Global):** Die gesamte Testsuite (`node scripts/run_agent_tests.js`) wird **maximal einmal** direkt vor Turn-Ende bei tiefgreifenden architektonischen Umbauten oder Datei-Splits ausgeführt.
