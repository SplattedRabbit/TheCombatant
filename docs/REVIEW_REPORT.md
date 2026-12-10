# Systematisches Code-Review — The Combatant (`v7.0.0`)

**Datum:** 2026-12-10  
**Scope:** Vollständiges Read-Only-Review (keine Code-Änderungen vorgenommen)  
**Basis:** `package.json`, `tsconfig.json`, `vite.config.ts`, `src/`, `js/`, `docs/supabase/`, `Tests/`

---

## 0. Orientierung & Dominante Muster

- **Tech-Stack:** React 19 + TypeScript 5.8 (`strict: true`, Vite 6) als Presentation-/Service-Schicht (`src/`), kombiniert mit einem ungetypten Vanilla-JS-Core (`js/state/`, `js/models/`, `js/rules/`, `js/data/`). Backend/Sync über Supabase Auth, PostgreSQL (RLS) & Supabase Realtime sowie P2P WebRTC Audio (`src/services/audio/`).
- **Build & Tests:** Dual-Runner-Setup mit **498 Node-Tests** (`Tests/*.test.js`) und **95 Vitest-Tests** (`src/__tests__/*.test.ts(x)`), `tsc --noEmit` als Typecheck, Build inkl. `scratch/update_sw.js`. Ein Linter (ESLint/Prettier) existiert nicht.
- **Dominante Projektmuster:**
  - *State:* Zentrales Singleton `CombatState` (`js/state.js`), React-Anbindung via `useSyncExternalStore` (`useCombatState.ts`).
  - *Persistence:* `StorageService` → `IStorageAdapter` (`LocalStorageAdapter` / `SupabaseStorageAdapter`), letzterer mit `DebouncedSaveQueue` (800 ms) und Optimistic Locking (`updated_at`).
  - *Logging:* `src/utils/logger.ts` (schaltet `log`/`info`/`debug` in Production stumm), wird jedoch nicht durchgängig verwendet.
  - *UI/Styling:* Modals via `DialogContext` + `createPortal(..., document.body)`; Layout überwiegend über Inline-`style={{ ... }}`-Objekte in TSX statt CSS-Klassen.

---

## 1. Kurzfassung — Die wichtigsten Risiken

1. **HOCH — Schwache, vorhersagbare Invite-Codes + stiller Fallback in `CampaignService.joinCampaignByCode()`** (`src/services/campaign/CampaignService.ts:17-22, 295-363`, `src/services/storage/CampaignCloudRepo.ts:80`): Invite-Codes haben teils nur 90 mögliche Kombinationen (`QUEST-10`..`QUEST-99`) und bei Cloud-Fehlern/Tippfehlern wird stillschweigend ein lokaler Dummy-Join zurückgegeben.
2. **HOCH — Unpaginierte `listCampaigns()` / `listCharacters()` laden vollständige JSONB-Blobs** (`src/services/storage/CampaignCloudRepo.ts:122-135`, `src/services/storage/CharacterCloudRepo.ts:302-310`): Bei jeder Listenabfrage werden alle kompletten `active_encounter_state`- bzw. `character_data`-Payloads übertragen.
3. **HOCH — Massive `any`-Nutzung (`1.698×`) untergräbt `strict: true`** (`src/`): Typfehler an der Grenze zwischen Vanilla-JS-Core (`js/`) und React/Services werden vom Compiler durch `any` durchgewunken.
4. **MITTEL — Inkonsistente Fehlerbehandlung in Services** (`CampaignService.ts`, `SupabaseStorageAdapter.ts`): Methoden mischen `throw`, `return null`, `return []` und stillen Fallback ohne einheitliches Fehlerformat.
5. **MITTEL — Fehlender Linter (`ESLint`) & inkonsequentes Logging (`76×` `console.*`)**: Hook-Abhängigkeiten (`exhaustive-deps`) werden nicht geprüft, und `console.log`/`warn`/`error` umgeht `src/utils/logger.ts`.
6. **MITTEL — Code-Duplikation (ID-Generierung, `dd_local_pc_id`-Auflösung, Header-Popover-Logik)**: Typische Agenten-Artefakte über mehrere Dateien verteilt.
7. **MITTEL — Fehlende UI-Tests für jüngste Header-/Audio-UI-Komponenten** (`HeaderAudioButton.tsx`, `PCHeaderStatsWidget.tsx`, `CustomConfirmModal.tsx` Custom-Labels).

