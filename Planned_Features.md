# 🗺️ TheCombatant — Planned Features, Open Issues & Roadmap

Dieses Dokument ist die **zentrale Single Source of Truth** für alle offenen Bugs/Regellücken, geplanten Refactorings und zukünftigen Feature-Erweiterungen.  
*(Die vollständige Historie aller bereits abgeschlossenen Releases und behobenen Bugs 1–45 befindet sich in [docs/CHANGELOG.md](docs/CHANGELOG.md)).*

---

## 🐛 1. Offene Bugs & Mechanische Regellücken (D&D 3.5e RAW)

**Status:** ✅ **Alle 45 historischen Audit-Bugs (#1–#45, inkl. #34, #36 und #38) sind seit v7.0.0 behoben.**

### 🧹 1.1 Bestandsdaten-Hinweis (Pre-v7.0.0 Charaktere)
- **Status:** 🟨 `Betriebshinweis (manuelle Datenpflege)` | **Priorität:** `Niedrig`
- **Kontext:** Charaktere, die vor `v7.0.0` mit den alten Temp-HP- oder Level-Up-Bugs gespeichert wurden, können vereinzelt noch historisch erhöhte `maxHP`-Werte oder fehlende `levelIncreases` im JSON/Cloud-Datensatz enthalten (`AGENT.md` §6.6). Neue Saves und Level-Ups sind vollständig geschützt; betroffene Bestandscharaktere müssen bei Bedarf einmalig manuell korrigiert werden.

### 📱 1.2 WebRTC Table Audio — Stille auf Mobilgeräten (Handy) trotz grünem ICE-Status
- **Status:** 🟨 `Fixes auf main (edffd57), wartet auf Live-Verifikation auf Android/Samsung` | **Priorität:** `Hoch (nächster Arbeitsschritt)`
- **Verifizierter Stand (`8c5ed7b` → `edffd57`):**
  - **PC (DM, Chrome) → Laptop (Player) über Production / GitHub Pages:** Funktioniert vollständig inkl. Ton, Pegelausschlägen, Ducking, Lautstärke und Feature-Flag.
  - **Samsung Internet (Android) Diagnose (`8372969` / `1792a63`):** `ICE: connected`, `bytesReceived` steigt an, aber `audioLevel: 0.0000` / `paused = true` (Silent-WAV auf demselben `<audio>`-Element hatte zunächst falsches `paused = false` vorgetäuscht; unmuted `<audio>` wurde beim asynchronen `ontrack` blockiert).
- **Bereits umgesetzt (`8372969`, `1792a63`, `0c7a1c8`, `b8d85d0`, `abe4730`, `edffd57`):**
  - iOS `navigator.audioSession.type = 'playback'`, `pc.getStats()`-Diagnose, `track.onunmute`-Retry, Trennung des Wegwerf-WAV-Unlocks von `#combatant-table-audio-el` sowie `AudioContext`-Ausgabe (`createMediaStreamSource -> GainNode -> destination`) mit stummgeschaltetem `<audio>`-Pull-Sink.
  - Direktes Entsperren des Pull-Sink-Elements + `AudioContext`-Diagnose (`b8d85d0`), Unmute beim Ziehen des Sliders / `<audio>`-Element aktiv halten bei suspendiertem `AudioContext` (`abe4730`).
  - Playback-Unlock auf leerem `MediaStream` direkt im Join-Tap, Tracks ohne `srcObject`-Swap hinzufügen, plain `<audio>` auf Android, plus Watchdog und Event-Log (`edffd57`, `WebRTCAudio.test.ts` grün).
- **Nächste konkrete Ansatzpunkte:**
  1. **Live-Test auf Samsung Internet / Android (`edffd57`):** Prüfen, ob mit dem neuen Unlock-Flow Ton ankommt und `audioLevel > 0` steigt (sonst Event-Log/Watchdog auswerten).
  2. **Mobilfunk-NAT (4G/5G):** Für Tests außerhalb des lokalen WLANs perspektivisch TURN-Server-Support (`getRtcIceServers(customServers)` ist bereits vorbereitet) einplanen.
  3. **Modularisierung:** `WebRTCAudioClientService.ts` perspektivisch in `clientPlaybackController.ts`, `clientAudioDiagnostics.ts`, `clientAudioPrefs.ts` & Orchestrator aufteilen.

---

## 🧹 2. Geplante Refactorings & Technische Schulden

### 🔤 2.1 Vereinheitlichung auf rein englische Entity-Modelle (Legacy Cleanup)
- **Status:** ✅ `Abgeschlossen`
- **Umgesetzt:**
  - Alle statischen Daten-Registries (`data/spells-*.json`, alle 12 `js/data/feats/`-Dateien, `skillTricks-data.js`, `armor-data.js`, `skills-data.js`, `Weapon.js`, `classes.js`, `itemSlots.js`, `classProfiles.js`, `dragonTotems.js`) auf kanonische englische Felder (`name`, `benefit`, `description`) bereinigt (~2.700 redundante DE/EN-Duplikate entfernt).
  - Alle `nameDe`/`nameEn`/`benefitDe`/`benefitEn`/`benefitRaw`-Fallback-Ketten in `src/`, `js/`, `src/types/` und `Tests/` entfernt.
  - Verbleibende sichtbare deutsche UI-Strings, Tooltips und Modifier-Breakdowns (`ItemEffectsEditor`, `SpellLibraryHeader`/`List`, `PCSpellsHeaderBar`, `PCCompactGrimoireView`, `PCSpellCompendium`, `DMToolbox`, `ArmorEditorModal`, `WizardSpecializationDialog`, `RacialTraitsCard`, `LevelUpDialog`, `StrikeCardSpecialViews`, `BaseSavingThrowModifierApplier`, `FeatModifierApplier`, `ClassModifierApplier`) komplett auf Englisch umgestellt.
  - `StorageManager.migrateLoadedState()` (auch beim JSON-Import in `CharacterService.importCharacterFromJson`) migriert Alt-Saves mit `nameDe`/`nameEn`/`benefitDe` und Alt-Fähigkeitsnamen abwärtskompatibel beim Laden.

### ⚛️ 2.2 Reduzierung von Props-Drilling über `PCContext` (ehem. WP9d Teil 2)
- **Status:** 🟨 `Teilweise umgesetzt (PCContext & useSyncExternalStore aktiv)` | **Priorität:** `Niedrig` | **Aufwand:** 🟢 Gering
- **Bereits umgesetzt:**
  - Alle ~20 Spieler-Tab-Komponenten in `src/components/player/` wurden vollständig in thematische Domain-Unterordner strukturiert.
  - `src/context/PCContext.tsx` ist bereinigt und `useCombatState.ts` nutzt `useSyncExternalStore`.
- **Noch offen:**
  - Schrittweiser Ersatz von tiefem Props-Drilling (`pc`, `onUpdate`) durch direkten `usePC()`-Konsum in tief verschachtelten Subkomponenten sowie gezieltes `React.memo` bei teuren Listen-Komponenten.

### 📏 2.3 UI-Komponenten-Limit (`<= 450 Zeilen`) & ESLint-Warnings
- **Status:** ✅ `Abgeschlossen`
- **Umgesetzt:**
  - Alle 6 zuvor über dem 450-Zeilen-Limit liegenden UI-Komponenten (`CharacterWizardDialog.tsx`, `FavoredEnemyDialog.tsx`, `DMStashTab.tsx`, `Step3LevelConfig.tsx`, `PCSpellCompendium.tsx`, `PCCompactGrimoireView.tsx`) modularisiert (`wizardFeatFilter.ts`, `FavoredEnemyFooter.tsx`, `DMStashModals.tsx`, `useLevelConfigSync.ts`, `CompendiumSpellRow.tsx`, `GrimoireSearchInput.tsx`) — alle UI-Komponenten liegen nun bei `<= 450` Zeilen.
  - Alle 14 `react-hooks/exhaustive-deps` ESLint-Warnings in `src/` behoben (`npm run lint`: 0 Errors, 0 Warnings).

---

## 📋 3. Feature-Backlog (Geplante Erweiterungen)

### 🎒 3.1 Gruppen-Loot & Loadout-Pakete (DM Stash)
- **Status:** ✅ `Abgeschlossen` *(Münz-Verteilung & geteilte Gruppen-Beutetruhe gestrichen)* | **Zielgruppe:** DM & Spieler
- **Umgesetzt:**
  - **DM Stash & Loot Vault:** Vollständige Verwaltung von Waffen, Rüstungen und Wondrous Items im DM-Screen (`DMStashTab.tsx`, `js/state/DMStash.js`).
  - **1-Klick-Zuweisung & Loot Reveal:** Direkte Vergabe an Spieler (`DistributeItemModal.tsx` via `item_gift` Realtime-Broadcast) inklusive animierter Schatztruhen-Enthüllung (`LootRevealModal.tsx`).
  - **Inventar- & Loadout-Pakete (`dnd35e-inventory-package`):** Export und Import von Ausrüstungspaketen (.json) für DM-Stash und Spielercharaktere mit atomarer Transaktion, D&D 3.5e RAW Slot-Auto-Equip und automatischer Neuberechnung aller Werte (`PCInventoryPackage.js`, `ImportInventoryPackageModal.tsx`, `ArmoryTab.tsx`, `DMStashTab.tsx`).

### 🐾 3.2 Begleiter- & Vertrauten-Assistent
- **Status:** ✅ `Abgeschlossen` *(Paladin Special Mount & erweiterte Tierprogression gestrichen)* | **Zielgruppe:** Druiden, Waldläufer, Magier, Hexenmeister
- **Umgesetzt:**
  - **2-Spalten-Dashboards & Print-Bogen:** `CompanionSheet.tsx` und `FamiliarSheet.tsx` sowie Seite 4 des A4-Print-Folios.
  - **RAW-Skalierungs-Engine & Regel-Popups:** Automatische Berechnung von Bonus-HD, Natural Armor, STR/DEX, Master-Saves und Spezialfähigkeiten (`CompanionRules.js`, `FamiliarRules.js`, `CompanionAbilityDetailsDialog.tsx`).

### 📜 3.3 Homebrew & Custom Content Creator (Zauber, Monster & Items)
- **Status:** ✅ `Abgeschlossen` *(Custom Feats & Custom Classes gestrichen)* | **Zielgruppe:** Spieler & DM
- **Umgesetzt:**
  - **Eigene Zauber:** `SpellCreatorDialog.tsx` (`pc.customSpells`).
  - **Eigene Monster:** `CustomMonsterPanel.tsx` im Encounter Builder.
  - **Eigene Waffen, Rüstungen & Magische Gegenstände:** `WeaponEditorModal.tsx`, `ArmorEditorModal.tsx`, `ItemEditorModal.tsx` (mit freien Effekt-Modifikatoren).

### 📚 3.4 Dynamische Regelwerk-Auswahl pro Charakter
- **Status:** ✅ `Abgeschlossen (v1 gemergt in main)` | **Priorität:** `Mittel` | **Aufwand:** 🟡 Mittel
- **Umgesetzt:**
  - Kanonische Registry `js/rules/sourceRegistry.js` für die **5 Charakter-Bücher** (`phb` Pflicht, `dmg`, `phb2`, `ca`, `cs`; ohne `MIC` und ohne Kampagnen-Override) inkl. `normalizeSourceCode()`, `ensureValidAllowedSources()`, `hasConfiguredAllowedSources()`, `resolveAllowedSources()` und `isSourceAllowed()`.
  - `pc.settings.allowedSources` in `Combatant.js` (`toJSON()`, bewusst ohne Default-Vorbelegung bei `undefined`) und `src/types/combat.ts` ergänzt.
  - `RulebookContext.tsx` + `RulebookSelectionModal.tsx` (automatische Pflicht-Abfrage beim ersten Laden wenn noch nicht gesetzt, danach jederzeit über `⚙️ System` → `📚 Rulebooks` änderbar) + `RulebookQuickPicker.tsx` in Wizard Step 1.
  - Durchgängige Filterung in `ClassSelector`, `Step1ClassAndStats`, `MobileLevelUpClassStep` (Soft-Lock: bereits begonnene Klassen bleiben weitersteigerbar), `useLevelUpWizard`, `CompendiumFeatsList`, `ACFsTabContent`, `PCSpellCompendium`, `StepSpells` und `MobileSpellCompendiumTab`.
  - DMG-Prestigeklassen in `wizard/constants.ts` sauber auf `source: 'dmg'` umgestellt.
  - Abgesichert durch `Tests/sourceRegistry.test.js` und `src/__tests__/RulebookSelection.test.tsx`.

### 🎵 3.5 WebRTC DM Table Audio Broadcast (Phase 2 & 3 Ausbau)
- **Status:** 🟩 `Phase 1 MVP umgesetzt & PC → Laptop live verifiziert (~75 %)` | **Zielgruppe:** DM (mit `profiles.can_stream_audio = true`) & alle Spieler am Tisch
- **Bereits umgesetzt (Phase 1 MVP, Commits `5287e77`, `8c5ed7b`):**
  - Werbe- und spoilerfreier P2P-Tab-Audio-Stream (Opus 128 kbps CBR Stereo, DTX aus) direkt aus einem Browser-Tab des DMs (z. B. YouTube Premium / Spotify Web) an alle verbundenen Spieler am Live-Tisch.
  - Web-Audio-Pipeline mit DM Master-Gain, 1-Klick **Duck 25 %** (sanfte 250ms-Rampe), **Mute All**, Live-VU-Meter (`AudioVuMeter.tsx`), Listener-Liste und nahtlosem **Change Tab** (`switchTabSource`).
  - Strenges Supabase Feature-Flag-Gating (`public.profiles.can_stream_audio` + Anti-Tampering-Trigger `prevent_self_audio_flag_elevation` in `docs/supabase/add_audio_host_flag.sql`).
  - Spoilerfreie Spieler-Einladung (`Live Table Audio Started` + `Join Audio`), lokale Lautstärke/Mute-Persistenz (`dd_table_audio_prefs`) und `▶ Tap to Enable Sound`-Fallback.
- **Noch offen (Phase 2 & 3):**
  - **Mobile/Handy-Audio-Fix:** Siehe §1.2 (Live-Test von `edffd57`, Event-Log & Watchdog).
  - **TURN-Relay-Support (für Mobilfunk 4G/5G & strenge Firewalls):** Dynamische Credentials (z. B. via Supabase Edge Function / Cloudflare Calls / Metered) in `getRtcIceServers(customServers)` einspeisen.
  - **Optionales Feintuning:** Live-Verbindungsdiagnose-Tooltip (Bitrate/RTT), sanftes Fade-In/Fade-Out beim Tab-Wechsel sowie lokale Audio-Soundboard-Stings.

### 🧪 3.6 Prestige Class: *Alchemist Savant* (*Magic of Eberron*) & Reagents Inventory
- **Status:** ✅ `Abgeschlossen (auf feat/alchemist-component-inventory, noch nicht in main gemergt)` | **Priorität:** `Mittel` | **Aufwand:** 🟡 Mittel
- **Umgesetzt — Phase 1 (auf `main`, `f5944f5` & `bca9891`):**
  - Eigenständig auswählbares Regelwerk **`moe` (*Magic of Eberron*)** in `js/rules/sourceRegistry.js`, `core-rules.d.ts`, `RulebookSelectionModal.tsx` und `RulebookQuickPicker.tsx` (`All Books (6)`).
  - Prestige Class **Alchemist Savant** (`alchemist_savant`, *Magic of Eberron* S. 53–57) in `js/rules/data/classes.js`, `js/rules/data/classSkills.js`, `js/data/prestigeClasses-moe.js`, `js/data/prestigeClasses-data.js`, `src/components/player/features/registry/prestige/moePrestige.ts`, `registry/index.ts` und `wizard/constants.ts` (inkl. Target-PrC-Guidance, **ohne Infusions**, mit *MoE S. 57 Adaptation* **`Skill Focus (Craft)`** fest geprüft via `featOptions`).
  - Optionales, abwärtskompatibles `specialty?: string`-Feld für **`Craft`** (`pc.skills.craft.specialty`) im Character Sheet (`SkillRow.tsx` / `PCSkillsTab.tsx`), Creation Wizard (`SkillsTabContent.tsx`), Level-Up Adapter & Save-Helper.
  - **Explizit ohne** weitere Klassen, Talente, Zauber, Homunculi, *Alchemist's Frost/Spark* oder Lore aus *Magic of Eberron*.
- **Umgesetzt — Phase 2 (auf `feat/alchemist-component-inventory`, `7878f81`):**
  - **Statischer Reagenzien-Katalog:** `js/data/reagents-data.js` (28 eindeutige teure D&D-3.5e-Materialkomponenten & Foki, dedupliziert über alle 515 Zauber; alle 32 `spellKeys` gegen `data/spells-*.json` verifiziert).
  - **Strikt gekapseltes Inventar (`🧪 Reagents`-Tab):** `AlchemistComponentsPanel.tsx` als 3. Tab rechts neben `Compendium` (Desktop) und 4. Tab in der einzeiligen Mobile-Bottom-Nav (`MobileSpellView.tsx`, `css/mobile.css`) — **ausschließlich** für `alchemist_savant` sichtbar. Filter (`All`, `My Spells`, `In Stock`), Suche, `Missing`-Badges und `Alchemical Stock`.
  - **Cast-Time Check & Undo-Erstattung:** `consumeSpellReagents()` in `js/rules/alchemistComponentRules.js` + `grimoireActions.ts` (Desktop & Mobile). Blockiert Casts bei fehlender teurer Komponente/Fokus (ohne `onBack()`-Sprung auf Mobile), verbraucht `material` erst beim Casten (RAW PHB S. 174), lässt `focus` unangetastet und erstattet verbrauchte IDs (`PreparedSpell.consumedReagentIds`) bei **Undo** (`restorePreparedSpell()`).
  - **Brau-System (`BrewItemModal.tsx` & `alchemistBrewRules.js`):** Erstellt echte, benutzbare `Item`-Einträge in `pc.items` (**Potion**, **Spellvial** 150%, **Alchemical Mixture**, **Universal Potion**), inkl. 1.000-gp-*Efficient Alchemy*-Warnung, Milestone-XP-Hinweis, `appliedBuffKey`, Bestätigungsdialog und `Item.category`-Persistenz für Daily-Reset-Schutz.
  - **Demo-Charakter & Spieler-Handout:** `Janmari Flaskweaver` (Wizard 5 / Alchemist Savant 4) in `SampleChoiceDialog.tsx` / `encounter-samples.js` sowie druckbares 3-Seiten-PDF `docs/Alchemist_Savant_Handout.pdf` (rein regelfokussiert, ohne Build-Tipps, mit Milestone-XP-Hinweis & Tisch-Tabelle).

### 📝 3.7 Kurzbeschreibungen für alle Zauber & UI (Normal + Mobile View)
- **Status:** ✅ `Abgeschlossen` | **Priorität:** `Mittel` | **Aufwand:** 🟡 Mittel–Hoch
- **Umgesetzt:**
  - `shortDesc` für **515 / 515 Zauber** ergänzt: `spells-phb.json` (`458/458`, direkt aus den tabellarischen Übersichten in `data/phb/phb_ch10_magic.txt` & `phb_ch11_spells.txt`, inkl. 5 Sonderfällen wie `detect_evil`, `wall_of_iron`, `time_stop`, `wish`, `enchantment_charm_language`/Enthrall), `spells-phb2.json` (`19/19`), `spells-ca.json` (`10/10`) und `spells-cs.json` (`28/28`).
  - Bestehendes `description` bleibt in allen Dateien 100 % unverändert.
  - **Listen bleiben ruhig:** In Mobile (`Cast`/`Prepare`/`Spells`) und Desktop (`Grimoire`/`Spell Library`/`Compendium`) wird kein `shortDesc` eingeblendet.
  - **Detail-Ansicht (`MobileSpellDetailPage.tsx` & `SpellDetailsDialog.tsx`):** Zeigt standardmäßig `shortDesc` (mit Fallback auf `description`); per Button **`Show full description`** / **`Hide full description`** wird der vollständige Regeltext auf Abruf ein-/ausgeklappt.
  - Abgesichert durch `src/__tests__/MobileSpellView.test.tsx`.

### 📱 3.8 Level-Up-Wizard für Mobile View
- **Status:** ✅ `Abgeschlossen` | **Priorität:** `Mittel` | **Aufwand:** 🟡 Mittel
- **Umgesetzt:**
  - Gemeinsamer State-/Validierungs-/Save-Hook `src/components/player/levelup/useLevelUpWizard.ts` extrahiert (100 % Logik-Wiederverwendung zwischen Desktop `LevelUpDialog.tsx` und Mobile View).
  - Thumb-freundliche Single-Column-UI unter `src/components/mobile/levelup/` (`MobileLevelUpView.tsx`, `MobileLevelUpClassStep.tsx`, `MobileLevelUpReviewStep.tsx`) + Styles in `css/mobile.css` (`body.mobile-levelup-mode`, `zoom: 1`, Sticky Header/Step-Pills/Footer, 44px+ Touch-Targets, 3×2 Attributs-Grid, 2×2 Summary-Grid).
  - Einstiegspunkte direkt im `LevelUpDialog`-Header (`LevelUpHeader.tsx`: **`📱 Mobile View`**-Button analog zu `PCSpellsHeaderBar`) und in `MobileSpellView.tsx` (Header-Button **`⬆️ Lvl`**) — kein Eintrag im `System`-Menü.
  - Bestehende `Step2Skills`, `Step3Feats` und `StepSpells` werden direkt wiederverwendet (Mobile-Stacking via `.levelup-feats-grid` / `.levelup-spells-grid`).
  - Abgesichert durch `src/__tests__/MobileLevelUpView.test.tsx` (3/3 Tests grün).

---

## ✅ 4. Zuletzt Abgeschlossene Meilensteine (Kurzübersicht)

*(Details siehe [docs/CHANGELOG.md](docs/CHANGELOG.md))*
- **Clean Cut, Refactor-Abschluss & Zero-Warning-QA (2026-12-26, `9c5acac`–`99ddf28`):**
  - **Review-Cleanup gemergt (`9c5acac`, `b402aeb`, `a2116b8`):** ID-Generierung zentralisiert (`js/models/idUtils.js` + `generateUUID()`), `localPCId`-Auflösung vereinheitlicht, `console.*` in `src/` auf `utils/logger` umgestellt und `AbortSignal.timeout(8000)` in `js/spells.js` ergänzt.
  - **ESLint & UI-Komponenten-Limit (`99ddf28`):** Alle 14 `react-hooks/exhaustive-deps` Warnings behoben (`0` Errors, `0` Warnings) und alle 6 UI-Komponenten über 450 Zeilen modularisiert (`wizardFeatFilter.ts`, `FavoredEnemyFooter.tsx`, `DMStashModals.tsx`, `useLevelConfigSync.ts`, `CompendiumSpellRow.tsx`, `GrimoireSearchInput.tsx`).
  - **Branch-Hygiene:** Alle 8 abgeschlossenen lokalen und 2 Remote-Branches sowie `refactor/review-cleanup` geschlossen; nur `main` und `stable/7.0.0` verbleiben.
  - **WebRTC Audio Mobile-Hardening (`b8d85d0`, `abe4730`, `edffd57`):** Empty-`MediaStream`-Unlock im Join-Tap, plain `<audio>` auf Android, Slider-Unmute, Watchdog & Event-Log (wartet auf Live-Test auf Android/Samsung).
- **Mobile Spell Companion (2026-12-17):**
  - Intentionaler Mobile-Flow für Zaubertracking am Tisch (`src/components/mobile/`, `css/mobile.css`) mit `⚡ Cast`, `📝 Prepare`/`Slots`, `📚 Spells` (`My Class` vs. `All Spells` mit Klassen-/Level-Filter), eigener Vollbild-Spell-Detailseite (`MobileSpellDetailPage.tsx`), Scroll-Restore, isoliertem Browser-Back (`pushState`/`popstate`) sowie Horizontal-Scroll-Fix für den Hochkant-Full-View (`css/layout.css`).
- **Post-v7.0.0 Review Hardening, Armory Sets/Relics, Skills-Fix & Mobile Audio (2026-12-14):**
  - **Review-Hardening Pakete 1–4 (`00014c6`, `d4d96cc`, `87fadb2`, `8c42a03`–`99fb8e5`):** Kryptographische Invite-Codes & klares Join-Fehlerfeedback, Metadaten-only-Listen (`listCampaigns`/`listCharacters`), ESLint + `@typescript-eslint/no-explicit-any: 'error'` + kompletter `any`-Abbau in `src/` und `src/__tests__/`, `useAnchoredPopover` & Header/Audio-UI-Tests.
  - **Armory Sets, Relic-Slots & Item-Inspector (`868f8e8`):** Custom Item-Sets (`pc.customSets`), 3 Relic-Slots, grüne Set-Markierungen, `ItemInspectorModal`, neue Kampagnen-Sets & Relics im Compendium sowie Rollenauswahl-Reload-Fix.
  - **Skills & Mobile Audio (`96db2ec`, `8372969`, `1792a63`, `0c7a1c8`):** Paladin/Domain-Class-Skills, Basis-INT-SP, Half-Rank-Fix, grüne/rote SP-Badge sowie `AudioContext`-Output + stummer Pull-Sink + RTP-Diagnose für Mobile WebRTC Audio.
- **Post-v7.0.0 Code-Review, `.env.example` & Übergabe-Doku (2026-12-10):**
  - Systematisches Read-Only-Code-Review in `docs/REVIEW_REPORT.md` (`dfe411f`) erstellt (inkl. priorisierter Findings zu Invite-Code-Entropie, Listen-Payloads, `any`-Nutzung, fehlendem ESLint und UI-Test-Lücken).
  - `.env.example` und Supabase-SQL-Setup-Reihenfolge in `docs/ARCHITECTURE.md` ergänzt (`eecacf4`).
- **Post-v7.0.0 Header-UI, Audio-Popover & Sync-Conflict Hardening (2026-12-08):**
  - **Table Audio Header Popover (`4958f1e`–`6f01752`):** Floating `TableAudioDock` entfernt und vollständig in `HeaderAudioButton` integriert (inkl. DM-VU-Meter & 1-Klick-Quick-Duck sowie Auto-Invite-Popover für Spieler).
  - **Player-Header & Inline-Healthbar (`c6c7af2`–`8dc919a`):** 2-Spalten-Header in `PCHeader.tsx` mit `+ Level Up` an der Klassen-Pill, kontextuellem `Join / Switch Table` in `TablePresenceBar`, kompaktem `SyncIndicator`/`UserMenu` sowie voller Inline-Healthbar mit Interaktions-Popover in `PCHeaderStatsWidget.tsx`.
  - **Sync-Conflict Hardening (`28b17ef`):** DB-`updated_at` aus Postgres-Responses in `CampaignCloudRepo`/`CharacterCloudRepo` übernommen, Auto-Cloud-Sync während aktivem `conflict` pausiert und `CustomConfirmModal` auf echte Button-Labels (`Load Cloud Version` / `Keep Local & Overwrite`) umgestellt.
- **Post-v7.0.0 WebRTC Table Audio MVP, Legacy-Cleanup & CI/Deploy-Upgrade (2026-12-08):**
  - **WebRTC DM Table Audio Broadcast Phase 1 MVP (`5287e77`, `8c5ed7b`):** P2P-Tab-Audio-Streaming (Opus 128k Stereo) über Supabase Realtime Signaling mit Supabase-Feature-Flag (`profiles.can_stream_audio`), DM-Dock (Gain/Ducking/VU-Meter/Tab-Switch) & spoilerfreiem Player-Opt-in — PC→Laptop live verifiziert.
  - **GitHub Pages Deploy Fix & Backup (`2a2c069`):** `.github/workflows/deploy.yml` in `build` → `deploy` getrennt, Actions auf Node 24 (`v5`/`v6`) aktualisiert und sauberen Rollback-Branch `stable/7.0.0` erstellt.
  - **Legacy DE/EN Cleanup (`68652ee`):** ~2.700 redundante DE/EN-Felder aus Daten-Registries entfernt, restliche deutsche UI-Strings/Tooltips auf Englisch umgestellt und abwärtskompatible Alt-Save-Migration ergänzt.
- **Post-v7.0.0 DM-Sync, Hardening & Modularisierung:** Fix für DM-Campaign-Laden ohne Index-0-Verlust (`getActivePC` Host-Guard), vereinheitlichter Invite-Code-Room, F5-Hydration & Konflikt-Dialog, Extraktion von `DebouncedSaveQueue`/`CharacterCloudRepo`/`CampaignCloudRepo`, Split von `core-modules.d.ts` in schichtspezifische `.d.ts`-Dateien sowie Aufsplittung von 6 großen UI-Komponenten.
- **v7.0.0 (2026-12-07):**
  - **Party Auras (`sharedWithAllies`)** mit Live DM-Screen Aura-Badges & **Combat Event Log** (`DMToolbox.tsx`).
  - **Encounter Builder & CR/XP-Rechner** (`EncounterBuilderTab.tsx`, `CustomMonsterPanel.tsx`, `EncounterRules.js`, `monsters-data.js`).
  - **RAW-Bugfixes #34, #36 & #38:** Multiclass Spell-DC + *Spell Focus*/*Greater Spell Focus*, Shadowbane Inquisitor *Turn Undead* Stacking, Battle Trickster Bonus-Feat/Skill-Tricks/*Tricky Fighting*.
  - **Level-Up-Persistenz & Temp-HP RAW:** `levelIncreases`-Serialisierung, RAW Temp-HP ohne `maxHP`-Inflation, PHB/PHB2 Spell-Levels & Prepared-Slot-Tracking, Daily Magic-Item Charge Reset.
  - **Security, Performance & Sync:** DOMPurify-Sanitizing, Optimistic Locking, Supabase RLS-Hardening-Skripte & Invite-RPC, Roster-In-Memory-Cache, Request-Pooling & Auth-Deduplizierung, `schemaVersion`-Migrationspipeline.
- **v6.9.3:** Gleichzeitiges Tragen von Rüstung & Schild (`isShieldItem`, inkl. *Animated Shields*), Paperdoll-Body-Slot-Bridge, Shield Bash, Draconic-Auras-Party-Koexistenz, `dnd35e-inventory-package` Import/Export, Sticky Action Toasts.
- **v6.9.2:** Theatrical Loot Reveal Animation (`LootRevealModal.tsx`), Safe Character Import, Session Join Sync per Invite-Code.
- **v6.9.1:** Wizard RAW Per-Level Zauberbuch-Caps (`wizardBudget.ts`) & Assassin Spells Known Tabelle.
- **v6.9.0:** Inline Zauberauswahl im Charakter-Wizard (`Step3SpellSelectionView.tsx`) & Wizard-Schul-Spezialisierung.
- **v6.8.0:** Vollständige RAW-Klassenimplementierungen für Spellwarp Sniper, Ninja, Dragon Shaman und Battle Trickster + Level-Up Spell Wizard.
- **v6.7.0:** Modulare Unified-Class-Features-Registry & klickbare Begleiter-Regel-Popups.
- **v6.2.0:** Druckbarer 4-Seiten A4 Charakterbogen (`PrintableCharacterSheetModal.tsx`).
- **v6.1.0:** Geführter 4-Schritte In-Game Level-Up-Assistent (`LevelUpDialog.tsx`).
