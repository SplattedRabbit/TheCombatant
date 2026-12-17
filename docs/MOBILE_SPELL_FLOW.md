# Mobile Spell Companion — Konzept & UI-Entwurf

> **Branch:** `mobile_viewer`  
> **Status:** Konzept / Diskussionsgrundlage (noch keine Code-Änderungen)  
> **Zielgruppe:** Spieler*innen am physischen Spieltisch (primär **Cleric**, erweiterbar auf alle Prepared/Spontaneous Caster), die die App fast ausschließlich für ihr Zaubertracking nutzen.

---

## 1. Leitprinzipien & Scope

1. **Intentional statt automatisch:** Kein automatisches Umschalten per Viewport-Breite. Der Mobile-Modus wird **bewusst** per Button/Toggle aktiviert und gemerkt (`localStorage` oder Session-State) — Tablets und Desktops bleiben zu 100 % unberührt.
2. **Kein Umbau des bestehenden Sheets:** `PlayerSheet`, `PCCompactGrimoireView` und alle übrigen Tabs bleiben unverändert. Der Mobile Spell Companion ist eine eigenständige, schlanke Präsentationsschicht auf derselben State-/Regel-Engine.
3. **Minimaler Header — nur das Nötigste:** Keine HP-Bar, kein Table-Audio-Popout, kein Combat-HUD (alles andere wird am Tisch auf Papier getrackt). Der Header enthält ausschließlich:
   - Charaktername + Caster-Stufe
   - **`🌅 New Day`** (Rest / Reset)
   - **`🖥️ Full Sheet`** (Rückweg in die normale Ansicht)
4. **Cleric-First (D&D 3.5e RAW):**
   - Domain Spells (`isDomain: true`) klar als solche markiert und getrennt von regulären Slots gezählt.
   - Vorbereitete Zauber mit 1-Tap **`Cast`**, einfachem **Undo (`Restore`)** und sauberem **Prepare-Flow** inkl. Templates.
   - Optional: Schneller Cleric-Hinweis / Quick-Action für **Spontaneous Casting (*Cure* / *Inflict*)** auf vorbereiteten Non-Domain-Slots.
5. **Native Handy-Lesbarkeit:** Kein `zoom: 0.6` wie auf dem Desktop-Sheet (`--app-scale: 1`), sondern echte `14–16px`-Typografie, `44px+` Touch-Targets, einspaltiges Layout und `100vw` ohne horizontales Scrollen.

---

## 2. Einstieg & Navigation (Intentional Flow)

### Aktivierung
- **Im bestehenden `🔮 Spellbook`-Tab (`PCSpellsHeaderBar.tsx`):** Ein kompakter Button `📱 Mobile View` neben `New Day` (oder im Header).
- **Im `⚙️ System`-Menü (`PlayerSheet.tsx`):** Ebenfalls ein Eintrag `📱 Mobile Spell View` für schnellen Zugriff.
- **Persistenz:** Optionaler `localStorage`-Key (`dd_mobile_spell_mode = '1'`), damit die Spielerin beim nächsten Öffnen auf dem Handy direkt wieder im Mobile-Flow landet — mit jederzeit sichtbarem **`Full Sheet`**-Button oben rechts als 1-Tap-Ausstieg.

---

## 3. UI-Vorzeichnung (375 px Smartphone-Screen)

Das Interface besteht aus **3 festen Bereichen**:
1. **Kompakter Top-Header** (~48 px, sticky)
2. **Scrollbarer Hauptbereich** (1-spaltig, Karten-Layout)
3. **Feste Bottom-Navigation** (~52 px, im Daumenbereich: `⚡ Cast` | `📝 Prepare` | `📚 Spells`)

### Ansicht 1: `⚡ Cast` (Standardansicht beim Öffnen — 90 % Tisch-Usecase)

