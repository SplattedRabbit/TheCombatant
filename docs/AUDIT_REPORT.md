# Architektur-, Sicherheits- und Code-Audit: *TheCombatant*

> **Stand der Analyse:** `main` (`5b41299`, 12.11.2026)  
> **Rolle:** Principal Software Architect (DDD, React 19, TypeScript, Vite, Supabase)  
> **Rahmenbedingung:** Produktivsystem — reine Bestandsaufnahme ohne Code-Änderungen; alle Sanierungsschritte sind abwärtskompatibel, inkrementell und ohne Downtime ausgelegt.

---

## 1. Executive Summary & Architektur-Reifegrad

**Gesamtbewertung:** *TheCombatant* befindet sich funktional auf einem hohen Niveau (reichhaltiges D&D 3.5e-Regelwerk, Offline-First-Fähigkeit, Echtzeit-Tischsynchronisation, 76 Node-Regeltests + 8 Vitest-UI-Suites, `tsc --noEmit` fehlerfrei). Architektonisch zeigt die Codebase jedoch deutliche Spuren ihrer **hybriden und multi-agentischen Genese** (Migration von Vanilla-JS nach React 19 + TypeScript bei paralleler Einführung von Supabase).

**Architektur-Reifegrad:** **Stufe 2,5 / 5** *(Pragmatisch-Modular mit akuten Sicherheits- und Grenzverletzungen)*

### Größte Risiken für den laufenden Produktivbetrieb
1. **Supabase RLS-Überexposition (P0):** Jede anonyme oder authentifizierte Person kann über die REST-API sämtliche `campaigns`-Zeilen inkl. komplettem `active_encounter_state` (DM-Notizen, Monster, Invite-Codes) sowie alle `profiles` (inkl. E-Mail-Adressen) auslesen.
2. **Unverifizierte Realtime-Payloads & Prototype Pollution (P0):** `SyncProtocol.applyObjectDiff()` schreibt Pfad-Keys ungeprüft in Zielobjekte (`__proto__`/`constructor` nicht geblockt), und `RealtimeSyncBridge` vertraut jedem Broadcast im Raum blind, ohne Absender-Rolle oder Schema zu validieren.
3. **Client-seitige Autorität & fehlende Concurrency-Kontrolle (P1):** Weder Optimistic Locking (`updated_at`/Version-Check) noch serverseitige Validierung existieren bei Cloud-Saves oder Invite-Joins.
4. **Regel- und Schicht-Erosion (P1/P2):** Business-Logik blutet in React-Komponenten (`PCCompactGrimoireView.tsx`, `PCContext.tsx`), `Rules` und `Models` importieren `CombatState`, 14 UI-Komponenten reißen das dokumentierte 450-Zeilen-Limit, und `1.530` `any`-Vorkommen unterlaufen TypeScript.

---

## 2. Soll-Ist-Abweichungen (Dokumentation vs. Code)