---

## 2. Funde nach Kategorie (A–H)

### A. Fehlerbehandlung

#### A1. Inkonsistente Fehlerverträge & stiller Fallback bei `joinCampaignByCode()`
- **Schweregrad:** HOCH
- **Datei & Zeilen:** `src/services/campaign/CampaignService.ts:314-363`, `src/services/storage/SupabaseStorageAdapter.ts:338-345`
- **Beschreibung:** `joinCampaignByCode()` fängt Cloud-Lookup- und Membership-Fehler mit `console.warn` ab und gibt am Ende immer ein synthetisches `CampaignMember`-Objekt zurück (auch bei falscher/nicht existierender `inviteCode`-Eingabe im Online-Modus). Im `catch`-Block auf Zeile 360–363 wird `null` zurückgegeben, während `createCampaign()` Exceptions wirft. `SupabaseStorageAdapter.listCharacters()` schluckt Fehler und gibt `[]` zurück (`341-344`).
- **Risiko:** Nutzer merken bei Tippfehlern im Invite-Code oder Supabase-Ausfällen nicht, dass sie in einem leeren/isolierten Channel landen statt in der Kampagne des DMs; Aufrufer können echte Fehler nicht von „leere Liste“ unterscheiden.
- **Empfohlene Lösung:** Expliziten Fehler-/Result-Typ (`{ ok, data, error }`) oder klares `throw` im Online-Modus einführen und Offline-Guest-Fallback nur bei fehlender Supabase-Konfiguration erlauben.
- **Sicherheit:** BESTÄTIGT

#### A2. `fetch()` ohne Timeout und Abbruch-Handling in `js/spells.js`
- **Schweregrad:** NIEDRIG
- **Datei & Zeilen:** `js/spells.js:12-24`
- **Beschreibung:** `CombatSpells.loadSpells()` nutzt `fetch()` ohne `AbortController`/Timeout.
- **Risiko:** Bei hängenden Netzwerkverbindungen blockiert das Promise unbegrenzt (wird allerdings durch `Promise.allSettled` pro Buch isoliert und auf `window`-Startup ausgeführt).
- **Empfohlene Lösung:** `AbortSignal.timeout(8000)` ergänzen.
- **Sicherheit:** BESTÄTIGT

*(Hinweis zu den 11 gefundenen leeren `catch {}`-Blöcken in `ErrorBoundary.tsx:55`, `CharacterCloudRepo.ts:37`, `CharacterService.ts:162`, `LocalStorageAdapter.ts:193,275`, `SupabaseStorageAdapter.ts:110,135`, `state-core.js:88,107,157`: Alle geprüft — sie kapseln ausschließlich `localStorage`-Zugriffe für SSR/Private-Browsing und sind kontextuell unkritisch.)*

---

### B. Sicherheit

