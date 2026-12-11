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
- **Status:** 🟧 `Offen (PC → Laptop verifiziert, Handy stumm)` | **Priorität:** `Hoch (nächster Arbeitsschritt)`
- **Verifizierter Stand (`8c5ed7b`):**
  - **PC (DM, Chrome) → Laptop (Player) über Production / GitHub Pages:** Funktioniert vollständig inkl. Ton, Pegelausschlägen, Ducking, Lautstärke und Feature-Flag.
  - **PC (DM, Chrome) → Handy (Player, im selben WLAN):** Signaling (`Live Table Audio Started`), `Join Audio`, Listener-Eintrag im DM-Dock (`Connected`), DM-VU-Meter-Pegel und grüner ICE-Statuspunkt auf dem Handy funktionieren — aber es kommt noch kein Ton aus dem Handy-Lautsprecher.
- **Bereits umgesetzt (`8c5ed7b`):** DOM-eingehängtes `<audio>`-Element (`#combatant-table-audio-el`), synchrones Silent-WAV-Gesture-Unlock im `Join Audio`-Tap, Re-Play bei ICE `connected`, expliziter `▶ Tap to Enable Sound`-Fallback (`resumePlayback()`), Host-Keep-Alive-Sink auf `dest.stream`.
- **Nächste konkrete Ansatzpunkte für den übernehmenden Agenten:**
  1. **iOS / Mobile `recvonly` Audio-Session:** `navigator.audioSession.type = 'playback'` (iOS 17+) + Dummy-`AudioContext`-Wakeup (1-Sample-Buffer im `joinAudio()`-Tap) ergänzen, um WebKit-Hardware-Routing ohne `getUserMedia()` auf den Hauptlautsprecher zu erzwingen.
  2. **Expliziter `recvonly`-Transceiver & Diagnose:** Vor `setRemoteDescription` bzw. im Client-Stats-Check (`pc.getStats()`) prüfen, ob auf dem Handy tatsächlich RTP-Audio-Pakete (`inbound-rtp` → `bytesReceived > 0`, `audioLevel > 0`, `audioEl.paused`, `audioEl.readyState`) ankommen und bei Bedarf ein kompaktes Diagnose-Tooltip anzeigen.
  3. **Opus-SDP-Kompatibilität auf Mobile prüfen:** Testweise prüfen, ob `cbr=1` / `sprop-stereo=1` im `tuneOpusMusicSdp()` auf dem konkreten Handy-Browser den Decoder blockiert (falls `bytesReceived > 0`, aber `audioLevel === 0` oder `concealedSamples` hoch).
  4. **Mobilfunk-NAT (4G/5G):** Für Tests außerhalb des lokalen WLANs perspektivisch TURN-Server-Support (`getRtcIceServers(customServers)` ist bereits vorbereitet) einplanen.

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

### 📏 2.3 UI-Komponenten-Limit (`<= 450 Zeilen`) nachschärfen
- **Status:** ⬜ `Offen (5 Dateien leicht über Limit)` | **Priorität:** `Niedrig` | **Aufwand:** 🟢 Gering
- **Betroffene Dateien:** `FavoredEnemyDialog.tsx` (471Z), `CharacterWizardDialog.tsx` (469Z), `DMStashTab.tsx` (457Z), `PCSpellCompendium.tsx` (454Z), `Step3LevelConfig.tsx` (454Z) *(plus statische Daten-Registry `phbCoreMartial.ts` mit 514Z)*.
- **Geplante Lösung:** Bei der nächsten funktionalen Änderung an einer dieser Dateien jeweils einen kleinen Teilblock in eine Subkomponente extrahieren.

---

## 📋 3. Feature-Backlog (Geplante Erweiterungen)

### 🎒 3.1 Gruppen-Loot & Münz-Verteilung (Erweiterung des DM Stash)
- **Status:** 🟩 `Großteils umgesetzt (~90 %)` | **Zielgruppe:** DM & Spieler
- **Bereits umgesetzt:**
  - **DM Stash & Loot Vault:** Vollständige Verwaltung von Waffen, Rüstungen und Wondrous Items im DM-Screen (`DMStashTab.tsx`, `js/state/DMStash.js`).
  - **1-Klick-Zuweisung & Loot Reveal:** Direkte Vergabe an Spieler (`DistributeItemModal.tsx` via `item_gift` Realtime-Broadcast) inklusive animierter Schatztruhen-Enthüllung (`LootRevealModal.tsx`).
  - **Inventar- & Loadout-Pakete (`dnd35e-inventory-package`):** Export und Import von Ausrüstungspaketen (.json) für DM-Stash und Spielercharaktere mit atomarer Transaktion, D&D 3.5e RAW Slot-Auto-Equip und automatischer Neuberechnung aller Werte (`PCInventoryPackage.js`, `ImportInventoryPackageModal.tsx`, `ArmoryTab.tsx`, `DMStashTab.tsx`).