```text
+---------------------------------------------+
| Aeloria · Cleric 7     [🌅 Rest] [🖥️ Full]  |  <- Sticky Header (48px)
+---------------------------------------------+
| [All] [L0 4/4] [L1 3/5] [L2 2/4] [L3 2/3] > |  <- Wischbare Level-Pills
+---------------------------------------------+
| 🔍 Search prepared spells...                |  <- Kompakte Suche
+---------------------------------------------+
|                                             |
|  LEVEL 1 · Save DC 15 · Slots: 3/5          |  <- Level-Section Header
|                                             |
|  +---------------------------------------+  |
|  | Bless                       [ Cast ]  |  |  <- Touch-Card (~58px)
|  | Enchantment · 1 Std · 50 ft.          |  |     Tap auf Text -> RAW Details
|  +---------------------------------------+  |
|  +---------------------------------------+  |
|  | Shield of Faith             [ Cast ]  |  |
|  | Abjuration · 1 Std · Touch            |  |
|  +---------------------------------------+  |
|  +---------------------------------------+  |
|  | ✦ Cure Light Wounds  (Domain) [Cast]  |  |  <- Domain-Badge (roter Akzent)
|  | Conjuration · Healing · Touch         |  |
|  +---------------------------------------+  |
|                                             |
|  ▸ Spent (2): Command, Protection from Evil |  <- Eingeklappt (Tap -> Restore)
|                                             |
|  LEVEL 2 · Save DC 16 · Slots: 2/4          |
|  +---------------------------------------+  |
|  | Hold Person (Will DC 16)    [ Cast ]  |  |
|  | Enchantment · 1 Std · Medium          |  |
|  +---------------------------------------+  |
|                                             |
+---------------------------------------------+
|   [ ⚡ Cast ]   [ 📝 Prepare ]  [ 📚 Spells ]|  <- Bottom-Nav (52px)
+---------------------------------------------+
```

**Interaktionen in `⚡ Cast`:**
- **Tap auf `[ Cast ]`:** Führt `castPreparedSpell(pc, prep.id)` aus (markiert Zauber als `isUsed = true`, zählt Slot hoch, zeigt bei Buffs `showCastSuccessDialog` bzw. kompakte Cast-Bestätigung).
- **Tap auf die Karte (Name/Details):** Öffnet `showSpellDetailsDialog(sp, key, pc)` mit voller RAW-Beschreibung (Casting Time, Range, Duration, Saving Throw, SR, Text) im mobil-skalierten Dialog.
- **Tap auf `Spent (N)`:** Klappt die bereits gewirkten Zauber des Grades aus; pro Eintrag gibt es einen **`↺ Restore`**-Button (`restorePreparedSpell`), falls man sich vertippt hat.
- **Optional (Cleric-Feature):** Ein kompakter Button/Link `🩹 Spontaneous Cure` (oder `Inflict` je nach Gesinnung) pro Grad > 0, der einen regulären, noch ungenutzten Slot in den passenden *Cure*-Zauber umwandelt.

---

### Ansicht 2: `📝 Prepare` (Morgendliche Vorbereitung & Slots)

```text
+---------------------------------------------+
| Aeloria · Cleric 7     [🌅 Rest] [🖥️ Full]  |
+---------------------------------------------+
| Templates: [ Dungeon v ] [ Save ] [ Apply ] |  <- Schnelle Template-Leiste
+---------------------------------------------+
|                                             |
|  LEVEL 1 · 3 / 5 Prepared (+1 Domain)       |
|  +---------------------------------------+  |
|  | ✓ Bless                           [✕] |  |  <- [✕] = Unprepare
|  +---------------------------------------+  |
|  +---------------------------------------+  |
|  | ✓ Shield of Faith                 [✕] |  |
|  +---------------------------------------+  |
|  +---------------------------------------+  |
|  | ✦ Cure Light Wounds (Domain)      [✕] |  |
|  +---------------------------------------+  |
|  +---------------------------------------+  |
|  | + Prepare Level 1 Spell (2 left)      |  |  <- Voller Touch-Button
|  +---------------------------------------+  |
|                                             |
|  LEVEL 2 · 2 / 4 Prepared (+1 Domain)       |
|  +---------------------------------------+  |
|  | + Prepare Level 2 Spell (2 left)      |  |
|  +---------------------------------------+  |
|                                             |
+---------------------------------------------+
|   [ ⚡ Cast ]   [ 📝 Prepare ]  [ 📚 Spells ]|
+---------------------------------------------+
```