#### B1. Schwache Entropie bei Invite-Codes (`Math.random()`, 90–900 Kombinationen)
- **Schweregrad:** HOCH
- **Datei & Zeilen:** `src/services/campaign/CampaignService.ts:17-22`, `src/services/storage/CampaignCloudRepo.ts:76-80`
- **Beschreibung:** `generateInviteCode()` erzeugt nur zweistellige Zufallszahlen (`10–99`) hinter dem Kampagnennamen-Präfix (`STRAHD-42`); der Fallback in `CampaignCloudRepo.ts:80` erzeugt nur `CAMP-100` bis `CAMP-999` via `Math.random()`.
- **Risiko:** In Kombination mit `lookup_campaign_by_invite` und `campaign_members`-Upsert (`CampaignService.ts:296-333`) sowie der RLS-Policy `is_campaign_member(id, auth.uid())` (`docs/supabase/harden_rls_step2_lockdown.sql:11-16`) lassen sich aktive Kampagnen-Codes leicht erraten oder enumerieren.
- **Empfohlene Lösung:** Kryptographisch zufällige Codes über `crypto.getRandomValues()` mit mindestens 6–8 alphanumerischen Zeichen (z. B. `ABCDEFGHJKLMNPQRSTUVWXYZ23456789`) generieren und Rate-Limiting / Server-RPC-Check prüfen.
- **Sicherheit:** BESTÄTIGT (Server-RPC `lookup_campaign_by_invite` selbst liegt in Supabase-SQL — genaue RPC-Implementierung in `schema.sql` ggf. separat gegenprüfen: ZU PRÜFEN).

#### B2. Legacy-HTML-Rendering über `innerHTML` in `js/ui/`-Fallbacks
- **Schweregrad:** NIEDRIG
- **Datei & Zeilen:** `js/ui/components/dialogs.js:31,55,93`, `js/ui/dialogs/BaseDialogs.js:36,74`, `js/ui/dialogs/PrepareSpellDialog.js:41`, `js/ui/components/player/PCBuffsDialog.js:47`
- **Beschreibung:** Die JSDOM-/Vanilla-Fallbacks setzen `overlay.innerHTML` per Template-String. In den geprüften Stellen (`BaseDialogs.js:38,76`, `dialogs.js:93`) wird `escapeHtml()` genutzt; in `PrepareSpellDialog.js:43` wird `spell.level` direkt interpoliert.
- **Risiko:** Im Produktiv-React-Betrieb greift `DialogContext` mit `DOMPurify` (`src/utils/sanitize.ts`, verifiziert). Falls die Fallback-Pfade jemals ohne Bridge ausgeführt werden, wäre unescapte Interpolation ein Risiko.
- **Empfohlene Lösung:** Auch Zahlen/Felder wie `spell.level` konsequent über `escapeHtml()` oder `textContent` setzen.
- **Sicherheit:** BESTÄTIGT

*(Positiv verifiziert: Keine hardcodierten Secrets oder Service-Role-Keys im Repo; `supabaseClient.ts:30` nutzt nur einen harmlosen Offline-Placeholder; `sanitizeHtml()` nutzt `DOMPurify` mit strikter Allowlist.)*

---

### C. Agenten-Artefakte

#### C1. Mehrfach duplizierte Hilfslogik (ID-Generierung & `localPCId`-Auflösung)
- **Schweregrad:** MITTEL
- **Datei & Zeilen:**
  - ID-Generierung via `Date.now() + Math.random().toString(36)`: `js/models/Armor.js:57`, `Weapon.js:63`, `Combatant.js:36`, `Item.js:27`, `model-core.js:8`, `SpellPreparation.js:15`, `SpellTemplateApplier.js:16`, `PCInventoryPackage.js:46`, `EncounterManager.js:27`, `PrepareSpellDialog.tsx:127`, `PCSpellbookTab.tsx:165`, `PCSpellsTab.tsx:119` (12+ Stellen, obwohl `src/utils/uuid.ts` existiert).
  - `dd_local_pc_id`-Lookup: `src/services/storage/CharacterCloudRepo.ts:32-55`, `src/services/character/CharacterService.ts:157-166`, `src/services/storage/LocalStorageAdapter.ts:189-200, 272-283`.
  - Popover-Alignment-Logik (`VIEWPORT_MARGIN`, `--app-scale`, `fitsRightAligned`): fast identisch in `TablePresenceBar.tsx:47-75`, `HeaderAudioButton.tsx:69-97` und `PCHeaderStatsWidget.tsx:36-62`.