| Bereich | Soll-Vorgabe (Doku) | Ist-Zustand (Code) | Fundstelle |
| :--- | :--- | :--- | :--- |
| **UI-Dateigrößen-Budget** | `AGENT.md` §9.1 & `ARCHITECTURE.md` §2: *„100% of UI component files in `src/components/` are `<= 450 lines`“* | **14 Dateien** überschreiten 450 Zeilen (Spitze: `FeatsTabContent.tsx` 617 Z., `StrikeCardViews.tsx` 542 Z., `OffHandSlot.tsx` 523 Z.) | `src/components/player/wizard/FeatsTabContent.tsx`, `src/components/player/offense/slots/StrikeCardViews.tsx` u. a. |
| **State-Zugriff** | `AGENT.md` §6: *„`js/state/state-core.js` direkt importieren — immer `js/state.js`“* | **8 Module** außerhalb `js/state/` importieren `state-core.js` direkt | `CombatEngineContext.tsx:14`, `CampaignService.ts:14`, `CharacterService.ts:13`, `RealtimeSyncBridge.ts:8`, `SyncProtocol.js:11` u. a. |
| **Schichten-Unidirektionalität** | `AGENT.md` §2: *„`UI → State → Models ← Rules` / NIEMALS: `Rules → State`, keine D&D-Regeln in `Models`“* | `AttackEngine.js` (Rules) importiert `CombatState`; `CombatantModifiers.js` (Models) importiert `CombatState`; 9 Model-Helper importieren `js/rules/` | `js/rules/AttackEngine.js:12`, `js/models/helpers/modifiers/CombatantModifiers.js:17`, `js/models/helpers/classes/*.js` |
| **Keine Regeln in UI** | `AGENT.md` §6: *„D&D-Rechenlogik direkt in UI-Dateien — immer Rule-Engine verwenden“* | Zauber-DC-Berechnung & Caster-Attribut-Auflösung laufen direkt im UI (`PCCompactGrimoireView`, `GrimoireLevelGroup`, `PrintPage4`, Feature-Cards) | `src/components/player/spells/PCCompactGrimoireView.tsx:98-117`, `GrimoireLevelGroup.tsx:142` |
| **HTML-Sanitization** | `docs/ARCHITECTURE.md` §4 nennt *„DOMPurify XSS sanitization via `sanitizeHtml()`“* | `dompurify` ist **nicht** installiert (`package.json`); `sanitizeHtml` ist ein eigener Regex-Filter; Legacy-Vanilla-Dialoge nutzen ungefiltertes `innerHTML` | `package.json`, `src/utils/sanitize.ts:15-59`, `js/ui/components/dialogs.js:86` |
| **Datenbank-DDL** | `docs/supabase/schema.sql` dokumentiert RLS & Trigger | Es fehlen `CREATE TABLE`-, `FOREIGN KEY`- und `CREATE INDEX`-Definitionen komplett im Repo | `docs/supabase/schema.sql` (`[VERIFIZIERUNG NÖTIG]` in Live-DB) |
| **Testabdeckung** | `ARCHITECTURE.md` §4 beschreibt Tests für Storage & Sync | `Tests/` hat 76 Node-Tests, `src/__tests__/` 8 UI-Tests — `SupabaseStorageAdapter.ts`, `CampaignService.ts` und `RealtimeManager.ts` haben **keine** dedizierten Unit-/Integrationstests | `Tests/`, `src/__tests__/` |

### Anhang: Die 14 UI-Komponenten über dem 450-Zeilen-Budget
- `src/components/player/wizard/FeatsTabContent.tsx` (617 Zeilen)
- `src/components/player/offense/slots/StrikeCardViews.tsx` (542 Zeilen)
- `src/components/player/offense/slots/OffHandSlot.tsx` (523 Zeilen)
- `src/components/player/offense/PCOffenseTab.tsx` (514 Zeilen)
- `src/components/player/features/registry/classes/phbCoreMartial.ts` (514 Zeilen)
- `src/components/player/spells/grimoire/SpellLibraryList.tsx` (506 Zeilen)
- `src/components/player/features/PCFeaturesTab.tsx` (496 Zeilen)
- `src/components/player/wizard/levelConfig/LevelHeaderAndStats.tsx` (491 Zeilen)
- `src/components/player/armory/ArmoryTab.tsx` (486 Zeilen)
- `src/components/dialogs/modals/FavoredEnemyDialog.tsx` (471 Zeilen)
- `src/components/player/CharacterWizardDialog.tsx` (461 Zeilen)
- `src/components/dm/DMStashTab.tsx` (457 Zeilen)
- `src/components/player/wizard/Step3LevelConfig.tsx` (454 Zeilen)
- `src/components/player/spells/PCSpellCompendium.tsx` (454 Zeilen)

---

## 3. Kritisches Risikoregister (Schwachstellen & Regellücken)

### 🔴 P0 — Sofortiger Handlungsbedarf (Sicherheit / Datenverlust)

#### **[P0-01] Überpermissive RLS-Policies auf `campaigns` und `profiles`** *(Kategorie: Supabase / RLS)*
- **Betroffene Dateien / Tabellen:** `docs/supabase/schema.sql:81-83` (`profiles_select_all`), `docs/supabase/schema.sql:122-124` (`campaigns_select_all`)
- **Problem & Szenario:** `campaigns_select_all` erlaubt `anon` und `authenticated` mit `USING (true)` ein uneingeschränktes `SELECT *` auf `public.campaigns`. Jeder Nutzer mit dem öffentlichen `VITE_SUPABASE_ANON_KEY` (im Client-Bundle enthalten) kann per einfachem REST-Call (`GET /rest/v1/campaigns?select=*`) alle Kampagnen, `invite_code`s und das komplette JSON-Feld `active_encounter_state` (inkl. Monster, versteckter DM-Notizen, Spielerdaten) aller DMs weltweit auslesen. Analog exponiert `profiles_select_all` (`USING (true)`) die `email`-Adressen aller registrierten Nutzer an jeden eingeloggten User.
- **Produktions-Risiko:** Vollständiger Vertraulichkeitsverlust (Data Leak) aller Kampagnen-Inhalte und Nutzer-E-Mail-Adressen; unbefugtes Beitreten zu privaten Tischen über ausgelesene `invite_code`s.