**Interaktionen in `📝 Prepare`:**
- **Tap auf `+ Prepare Level X Spell`:** Öffnet den bestehenden `openPrepareSlotDialog(pc, lvl, ...)` (oder bei Bedarf eine mobile-freundliche Vollbild-Auswahlliste).
- **Tap auf `[✕]`:** Entfernt die Vorbereitung (`unprepareSpell`), damit der Slot wieder frei wird.
- **Templates:** Lädt/speichert `pc.spellTemplates` mit 1 Tap (besonders praktisch für Clerics mit wiederkehrender Standard-Vorbereitung).

---

### Ansicht 3: `📚 Spells` (Nachschlagen & Zauberbuch/Compendium)

```text
+---------------------------------------------+
| Aeloria · Cleric 7     [🌅 Rest] [🖥️ Full]  |
+---------------------------------------------+
| 🔍 Search all Cleric spells...              |
| [All] [L0] [L1] [L2] [L3] [L4] ...          |
+---------------------------------------------+
|                                             |
|  +---------------------------------------+  |
|  | Aid  (L2 · Enchantment)        [ + ]  |  |  <- Tap = Details, [+] = Prepare/Add
|  | +1 morale atk/saves vs fear, 1d8+CL   |  |
|  +---------------------------------------+  |
|  +---------------------------------------+  |
|  | Spiritual Weapon (L2 · Evocation) [+] |  |
|  | Magic force weapon attacks at range   |  |
|  +---------------------------------------+  |
|                                             |
+---------------------------------------------+
|   [ ⚡ Cast ]   [ 📝 Prepare ]  [ 📚 Spells ]|
+---------------------------------------------+
```

*(Hinweis für Cleric/Druid/Paladin/Ranger: Da göttliche Caster ihre gesamte Klassenliste kennen und kein Wizard-Spellbook brauchen, kann `📚 Spells` direkt die gefilterte Klassen-/Domain-Liste durchsuchbar machen — und bei Wizards/Sorcerers/Bards wie gewohnt `learnedSpells` + Compendium bedienen.)*

---

## 4. Technische Architektur & Implementierungsdetails

### 4.1 Kein Regel-Duplikat — 100 % Wiederverwendung
Alle Berechnungen und State-Mutationen kommen aus den bestehenden Modulen:
- **State & Context:** `usePC()` (`src/context/PCContext.tsx`), `CombatState` (`@core/state.js`)
- **Aktionen:** `castPreparedSpell`, `restorePreparedSpell`, `castSpontaneousSpell`, `unprepareSpell`, `openPrepareSlotDialog`, `handleSlotBubbleToggle` aus `src/components/player/spells/grimoire/grimoireActions.ts`
- **New-Day-Reset:** Die Reset-Logik inkl. Cleric-Domain-Re-Injection aus `PCSpellsTab.tsx` wird in eine kleine gemeinsame Hilfsfunktion (z. B. `performNewDaySpellReset` in `grimoireActions.ts`) extrahiert, damit Desktop und Mobile exakt identisch arbeiten.
- **D&D 3.5e Regeln:** `getSpellSaveDC`, `getEffectiveCasterLevel`, `getMaxSpellLevel`, `getDomain`, `getPCDomains`, `SpellSlotCalculator`, `findSpell`.