- **Risiko:** Bugfixes oder Änderungen am Verhalten müssen an 3–12 Stellen nachgezogen werden und driften auseinander.
- **Empfohlene Lösung:** Gemeinsamen Hook `usePopoverPosition()` für die 3 Header-Popovers, gemeinsamen `generateId()`-Helper in `js/` und Wiederverwendung von `resolveLocalPC` in `LocalStorageAdapter` & `CharacterService`.
- **Sicherheit:** BESTÄTIGT

#### C2. Legacy-Deutsch in Vanilla-JS-Fallback-Dialogen
- **Schweregrad:** NIEDRIG
- **Datei & Zeilen:** `js/ui/components/dialogs.js:55,93`, `js/ui/dialogs/BaseDialogs.js:39,76-77`, `js/ui/dialogs/PrepareSpellDialog.js:45-46`
- **Beschreibung:** Trotz der dokumentierten 100 %-Englisch-Standardisierung enthalten die JSDOM-Fallback-Templates noch deutsche Strings (`"Ja"`, `"Nein"`, `"Speichern"`, `"Schließen"`, `"Wirken"`, `"Abbrechen"`).
- **Risiko:** Verwirrende Fallback-Ausgaben bei JSDOM-Tests oder falls ein Fallback ohne React-Bridge triggert.
- **Empfohlene Lösung:** Fallback-Strings auf Englisch angleichen.
- **Sicherheit:** BESTÄTIGT

*(Positiv verifiziert: Alle `TODO`/`PLACEHOLDER`-Treffer waren UI-`placeholder`-Attribute oder `isPlaceholder`-Print-Zeilen; keine toten Stubs im Produktivcode.)*

---

### D. Tests

#### D1. Fehlende RTL-Komponententests für neue Header- & Modal-UI
- **Schweregrad:** MITTEL
- **Datei & Zeilen:** `src/components/shared/HeaderAudioButton.tsx`, `src/components/player/header/PCHeaderStatsWidget.tsx`, `src/components/dialogs/modals/CustomConfirmModal.tsx:15-16`
- **Beschreibung:** `WebRTCAudio.test.ts` (9 Tests) prüft die Audio-Services, und `Modals.test.tsx` prüft nur die Standard-Buttons `Yes`/`No`. Für `HeaderAudioButton`, das neue Inline-Healthbar-Popover (`PCHeaderStatsWidget`) sowie benutzerdefinierte `confirmText`/`cancelText`-Labels in `CustomConfirmModal` existieren keine automatisierten UI-Tests.
- **Risiko:** Regressionen bei Popover-Positionierung, Auto-Invite-Verhalten oder Button-Texten werden erst manuell beim UAT bemerkt.
- **Empfohlene Lösung:** 2–3 gezielte RTL-Tests in `Modals.test.tsx` (custom `confirmText`/`cancelText`) und `PlayerSheet.test.tsx` / neuem Audio-UI-Test ergänzen.
- **Sicherheit:** BESTÄTIGT

*(Positiv verifiziert: 0 geskippte oder `.only`-Tests in `Tests/` und `src/__tests__/`.)*

---

### E. Logik und Daten

#### E1. Stale `useEffect`-Dependencies in `HeaderAudioButton.tsx`
- **Schweregrad:** NIEDRIG
- **Datei & Zeilen:** `src/components/shared/HeaderAudioButton.tsx:44-55`
- **Beschreibung:** Der `useEffect` zum Auto-Öffnen bei `invitePending` nutzt `[audio, audio?.role, audio?.client.isTableConnected, audio?.client.invitePending]`. Da `TableAudioContext` bei jedem Snapshot ein neues `value`-Objekt erzeugt, läuft der Effect bei jeder Audio-Statusänderung mit (wird aber durch `prevInviteRef` korrekt abgefedert).
- **Risiko:** Gering (funktional korrekt durch Ref-Guard), zeigt aber das Fehlen von `eslint-plugin-react-hooks`.
- **Empfohlene Lösung:** `setDockOpen` direkt destrukturieren und als stabile Dependency verwenden.
- **Sicherheit:** BESTÄTIGT