#### **[P0-02] Prototype Pollution & fehlende Absender-Autorisierung in `SyncProtocol` / `RealtimeSyncBridge`** *(Kategorie: Security / Realtime Sync)*
- **Betroffene Dateien / Tabellen:** `js/network/SyncProtocol.js:117-131` (`applyObjectDiff`), `js/network/SyncProtocol.js:300-515` (`applyIncomingDelta`), `src/services/network/RealtimeSyncBridge.ts:32-86`
- **Problem & Szenario:**
  1. `applyObjectDiff(target, diff)` iteriert über beliebige Pfad-Segmente (`path.split('.')`) und weist `curr[part] = ...` bzw. `curr[lastKey] = ...` ohne Blocklist für `__proto__`, `constructor` oder `prototype` zu.
  2. `RealtimeSyncBridge` und `applyIncomingDelta` prüfen nicht, ob der Absender (`envelope.senderId`) tatsächlich der DM/Host der Kampagne ist. Jeder Spieler im Channel `campaign:<inviteCode>` kann ein `diff`-Event mit `type: 'state_diff'`, `hp_change`, `item_gift` oder `dm_message` senden (oder auf dem Client des DMs `pc_diff` für fremde Combatant-IDs injizieren).
- **Produktions-Risiko:** Manipulation des gesamten Encounter-States und fremder Spielercharaktere im laufenden Spiel; Prototype Pollution bis hin zu Client-Crashes oder DOM-Manipulation.

#### **[P0-03] Regex-basierte HTML-Sanitization statt echtem DOM-Parser** *(Kategorie: Security / XSS)*
- **Betroffene Dateien / Tabellen:** `src/utils/sanitize.ts:15-59`, `src/components/dialogs/modals/CustomAlertModal.tsx:45`, `CustomConfirmModal.tsx:32`, `CustomPromptModal.tsx:37`, `PrestigeClassFeaturesCard.tsx:134`, `js/ui/components/dialogs.js:86`
- **Problem & Szenario:** Entgegen der Architektur-Doku wird nicht DOMPurify verwendet, sondern eine eigene Regex-Kette (`sanitizeHtml`). Regex-Sanitizer sind bekannt anfällig für verschachtelte/malformierte Tags, HTML-Entities in Attributen (z. B. `style` oder `href` auf `<span>`/`<div>`) und Parser-Differenzen im Browser. Wenn ein DM-Broadcast (`dm_message`), ein importiertes JSON (`PCInventoryPackage` / `importPC`) oder ein Item-Name in `showCustomAlert` gerendert wird, landet unzureichend bereinigtes HTML in `dangerouslySetInnerHTML`.
- **Produktions-Risiko:** Stored/Reflected XSS über geteilte Charakter-JSONs, Loadout-Pakete oder Multiplayer-Nachrichten im selben Kampagnen-Channel.

---

### 🟠 P1 — Hoch (Datenintegrität, Race Conditions, Business-Regellücken)

#### **[P1-01] Fehlendes Optimistic Locking bei Cloud-Saves (Silent Lost Updates)** *(Kategorie: Supabase / Datenintegrität)*
- **Betroffene Dateien / Tabellen:** `src/services/storage/SupabaseStorageAdapter.ts:270-280` (`campaigns.update`), `SupabaseStorageAdapter.ts:333-346` (`characters.update`), `SupabaseStorageAdapter.ts:494-508` (`characters.upsert`)
- **Problem & Szenario:** Alle Cloud-Schreiboperationen führen ein blindes `UPDATE` / `UPSERT` ohne Prüfung auf `updated_at` oder eine `version`-Spalte aus. Öffnet ein Spieler oder DM die App auf zwei Geräten (z. B. Laptop + iPad) oder in zwei Tabs, überschreibt der verzögerte 800ms-Debounce-Flush des einen Geräts stillschweigend die aktuelleren Änderungen des anderen Geräts.
- **Produktions-Risiko:** Unbemerkter Verlust von HP-, Spell-Slot- oder Encounter-Änderungen im Live-Spielbetrieb.

