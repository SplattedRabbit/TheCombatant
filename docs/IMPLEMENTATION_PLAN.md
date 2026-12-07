# Implementierungsplan: Sicherheits- & Datenintegritäts-Härtung (1 A – 1 D)

> **Branch:** `refactoring` (Basis: `main` @ `a8cc3c2`)  
> **Bezug:** [AUDIT_REPORT.md](file:///c:/Users/styles/PRIVATE/TheCombatant/TheCombatant/docs/AUDIT_REPORT.md) (`P0-01`, `P0-02`, `P0-03`, `P1-01`, `P1-02`)  
> **Ziel:** Abwärtskompatible, produktionssichere Schließung aller kritischen RLS-, Sync-, XSS- und Cloud-Persistence-Lücken ohne Downtime.

---

## Übersicht & Rollout-Reihenfolge

| Block | Umfang | Risiko / Downtime | Status |
| :--- | :--- | :--- | :--- |
| **Block 1** | **1 B** (`SyncProtocol` Prototype-Pollution & Sender-Autorisierung) + **1 C** (`dompurify` & Vanilla-`innerHTML`-Fix) | Lokal & per Unit-Tests verifizierbar, 0 % Downtime | ✅ Erledigt (`d524774`) |
| **Block 2** | **1 D** (DM-Auto-Bind-Fallback entfernen + Optimistic Locking via `updated_at` + Konflikt-UI) | Abwärtskompatibel, keine DB-Schema-Änderung nötig | ✅ Erledigt (`d524774`) |
| **Block 3** | **1 A** (Supabase RLS-Härtung für `profiles` & `campaigns` + `lookup_campaign_by_invite` RPC) | 2-stufiges SQL-Rollout für nahtlosen Übergang | ✅ Erledigt (SQL + `d524774`) |

---

## Block 1: Client- & Realtime-Härtung (`1 B` + `1 C`)

### 1 B.1 — Prototype-Pollution-Guard in `SyncProtocol.js`
- **Datei:** [SyncProtocol.js](file:///c:/Users/styles/PRIVATE/TheCombatant/TheCombatant/js/network/SyncProtocol.js#L117-L165)
- **Änderungen:**
  1. Konstante `const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);` und `const MAX_DIFF_DEPTH = 12;` definieren.
  2. Hilfsfunktion `isSafeDiffPath(parts)` einführen: Lehnt Pfade ab, wenn `parts.length === 0 || parts.length > MAX_DIFF_DEPTH` oder ein Segment in `FORBIDDEN_KEYS` enthalten ist.
  3. In `applyObjectDiff(target, diff)`:
     - Unsichere Pfade mit `continue` (plus `console.warn`) überspringen.
     - Statt `!(part in curr)` konsequent `!Object.prototype.hasOwnProperty.call(curr, part)` verwenden, um geerbte Prototype-Properties nicht als vorhandene Zielobjekte zu behandeln.

### 1 B.2 — Absender- & Rollen-Autorisierung im Realtime-Sync
- **Dateien:**
  - [RealtimeManager.ts](file:///c:/Users/styles/PRIVATE/TheCombatant/TheCombatant/src/services/network/RealtimeManager.ts#L173-L220)
  - [RealtimeSyncBridge.ts](file:///c:/Users/styles/PRIVATE/TheCombatant/TheCombatant/src/services/network/RealtimeSyncBridge.ts#L32-L86)
  - [SyncProtocol.js](file:///c:/Users/styles/PRIVATE/TheCombatant/TheCombatant/js/network/SyncProtocol.js#L300-L515)
- **Änderungen:**
  1. **Rollen-Tracking in `RealtimeManager.ts`:**
     - `private presenceRoles = new Map<string, 'host' | 'player'>();` pflegen und in `handlePresenceSync` sowie `leaveCampaign` aktualisieren/leeren.
     - Öffentliche Methode `getSenderRole(senderId: string): 'host' | 'player' | null` bereitstellen.
  2. **Sender-Metadaten durchreichen (`RealtimeSyncBridge.ts`):**
     - Bei `diff`-Events `{ senderId: envelope.senderId, senderRole: realtimeManager.getSenderRole(envelope.senderId) }` an `applyIncomingDelta(packet, role, meta)` übergeben.
     - Bei `turn_change` prüfen, ob `getSenderRole(envelope.senderId) === 'host'` (sofern Presence-Rollen bekannt sind).
  3. **Autorisierungs-Check in `SyncProtocol.applyIncomingDelta`:**
     - **Host-only-Pakete auf Client-Seite** (`state_diff`, `hp_change`, `dm_message`, `item_gift`, `full_sync_response`): Ablehnen, falls `meta?.senderRole === 'player'` (oder falls ein Presence-Host existiert und `meta?.senderRole !== 'host'`).
     - **Spieler-Pakete auf Host-Seite** (`pc_diff`, `update_pc`): Ownership-Map `pcOwnerById` (`combatantId -> senderId`) beim ersten Join/Sync binden, sodass ein anderer Spieler keinen fremden Combatant überschreiben kann.
- **Verifikation:**
  - Erweiterung von [sync_protocol_entity_and_merge.test.js](file:///c:/Users/styles/PRIVATE/TheCombatant/TheCombatant/Tests/sync_protocol_entity_and_merge.test.js) um:
    - Prototype-Pollution-Test (`{ '__proto__.polluted': true, 'constructor.prototype.x': 1 }`).
    - Ablehnung von `state_diff` / `item_gift` durch `senderRole: 'player'`.

---

### 1 C.1 — Echte HTML-Sanitization mit `DOMPurify`
- **Dateien:**
  - [package.json](file:///c:/Users/styles/PRIVATE/TheCombatant/TheCombatant/package.json)
  - [sanitize.ts](file:///c:/Users/styles/PRIVATE/TheCombatant/TheCombatant/src/utils/sanitize.ts)
- **Änderungen:**
  1. `npm install dompurify` und `npm install -D @types/dompurify` ausführen.
  2. `sanitizeHtml()` in `src/utils/sanitize.ts` auf `DOMPurify.sanitize(...)` umstellen:
     - `ALLOWED_TAGS`: `['b', 'strong', 'i', 'em', 'u', 'br', 'p', 'span', 'div', 'ul', 'ol', 'li', 'hr', 'small', 'code', 'pre']`
     - `ALLOWED_ATTR`: `['class', 'style', 'title']`, `ALLOW_DATA_ATTR: false`
     - Bestehende Plain-Text-Newline-Logik (`!html.includes('<') && html.includes('\n')` → `<br />`) unverändert beibehalten.

### 1 C.2 — Vanilla-`innerHTML`-Fallbacks bereinigen
- **Dateien:**
  - [dialogs.js](file:///c:/Users/styles/PRIVATE/TheCombatant/TheCombatant/js/ui/components/dialogs.js#L86)
  - [BaseDialogs.js](file:///c:/Users/styles/PRIVATE/TheCombatant/TheCombatant/js/ui/dialogs/BaseDialogs.js#L29-L72)
- **Änderungen:**
  1. In `dialogs.js` (Zeile 86): `<input class="pc-prompt-input"/>` ohne `${value}` rendern und `if (input) input.value = value || '';` setzen.
  2. In `BaseDialogs.js` (Zeilen 29–34 & 67–72): Statisches HTML-Gerüst ohne `${text}` / `${item?.name}` setzen und Texte sicher über `overlay.querySelector('.message-text').textContent = text` bzw. `.textContent = item?.name || 'Gegenstand'` zuweisen.
- **Verifikation:** `npm run typecheck` + `npm run test:ui` (`Modals.test.tsx`).

---

## Block 2: Cloud-Save-Sicherheit & Optimistic Locking (`1 D`)

### 1 D.1 — Gefährlichen DM-Auto-Bind-Fallback entfernen
- **Datei:** [SupabaseStorageAdapter.ts](file:///c:/Users/styles/PRIVATE/TheCombatant/TheCombatant/src/services/storage/SupabaseStorageAdapter.ts#L239-L268)
- **Änderungen:**
  1. Den blinden Fallback auf die zuletzt aktualisierte Kampagne (`recentCamp`, Zeilen 254–267) **ersatzlos entfernen**.
  2. Nur noch explizit über `this.activeCampaignId` (oder optional exakte Übereinstimmung mit `encounterName`, falls gewollt — empfohlen: strikt `this.activeCampaignId`) speichern; fehlt diese, mit `logger.warn` überspringen.

### 1 D.2 — Optimistic Locking via `updated_at` & Konflikt-Status
- **Dateien:**
  - [IStorageAdapter.ts](file:///c:/Users/styles/PRIVATE/TheCombatant/TheCombatant/src/services/storage/IStorageAdapter.ts#L11)
  - [SupabaseStorageAdapter.ts](file:///c:/Users/styles/PRIVATE/TheCombatant/TheCombatant/src/services/storage/SupabaseStorageAdapter.ts)
  - [SyncIndicator.tsx](file:///c:/Users/styles/PRIVATE/TheCombatant/TheCombatant/src/components/shared/SyncIndicator.tsx)
- **Änderungen:**
  1. `SyncStatus` in `IStorageAdapter.ts` um `'conflict'` erweitern:
     `export type SyncStatus = 'idle' | 'saving' | 'saved' | 'error' | 'conflict';`
  2. In `SupabaseStorageAdapter.ts`:
     - `private knownUpdatedAt = new Map<string, string>();` (Key: `'char:<id>'` / `'camp:<id>'`).
     - Beim Laden (`loadState`, `loadCharacter`, `loadCampaign`) `updated_at` mit abfragen (`select('character_data, updated_at')` / `select('active_encounter_state, updated_at')`) und in `knownUpdatedAt` ablegen.
     - Bei Updates (`performCloudSave`, `saveCharacter`, `saveCampaign`):
       - Falls `knownUpdatedAt.has(key)`, `.eq('updated_at', knownUpdatedAt.get(key)!)` an das `.update(...)` hängen und `.select('updated_at').maybeSingle()` auswerten.
       - Ist `error === null && data === null`, liegt ein **Concurrent-Write-Konflikt** vor → `this.notify('conflict')` feuern und Save nicht still wiederholen.
       - Bei Erfolg neuen `data.updated_at`-Wert in `knownUpdatedAt` speichern.
  3. In `SyncIndicator.tsx`:
     - Zustand `'conflict'` visuell als `⚠️ Sync Conflict` darstellen und bei Klick eine klare Entscheidung anbieten (*Cloud-Stand neu laden* vs. *Lokal erzwingen*).
- **Verifikation:** Neue Unit-Tests mit Mock-Supabase-Client für `SupabaseStorageAdapter` (Erfolg, Konflikt-Erkennung bei abweichendem `updated_at`, fehlende `activeCampaignId`).

---

## Block 3: Supabase RLS-Policies & Invite-RPC (`1 A`)

> **Wichtig (Zero-Downtime-Reihenfolge):** Erst **Schritt 1 + 2** ausrollen, damit aktive Clients bereits über die RPC nach Invite-Codes suchen. Erst nach dem Frontend-Deployment **Schritt 3** im Supabase SQL Editor ausführen!

### 1 A — Schrittweise Datenbank-Härtung
- **Dateien:**
  - Neu: `docs/supabase/harden_rls.sql`
  - Aktualisiert: [schema.sql](file:///c:/Users/styles/PRIVATE/TheCombatant/TheCombatant/docs/supabase/schema.sql)
  - [database.types.ts](file:///c:/Users/styles/PRIVATE/TheCombatant/TheCombatant/src/services/supabase/database.types.ts)
  - [CampaignService.ts](file:///c:/Users/styles/PRIVATE/TheCombatant/TheCombatant/src/services/campaign/CampaignService.ts#L273-L285)
- **Schritt 1 (SQL — additiv & abwärtskompatibel):**
  1. `CREATE INDEX IF NOT EXISTS idx_campaigns_invite_lookup ON public.campaigns (invite_code, is_active);`
  2. `SECURITY DEFINER` RPC `public.lookup_campaign_by_invite(p_invite_code text)`:
     - Gibt ausschließlich `TABLE(id uuid, name text)` zurück (kein `active_encounter_state`, kein `dm_user_id`).
     - `GRANT EXECUTE ... TO anon, authenticated;`
  3. `SECURITY DEFINER` Hilfsfunktion `public.is_campaign_member(target_campaign_id uuid, target_user_id uuid)` für rekursionsfreie Policies.
  4. `profiles_select_all` (`USING (true)`) ersetzen durch `profiles_select_own` (`USING (id = auth.uid())`).
- **Schritt 2 (Client-Code):**
  1. `database.types.ts` um `Functions.lookup_campaign_by_invite` ergänzen.
  2. `CampaignService.joinCampaignByCode()` ruft `client.rpc('lookup_campaign_by_invite', { p_invite_code: cleanCode })` auf (mit temporärem Fallback auf `.from('campaigns')`, falls RPC in lokalen/älteren Umgebungen noch nicht eingespielt ist).
- **Schritt 3 (SQL — nach Deployment von Schritt 2):**
  1. `DROP POLICY IF EXISTS "campaigns_select_all" ON public.campaigns;`
  2. Neue Policy `campaigns_select_authorized`:
     ```sql
     CREATE POLICY "campaigns_select_authorized" ON public.campaigns
     FOR SELECT TO authenticated
     USING (
       dm_user_id = auth.uid()
       OR public.is_campaign_member(id, auth.uid())
     );
     ```
- **Rollback-Plan:**
  - SQL: Alte Policies (`campaigns_select_all` / `profiles_select_all`) per SQL-Skript jederzeit sofort wiederherstellbar.
  - Code: Jeder Block wird als eigener Commit auf `refactoring` umgesetzt und per `npm run typecheck && npm run test:all` verifiziert.