---

### F. Performance und Ressourcen

#### F1. Laden vollständiger JSONB-States in `listCampaigns()` und `listCharacters()` ohne Pagination
- **Schweregrad:** HOCH
- **Datei & Zeilen:** `src/services/storage/CampaignCloudRepo.ts:122-135`, `src/services/storage/CharacterCloudRepo.ts:302-310`
- **Beschreibung:** Beide Listenabfragen selektieren `active_encounter_state` bzw. `character_data` (die kompletten Kampagnen-/Charakter-JSONs inkl. Inventar, Zaubern und Combat-Log) für *alle* aktiven Datensätze des Nutzers ohne `.limit()`.
- **Risiko:** Mit wachsendem Roster oder großen Kampagnen steigen Ladezeit, Supabase-Egress und JSON-Parsing-Last beim Öffnen von Roster/Campaign-Manager unnötig stark an.
- **Empfohlene Lösung:** Für die Listenansicht nur Metadaten (`id`, `name`, `invite_code`, `updated_at`, `class_summary`, `level`) abfragen und den vollen State erst beim expliziten Laden nachziehen (oder `.limit()` + Pagination ergänzen).
- **Sicherheit:** BESTÄTIGT

*(Positiv verifiziert: `AudioContext.close()` in `WebRTCAudioHostService.ts:538`, `clearTimeout(this.reconnectTimer)` in `RealtimeManager.ts:153,305` und Event-Listener-Cleanups in den geprüften Header-Popovers sind vorhanden.)*

---

### G. Architektur

#### G1. `1.698×` `any`-Typisierungen in `src/`
- **Schweregrad:** HOCH
- **Datei & Zeilen:** Projektweit in `src/` (u. a. `Combatant`/`pc` in UI-Komponenten und Services)
- **Beschreibung:** Trotz `strict: true` in `tsconfig.json` wird an 1.698 Stellen `: any` oder `as any` verwendet.
- **Risiko:** Änderungen an Datenmodellen unter `js/models/` (z. B. Umbenennung von Feldern) werden beim Build von TypeScript nicht erkannt und führen erst zur Laufzeit zu Fehlern.
- **Empfohlene Lösung:** Schrittweise Einführung strikter Domain-Interfaces für `Combatant`, `Weapon`, `Armor`, `Item` und `EncounterState` an den Service-Grenzen.
- **Sicherheit:** BESTÄTIGT

#### G2. Übergroße Service-/Core-Module und 5 UI-Komponenten über dem 450-Zeilen-Limit
- **Schweregrad:** MITTEL
- **Datei & Zeilen:**
  - Services/Core (> 550 Zeilen): `WebRTCAudioHostService.ts` (766Z), `WebRTCAudioClientService.ts` (690Z), `RulesSpells.js` (684Z), `SyncProtocol.js` (635Z), `CharacterService.ts` (611Z), `RealtimeManager.ts` (596Z), `PCInventoryPackage.js` (580Z), `Combatant.js` (568Z), `LocalStorageAdapter.ts` (561Z).
  - UI-Komponenten (> 450Z): `FavoredEnemyDialog.tsx` (471Z), `CharacterWizardDialog.tsx` (469Z), `DMStashTab.tsx` (457Z), `PCSpellCompendium.tsx` (454Z), `Step3LevelConfig.tsx` (454Z).
- **Risiko:** Erschwerte Wartbarkeit, hohe kognitive Last bei Reviews und größere Merge-Konfliktfläche.
- **Empfohlene Lösung:** Die 5 UI-Komponenten wie in `Planned_Features.md` §2.3 geplant schrittweise splitten; bei größeren Services (z. B. `WebRTCAudioHostService` / `ClientService`) Signaling- und Media-Pipeline perspektivisch trennen.
- **Sicherheit:** BESTÄTIGT