#### **[P1-02] Auto-Bind-Fallback in `SupabaseStorageAdapter.performCloudSave` kann falsche Kampagne überschreiben** *(Kategorie: Datenintegrität / DM-Persistenz)*
- **Betroffene Dateien / Tabellen:** `src/services/storage/SupabaseStorageAdapter.ts:239-268`
- **Problem & Szenario:** Ist `this.activeCampaignId` im DM-Modus `null`, sucht `performCloudSave` zunächst nach Kampagnen mit gleichem Namen und fällt dann (Z. 255-266) auf die **zuletzt aktualisierte aktive Kampagne** des DMs zurück (`order('updated_at', { ascending: false }).limit(1)`). Bei einem Reset, Cache-Verlust oder Start eines neuen Encounters ohne gesetzte ID wird der aktuelle State in eine völlig andere Kampagne geschrieben.
- **Produktions-Risiko:** Überschreiben fremder/alter Kampagnen-Encounters eines DMs durch einen Default- oder leeren Encounter.

#### **[P1-03] Auth-Initialisierung erzeugt Race Condition beim App-Start** *(Kategorie: React-State / Lifecycle)*
- **Betroffene Dateien / Tabellen:** `src/context/AuthContext.tsx:85-110`
- **Problem & Szenario:** `useEffect` ruft `supabase.auth.getSession()` auf und registriert gleichzeitig `supabase.auth.onAuthStateChange(...)`. Beim initialen Mount feuert Supabase v2 `INITIAL_SESSION` über `onAuthStateChange` nahezu zeitgleich zur `getSession()`-Promise. Beide Zweige rufen `storageService.initializeForUser(...)` (welches jedes Mal eine neue `SupabaseStorageAdapter`-Instanz erstellt und alte Timer/Pending-Saves auf die vorherige Instanz flusht) sowie `characterService.autoLoadRecentCharacter()` parallel auf.
- **Produktions-Risiko:** Doppelte Adapter-Instanziierung, konkurrierende Cloud-Loads und potenzielles Überschreiben des aktiven Charakters kurz nach App-Start.

#### **[P1-04] Unbegrenzter & ungeprüfter JSON-Import (`PCInventoryPackage` & `importPC`)** *(Kategorie: Security / Datenintegrität)*
- **Betroffene Dateien / Tabellen:** `js/state/pc/equipment/PCInventoryPackage.js:140-160`, `js/state/StorageManager.js:89-145`
- **Problem & Szenario:** `parseInventoryPackage` prüft nur `typeof data === 'object' && !Array.isArray(data)`. Es gibt keine Größenbegrenzung (DoS durch Multi-MB-JSONs oder tausende Items), kein Schema-Limit für numerische Werte (`enhancement: 999999`, `NaN`-Injektion) und keine Bereinigung von `__proto__`-Keys. Zudem existiert im gesamten Persistence-Layer **kein `schemaVersion`-Feld und keine Migrations-Pipeline** für ältere `character_data`-JSONs.
- **Produktions-Risiko:** Client-Freeze bei großen Imports, korrupte Stat-Berechnungen (`NaN`-Kaskaden) und Breaking Changes bei künftigen Datenmodell-Anpassungen.

#### **[P1-05] Offene D&D 3.5e Business-Regellücken (Bestätigt aus Backlog & Code)** *(Kategorie: Domain-Rules)*
- **Betroffene Dateien / Tabellen:**
  1. `src/components/player/spells/PCCompactGrimoireView.tsx:98-117` & `GrimoireLevelGroup.tsx:142` (Multiclass Spell-DC Attribut-Hijack: erste Caster-Klasse überschreibt alle anderen; `spell_focus` / `greater_spell_focus` fehlen in der DC-Formel).
  2. `js/rules/classes/PaladinRules.js:61-66` & `src/components/player/features/registry/cumulativeFeatures.ts:139-155` (Paladin löscht `Turn Undead` aktiv bei Level < 4, obwohl `shadowbane_inquisitor`-Stufen nach RAW stacken müssen).
  3. `js/rules/classes/BattleTricksterRules.js:18-20` & `src/components/player/wizard/helpers.feats.ts` (*Tricky Fighting* startet ab Level 2 statt RAW 3; Stufe-2-Bonus-Feat und kostenlose Bonus-Tricks mit `{ isBonus: true }` fehlen).