### 4.2 Neue Komponentenstruktur (`src/components/mobile/`)
Alle UI-Komponenten bleiben weit unter dem 450-Zeilen-Limit (`AGENT.md` §9.1):
- `src/components/mobile/MobileSpellView.tsx` (~120 Z.) — Root-Container (Header, Tab-Switch, Bottom-Nav)
- `src/components/mobile/MobileCastTab.tsx` (~180 Z.) — Level-Pills, Suchfeld, `MobileSpellCard`-Liste & Spent-Accordion
- `src/components/mobile/MobileSpellCard.tsx` (~90 Z.) — Touch-optimierte Karte (Name, Schule, DC, Casting Time/Range, Domain-Badge, Cast-Button)
- `src/components/mobile/MobilePrepareTab.tsx` (~160 Z.) — Template-Bar, vorbereitete Slots & `+ Prepare`-Buttons (plus Spontaneous-Fallback, falls nötig)
- `src/components/mobile/MobileSpellCompendiumTab.tsx` (~140 Z.) — Schnelle Suche & Detailansicht für die Klassen-/Compendium-Liste
- `css/mobile.css` — Isolierte Styles für `.mobile-spell-shell`, Sticky-Header, Bottom-Nav, Touch-Targets (`min-height: 44px`, `touch-action: manipulation`) sowie Mobile-Dialog-Anpassungen (`max-width: calc(100vw - 24px)`).

### 4.3 Skalierungs- & Entry-Point-Integration
1. **`src/App.tsx`:**
   - Hält einen State `isMobileSpellMode` (initialisiert aus `localStorage.getItem('dd_mobile_spell_mode') === '1'`).
   - Wenn `isMobileSpellMode && role === 'player' && activePC`:
     - `--app-scale` wird auf `'1.0'` fixiert (kein Herunterzoomen auf `0.6`).
     - Statt `<PlayerSheet pc={activePC} />` wird `<MobileSpellView pc={activePC} onExitMobile={() => ...} />` gerendert.
   - Die bestehende Realtime-Sync-Brücke (`RealtimeSyncBridge`) und Storage-Schicht laufen im Hintergrund unverändert weiter (falls die Spielerin doch mal in einer Online-Session ist, synct alles automatisch).
2. **`src/components/player/spells/PCSpellsHeaderBar.tsx` & `PlayerSheet.tsx`:**
   - Bekommen jeweils einen unaufdringlichen Trigger (`📱 Mobile View`), um den Modus bewusst zu starten.
3. **Bestehende Portal-Dialogs (`css/popups.css` / `DialogOverlay.tsx`):**
   - Wenn `body.mobile-spell-mode` gesetzt ist (oder unter `@media (max-width: 640px)`), erhalten `.custom-alert-box`, `.custom-scroll-box` und `.parchment-border` `width: calc(100vw - 24px); max-width: 480px; font-size: 14px;` und `zoom: 1`, sodass Spell-Details und Prepare-Dialoge auf dem Smartphone sauber ohne Randabschneidung lesbar sind.

---

## 5. Offene Detailfragen vor Start der Umsetzung

1. **Englische UI-Texte:** Gemäß `AGENT.md` bleiben alle Buttons und Labels auf Englisch (`Cast`, `Prepare`, `Spells`, `New Day`, `Full Sheet`, `Domain`) — passt das für deine Spielerin?
2. **Cleric Spontaneous *Cure* / *Inflict*:** Soll in der `⚡ Cast`-Ansicht eine kleine 1-Tap-Hilfe für *Spontaneous Cure/Inflict* rein, oder reicht das normale Abhaken der vorbereiteten Zauber + *Cure* vorbereiten?
3. **Start-Verhalten ohne Login / mit Login:** Wenn sie die App auf dem Handy im Browser öffnet (mit gemerktem `dd_mobile_spell_mode = '1'`), soll nach dem Charakter-Laden direkt `MobileSpellView` erscheinen, bis sie auf `Full Sheet` tippt?