- **Noch offen:**
  - **Münz-Verteilung:** Übergabe von Platin-, Gold-, Silber- und Kupfermünzen (`pp`, `gp`, `sp`, `cp`) aus dem DM Stash direkt an einzelne Spieler oder gleichmäßig aufgeteilt an die Gruppe.
  - **Geteilte Gruppen-Beutetruhe:** Sichtbarkeit nicht zugewiesener Gruppen-Beute für Spieler zum eigenständigen Beanspruchen („Claim").

### 🐾 3.2 Erweiterter Begleiter-, Vertrauten- & Reittier-Assistent
- **Status:** 🟨 `Teilweise umgesetzt (~65 %)` | **Zielgruppe:** Druiden, Waldläufer, Magier, Hexenmeister, Paladine
- **Bereits umgesetzt:**
  - **2-Spalten-Dashboards & Print-Bogen:** `CompanionSheet.tsx` und `FamiliarSheet.tsx` sowie Seite 4 des A4-Print-Folios.
  - **RAW-Skalierungs-Engine & Regel-Popups:** Automatische Berechnung von Bonus-HD, Natural Armor, STR/DEX, Master-Saves und Spezialfähigkeiten (`CompanionRules.js`, `FamiliarRules.js`, `CompanionAbilityDetailsDialog.tsx`).
- **Noch offen:**
  - **Paladin Special Mount:** Unterstützung für das besondere Reittier des Paladins ab Stufe 5 (PHB S. 44).
  - **Erweiterte Tierauswahl & individuelle Progression:** Zusätzliche Tierarten über Wolf/Leopard/Braunbär hinaus sowie manuelle Auswahl von Begleiter-Talenten, Fertigkeiten und Bonus-Tricks bei Bonus-HD-Anstiegen.

### 📜 3.3 Homebrew & Custom Content Creator (Talente & Klassen)
- **Status:** 🟨 `Teilweise umgesetzt (~50 %)` | **Zielgruppe:** Spieler & DM
- **Bereits umgesetzt:**
  - **Eigene Zauber:** `SpellCreatorDialog.tsx` (`pc.customSpells`).
  - **Eigene Monster:** `CustomMonsterPanel.tsx` im Encounter Builder.
  - **Eigene Waffen, Rüstungen & Magische Gegenstände:** `WeaponEditorModal.tsx`, `ArmorEditorModal.tsx`, `ItemEditorModal.tsx` (mit freien Effekt-Modifikatoren).
- **Noch offen:**
  - In-App-Editoren für **eigene Talente (Custom Feats)** und **eigene Klassen (Custom Classes)** sowie ein dedizierter Export/Import für Homebrew-Pakete.

### 📚 3.4 Dynamische Regelwerk-Auswahl pro Charakter / Kampagne
- **Status:** ⬜ `Offen (aktuell nur lokale Source-Filter-Pills)` | **Priorität:** `Mittel` | **Aufwand:** 🔴 Hoch (~3–5 Tage)
- **Bereits vorhanden:** Lokale `sourceFilter`-Pills (`phb`, `phb2`, `ca`, `cs`, `dmg`) in `CompendiumFeatsList.tsx`, `PCSpellCompendium.tsx`, `ClassSelector.tsx` und `Step1ClassAndStats.tsx`.
- **Geplanter Ausbau:**
  - Globaler `RulebookContext` bzw. Speicherung erlaubter Quellen in `pc.settings.allowedSources` (oder kampagnenweit durch den DM).
  - Konsequente Filterung aller Registries (`CLASSES_LIST`, `FEATS_LIST`, Zauber-JSONs, `SKILLS_DATA`, `ACFS`) anhand der freigeschalteten Regelwerke im Charakter-Wizard, Level-Up und Sheet.

### 🎵 3.5 WebRTC DM Table Audio Broadcast (Phase 2 & 3 Ausbau)
- **Status:** 🟩 `Phase 1 MVP umgesetzt & PC → Laptop live verifiziert (~75 %)` | **Zielgruppe:** DM (mit `profiles.can_stream_audio = true`) & alle Spieler am Tisch
- **Bereits umgesetzt (Phase 1 MVP, Commits `5287e77`, `8c5ed7b`):**
  - Werbe- und spoilerfreier P2P-Tab-Audio-Stream (Opus 128 kbps CBR Stereo, DTX aus) direkt aus einem Browser-Tab des DMs (z. B. YouTube Premium / Spotify Web) an alle verbundenen Spieler am Live-Tisch.
  - Web-Audio-Pipeline mit DM Master-Gain, 1-Klick **Duck 25 %** (sanfte 250ms-Rampe), **Mute All**, Live-VU-Meter (`AudioVuMeter.tsx`), Listener-Liste und nahtlosem **Change Tab** (`switchTabSource`).
  - Strenges Supabase Feature-Flag-Gating (`public.profiles.can_stream_audio` + Anti-Tampering-Trigger `prevent_self_audio_flag_elevation` in `docs/supabase/add_audio_host_flag.sql`).
  - Spoilerfreie Spieler-Einladung (`Live Table Audio Started` + `Join Audio`), lokale Lautstärke/Mute-Persistenz (`dd_table_audio_prefs`) und `▶ Tap to Enable Sound`-Fallback.
- **Noch offen (Phase 2 & 3):**
  - **Mobile/Handy-Audio-Fix:** Siehe §1.2 (`navigator.audioSession`, `AudioContext`-Wakeup, Mobile-SDP/Stats-Check).
  - **TURN-Relay-Support (für Mobilfunk 4G/5G & strenge Firewalls):** Dynamische Credentials (z. B. via Supabase Edge Function / Cloudflare Calls / Metered) in `getRtcIceServers(customServers)` einspeisen.
  - **Optionales Feintuning:** Live-Verbindungsdiagnose-Tooltip (Bitrate/RTT), sanftes Fade-In/Fade-Out beim Tab-Wechsel sowie lokale Audio-Soundboard-Stings.

---

## ✅ 4. Zuletzt Abgeschlossene Meilensteine (Kurzübersicht)

*(Details siehe [docs/CHANGELOG.md](docs/CHANGELOG.md))*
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