- **Produktions-Risiko:** Falsche Save-DCs im Kampf, gelöschte Tagesfähigkeiten bei Multiclass-Inquisitoren und falsche Skill-/Feat-Budgets im Level-Up.

#### **[P1-06] Fehlerhafte `APP_STORAGE_KEYS` in `ErrorBoundary` & stille `catch {}`-Blöcke** *(Kategorie: Resilienz / Observability)*
- **Betroffene Dateien / Tabellen:** `src/components/ErrorBoundary.tsx:4-8`, `src/services/storage/SupabaseStorageAdapter.ts:72,97,171,294,461`, `LocalStorageAdapter.ts:192,274`, `CharacterService.ts:114`, `js/state/state-core.js:68,87,134`
- **Problem & Szenario:** `ErrorBoundary.handleReset()` löscht nur 3 Keys (`dd_combatsheet_state`, `dd_active_character_id`, `dd_active_campaign_id`), lässt aber `dd_local_pc_id`, `dd_cloud_cache_*`, `dnd_active_char_*` und `dnd_active_camp_*` stehen — ein Crash-Reset kann dadurch einen korrupten PC-Pointer konservieren. Zusätzlich schlucken 11 leere `catch {}`-Blöcke `localStorage`-Fehler (z. B. `QuotaExceededError` im Safari Private Mode) ohne Telemetrie oder Nutzerhinweis.
- **Produktions-Risiko:** Unaufklärbare „hängende“ Crash-Loops nach Reset und stiller Datenverlust bei vollem `localStorage`.

---

### 🟡 P2 — Mittel (Architektur, Performance, React-State, Datenbank-Design)

#### **[P2-01] `useCombatState` rehydriert bei jedem Event den gesamten Encounter via `Object.create`** *(Kategorie: React-State / Performance)*
- **Betroffene Dateien / Tabellen:** `src/hooks/useCombatState.ts:39-127, 174-192`
- **Problem & Szenario:** Statt `useSyncExternalStore` mit selektiven Slices baut `createSnapshot()` bei *jedem* `state_changed`- oder `pc_changed`-Event alle `combatants` komplett neu auf (`Object.create` + `Object.assign` für jeden Combatant, alle `Stat`-, `Weapon`-, `Armor`- und `Item`-Objekte). Zudem konsumiert jede Komponente, die `useCombatState()` aufruft, eine eigene State-Kopie.
- **Produktions-Risiko:** Unnötige GC-Last und spürbare UI-Verzögerungen auf Mobilgeräten/iPads bei großen Encountern oder schnellen HP-/Buff-Änderungen.

#### **[P2-02] Fehlende Cleanup-/StrictMode-Absicherung in `CombatEngineContext` & Seiteneffekte in `PCContext`** *(Kategorie: React-State / DDD)*
- **Betroffene Dateien / Tabellen:** `src/context/CombatEngineContext.tsx:51-98, 128-134`, `src/context/PCContext.tsx:18-98`
- **Problem & Szenario:**
  1. `CombatEngineContext` ruft `realtimeManager.joinCampaign(...)` beim Bootstrap auf, trennt den Channel beim Unmount im Cleanup aber nicht. Die Context-Value-Funktionen `getState: () => getState()` werden bei jedem Render neu allokiert.
  2. `PCContext` führt in `useEffect` automatische Domain-Migrationen (`CombatState.updatePCBatch` für Cantrips und `prestigeSpellLinks`) aus — State-Mutationen gehören in den Persistence-/Hydration-Layer (`StorageManager`), nicht in einen React-UI-Context.
- **Produktions-Risiko:** Doppelte Join-Versuche bei Remounts und unerwartete Re-Render-/Sync-Kaskaden beim Öffnen eines Charakters.