#### G3. Starke Nutzung von Inline-Styles (`style={{ ... }}`) in React-Komponenten
- **Schweregrad:** NIEDRIG
- **Datei & Zeilen:** Projektweit in `src/components/` (u. a. `PCHeader.tsx`, `HeaderAudioButton.tsx`, `DMAudioControls.tsx`, `PlayerAudioControls.tsx`)
- **Beschreibung:** Layout- und Theme-Regeln stehen überwiegend direkt als Inline-Objekte im JSX statt in CSS-Klassen.
- **Risiko:** Erschwert einheitliches Theming, `:hover`/`:focus-visible`-Barrierefreiheit und responsive `@media`-Breakpoints.
- **Empfohlene Lösung:** Wiederkehrende Header-/Popover-Styles schrittweise in `css/layout.css` oder CSS-Module auslagern.
- **Sicherheit:** BESTÄTIGT

---

### H. Konfiguration und Betrieb

#### H1. Kein ESLint / Prettier & `76×` direkte `console.*`-Aufrufe statt `logger.ts`
- **Schweregrad:** MITTEL
- **Datei & Zeilen:** `package.json:5-14`, `src/` (76 direkte `console.log`/`warn`/`error`-Aufrufe neben `src/utils/logger.ts`)
- **Beschreibung:** Es existiert kein Linting-Script (`eslint`) in `package.json` und in `.github/workflows/ci.yml`; viele Services (`CampaignService.ts`, `LocalStorageAdapter.ts`, `RealtimeManager.ts`) loggen direkt über `console.*` statt über `logger`.
- **Risiko:** Debug-Logs landen ungefiltert in der Production-Konsole, und React-Hook-/Code-Style-Fehler fallen im CI nicht auf.
- **Empfohlene Lösung:** `eslint` (`@eslint/js`, `typescript-eslint`, `eslint-plugin-react-hooks`) im CI ergänzen und `console.*` schrittweise durch `logger` ersetzen.
- **Sicherheit:** BESTÄTIGT

---

## 3. Muster-Analyse (Systemische Themen)

1. **Typ-Grenze Vanilla JS ↔ TypeScript:** Der historische `js/`-Core ist die Hauptursache für die 1.698 `any`-Nutzungen und die doppelten ID-/PC-Lookup-Helfer. Ein schlankes Shared-Type-Paket (`src/types/core-*.d.ts` konsequent nutzen) und gemeinsame Helfer reduzieren diese Reibung deutlich.
2. **Inline-UI-Komponenten ohne gemeinsamen Popover-Hook:** Drei Header-Popovers (`TablePresenceBar`, `HeaderAudioButton`, `PCHeaderStatsWidget`) wiederholen exakt dieselbe Outside-Click- und Viewport-Alignment-Logik. Ein einziger `useAnchoredPopover`-Hook vereinheitlicht das Pattern.
3. **Fehler- und Logging-Disziplin:** `logger.ts` existiert, wird aber nur teilweise genutzt; ebenso fehlt ein einheitlicher Error-Contract in der Service-Schicht.

---

## 4. Nicht geprüfte Bereiche

- **Live-Supabase-Serverfunktionen & Trigger-SQL:** `docs/supabase/schema.sql` wurde nur punktuell geprüft; serverseitige PL/pgSQL-Funktionen (insb. `lookup_campaign_by_invite` und alle `RLS`-Policies im Detail) wurden nicht vollständig auditiert.
- **Einzelne D&D-3.5e-Regelberechnungen in `js/rules/` & `js/data/`:** Es wurde stichprobenartig und per Suche geprüft, nicht alle ~120 Regel-/Datendateien einzeln durchgelesen (Vertrauen stützt sich hier auf die 498 grünen Node-Tests).
- **Laufzeit-Manuelltests auf Mobilgeräten:** Bekanntes offenes Thema aus `Planned_Features.md` §1.2 (WebRTC Mobile Playback).