#### **[P2-03] Fehlende DB-Indizes und schwere `SELECT *`-Listenqueries** *(Kategorie: Supabase / Performance)*
- **Betroffene Dateien / Tabellen:** `docs/supabase/schema.sql`, `src/services/campaign/CampaignService.ts:273-278`, `src/services/storage/SupabaseStorageAdapter.ts:241-262, 541-546, 666-672`
- **Problem & Szenario:** Im Repository fehlen jegliche `CREATE INDEX`-Migrationen. Häufige Abfragen filtern auf `characters(user_id, is_active, updated_at)`, `campaigns(dm_user_id, is_active, updated_at)` sowie `campaigns(invite_code, is_active)`. `[VERIFIZIERUNG NÖTIG]` in der Live-Supabase-Instanz über `pg_indexes`, ob diese Indizes manuell im Dashboard angelegt wurden. Zudem laden `SupabaseStorageAdapter.listCharacters()` (Z. 543) und `listCampaigns()` (Z. 668) `SELECT *` inklusive der kompletten JSON-Blobs (`character_data`, `active_encounter_state`), nur um Name/HP/Runde für Listenansichten anzuzeigen.
- **Produktions-Risiko:** Steigende Latenz und hoher Egress-Traffic beim Laden der Charakter- und Kampagnen-Roster mit wachsendem Datenvolumen.

#### **[P2-04] `pdf-parse` als Runtime-Dependency in `package.json` & fehlende Vitest-Gate in CI** *(Kategorie: Vite-Build / CI-CD)*
- **Betroffene Dateien / Tabellen:** `package.json:15`, `.github/workflows/ci.yml:27`, `.github/workflows/deploy.yml:31`
- **Problem & Szenario:** `pdf-parse` (ein Node-only-Paket aus den historischen Extraktionsskripten in `scratch/archive/`) steht in `dependencies` statt `devDependencies`. Außerdem führen weder `ci.yml` noch `deploy.yml` `npm run test:ui` (Vitest-Komponententests) aus — es laufen nur die Node-Tests.
- **Produktions-Risiko:** Aufgeblähter `node_modules`-Install in CI; UI-Regressionen in React-Komponenten werden vor dem GitHub-Pages-Deployment nicht automatisch gestoppt.

#### **[P2-05] Ungetestete Infrastruktur-Services (Realtime & Cloud-Storage)** *(Kategorie: Testing / Resilienz)*
- **Betroffene Dateien / Tabellen:** `src/services/storage/SupabaseStorageAdapter.ts`, `src/services/campaign/CampaignService.ts`, `src/services/network/RealtimeManager.ts`
- **Problem & Szenario:** Während die D&D-Regel-Engine stark getestet ist (76 Node-Tests), existieren für den gesamten Cloud-Adapter, die Kampagnen-Orchestrierung und den WebSocket-Manager keine isolierten Unit-/Mock-Tests.
- **Produktions-Risiko:** Hohes Regressionsrisiko bei Änderungen an Retry-, Debounce-, Echo- oder Reconnect-Logik.

---

### 🟢 P3 — Refactoring / Clean Code (DDD-Grenzen, Tech Debt)

#### **[P3-01] Verletzung der Schichtenarchitektur (`Rules → State`, `Models → Rules/State`, UI-Direct-Imports)** *(Kategorie: DDD)*
- **Betroffene Dateien / Tabellen:** `js/rules/AttackEngine.js:12`, `js/models/helpers/modifiers/CombatantModifiers.js:17`, 9 Dateien in `js/models/helpers/**/*.js`, sowie 8 Dateien mit direktem Import von `js/state/state-core.js`
- **Problem & Szenario:** Zirkuläre/umgekehrte Abhängigkeiten brechen die dokumentierte `UI → State → Models ← Rules`-Regel auf (`AttackEngine` und `CombatantModifiers` greifen direkt auf `CombatState` zu; `js/network/SyncProtocol.js` und `js/state/` koppeln wechselseitig).
- **Produktions-Risiko:** Erschwerte Testbarkeit und hohe Kopplung bei Änderungen an State-Strukturen.

#### **[P3-02] `Combatant.js` God-Object & duplizierte Regel-Logik in UI/Services** *(Kategorie: DDD)*
- **Betroffene Dateien / Tabellen:** `js/models/Combatant.js` (560 Z., 31 Methoden), `src/components/player/spells/PCCompactGrimoireView.tsx:98`, `src/components/player/print/pages/PrintPage4SpellsCompanion.tsx:63`, `src/components/player/attributeHelper.ts:12` vs. `js/rules/RulesMath.js`
- **Problem & Szenario:** `Combatant` bündelt Persistenz-Aliase, Equipment, Zauber, Skills und Klassenfeatures. Regeln wie `getAblMod` oder Spell-DCs existieren mehrfach in `js/rules/` und `src/components/`.
- **Produktions-Risiko:** Regelabweichungen zwischen UI-Anzeige (z. B. Print-Folio / Grimoire) und Kampfberechnung.

#### **[P3-03] 14 UI-Komponenten über dem 450-Zeilen-Budget & 1.530 `any`-Typen** *(Kategorie: Clean Code / TypeScript)*
- **Betroffene Dateien / Tabellen:** `src/components/player/wizard/FeatsTabContent.tsx` (617 Z.), `StrikeCardViews.tsx` (542 Z.), `OffHandSlot.tsx` (523 Z.), `PCOffenseTab.tsx` (514 Z.) u. a.; `src/` gesamt (`1.530` `any`-Vorkommen)
- **Problem & Szenario:** Erschwert Wartbarkeit und unterläuft die statische Typprüfung trotz `tsc --noEmit` Exit 0.
- **Produktions-Risiko:** Laufzeit-Typfehler (`undefined is not a function`) bei ungetesteten UI-Pfaden.

#### **[P3-04] Zweisprachige Altlasten im Datenmodell (`99` Stat-Aliase, `1.518` `nameDe`/`nameEn`-Felder)** *(Kategorie: DDD / Tech Debt)*
- **Betroffene Dateien / Tabellen:** `js/models/Combatant.js:92-119` (`baseZa`/`baseFort`, `baseWil`/`baseWill`, `baseBw`/`baseSpeed`), `js/data/feats/**/*.js`, `data/spells-*.json`
- **Problem & Szenario:** Doppelte Properties erfordern an vielen Stellen defensive Sync-/Hydrierungs-Aliase (wie `STAT_FIELDS` in `useCombatState.ts:24-30`).
- **Produktions-Risiko:** Aufgeblähte Payloads und erhöhte Fehleranfälligkeit bei zukünftigen Datenmodell-Erweiterungen.

---

## 4. Schrittweiser, produktionssicherer Sanierungsplan (Roadmap)

Alle Maßnahmen sind **ohne Downtime**, **abwärtskompatibel** und **inkrementell** umsetzbar.

### Phase 1: Quick Wins & Sicherheits-Härtung (Zero-Risk, sofort umsetzbar)
1. **Supabase RLS-Policies härten (SQL-Migration ohne App-Downtime):**
   - `profiles`: `profiles_select_all` einschränken auf `id = auth.uid()` (oder eine `public_profiles`-View ohne `email`-Spalte für Kampagnen-Mitglieder bereitstellen).
   - `campaigns`: `campaigns_select_all` (`USING (true)`) ersetzen durch `dm_user_id = auth.uid() OR EXISTS (SELECT 1 FROM campaign_members WHERE campaign_id = id AND user_id = auth.uid())`. Für den Join per Invite-Code eine **`SECURITY DEFINER` RPC `lookup_campaign_by_invite(code text)`** bereitstellen, die ausschließlich `{ id, name }` zurückgibt — **niemals** `active_encounter_state`.
   - *Rollback:* Alte Policy-Definition per SQL-Skript wiederherstellen; alte Clients funktionieren weiter, sobald `CampaignService.joinCampaignByCode` auf die RPC (mit Fallback) umgestellt ist.
2. **Prototype-Pollution-Schutz in `SyncProtocol.applyObjectDiff` & `PCInventoryPackage`:**
   - Guard für `__proto__`, `constructor`, `prototype` in `applyObjectDiff()` und rekursiven JSON-Importer einbauen.
3. **Echte HTML-Sanitization (`dompurify`):**
   - `dompurify` installieren und `src/utils/sanitize.ts` darauf umstellen (Signatur `sanitizeHtml(dirty)` bleibt 100 % identisch).
4. **`ErrorBoundary` Storage-Reset vervollständigen & CI-Gate erweitern:**
   - `APP_STORAGE_KEYS` um `dd_local_pc_id` und Prefix-Cleanup (`dd_cloud_cache_`, `dnd_active_`) ergänzen; `npm run test:ui` in `.github/workflows/ci.yml` und `deploy.yml` aktivieren; `pdf-parse` aus `dependencies` entfernen.
5. **Offene D&D-Regelbugs (#1.1, #1.2, #1.3 aus `Planned_Features.md`) fixen:**
   - `PaladinRules.js` (Inquisitor-Stacking), `BattleTricksterRules.js` (Stufe 3), `helpers.feats.ts` (Stufe-2-Slot), `PCCompactGrimoireView.tsx` (klassenspezifische Spell-DC + *Spell Focus*) inkl. Unit-Tests.

### Phase 2: Stabilisierung & Regeldurchsetzung
1. **Realtime-Autorisierung & Payload-Validierung:**
   - Host-Prüfung in `RealtimeSyncBridge` / `SyncProtocol` über verifizierte Presence-Rolle bzw. `dm_user_id` der Kampagne; `state_diff` nur vom Host akzeptieren, `pc_diff` nur für die eigene `characterId` des Senders.
   - `PCInventoryPackage` mit Größenlimit (z. B. 512 KB) und Werte-Clamping versehen.
2. **Optimistic Locking & sichere Roster-Queries in Supabase:**
   - Neue Spalte `version integer DEFAULT 1` (oder `updated_at`-Condition `.eq('updated_at', lastKnownUpdatedAt)`) in `characters` und `campaigns` per additiver Migration hinzufügen. Bei Konflikt: Sync-Status `'conflict'` melden statt still zu überschreiben.
   - `listCharacters()` / `listCampaigns()` auf schlanke Spalten-Selects umstellen (ohne volle JSON-Blobs) + `CREATE INDEX IF NOT EXISTS` in `docs/supabase/schema.sql` nachziehen.
   - Auto-Bind-Fallback auf fremde Kampagnen in `SupabaseStorageAdapter.performCloudSave` (Z. 255-266) entfernen.
3. **Auth-Race & `schemaVersion` bereinigen:**
   - `AuthContext.tsx` konsequent auf `onAuthStateChange` (inkl. `INITIAL_SESSION`) konsolidieren, damit `initializeForUser` genau einmal pro Auth-Wechsel läuft.
   - `schemaVersion: 1` bei jedem Export/Save schreiben und zentrale Migrations-Pipeline in `StorageManager.applyLoadedState()` einführen (damit lassen sich Cantrip-/Prestige-Migrationen aus `PCContext.tsx` sauber in den Hydration-Layer verlagern).
4. **Tests für Infrastruktur-Layer ergänzen:**
   - Mock-basierte Vitest-/Node-Suites für `SupabaseStorageAdapter`, `CampaignService` und `RealtimeManager` aufbauen.

### Phase 3: Strukturelles DDD-Refactoring (Strangler-Fig, inkrementell)
1. **Schichtgrenzen schrittweise schließen (ohne Breaking Changes):**
   - `AttackEngine.js` und `CombatantModifiers.js`: `allCombatants` als expliziten Parameter übergeben (wie in `AGENT.md` §6 bereits als Zielmuster beschrieben) und die direkten `CombatState`-Imports entfernen.
   - Direkte `state-core.js`-Imports in `src/` und `js/network/` schrittweise über saubere Fassaden-Exporte in `js/state.js` ablösen.
   - *Test-Gate & Rollback:* Jeder Modul-Schnitt wird durch `npm run typecheck && npm run test:all` abgesichert und pro Domain einzeln gemerged, sodass jeder Schritt isoliert per `git revert` zurückgerollt werden kann.
2. **React-State-Bridge entlasten (`useSyncExternalStore` + Selektoren):**
   - Neben dem bestehenden `useCombatState()` schrittweise selektive Hooks (`useActivePC()`, `useEncounterMeta()`) auf Basis von `useSyncExternalStore` einführen, um teure Komplett-Rehydrierungen pro Event zu eliminieren.
3. **UI-Modularisierung & Typensicherheit:**
   - Die 14 Komponenten > 450 Zeilen sukzessive aufteilen; `any` in `src/services/` und `src/types/combat.ts` zuerst durch strikte Interfaces ersetzen.
4. **Bilinguale Legacy-Felder abbauen:**
   - Über den neuen `schemaVersion`-Migrator in `StorageManager.js` alte JSONs beim Laden einmalig auf rein englische Keys (`baseFort`, `baseWill`, `baseSpeed`, `name`) normalisieren und danach schrittweise die 99 Alias-Referenzen und `nameDe`-Fallbacks entfernen.
