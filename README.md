### THE COMBATANT (`v7.0.0`) ###

The Combatant is a full-featured **Dungeons & Dragons 3.5e** Combat Companion and digital Character Sheet built on a **Tabletop-First** philosophy (exact formulas, modifiers, and DCs for real physical dice at the table), designed as an offline-capable PWA with optional Supabase cloud persistence and real-time table synchronization.

It started as a single `index.html` for me as a DM to track player stats and combat turn-order. After feedback from my players wanting a quick way to track buffs, spells, and equipment, it evolved into a comprehensive D&D 3.5e companion app.

Models used:
* Google Antigravity and IntelliJ as IDE
* Google Gemini Flash for concepts, UI work, minor fixes, and documentation
* Google Gemini Hydrogen for Analysis and debugging
* Claude Sonnet 4.6 for feature implementations
* Claude Opus for Architecture decisions, Networkimplementations and Databasework

## 📚 Documentation (Single Source of Truth)
- [AI Agent Guide (`AGENT.md`)](AGENT.md) — Core rules, feature-to-file index, state API, and architectural invariants
- [Roadmap & Open Issues (`Planned_Features.md`)](Planned_Features.md) — Open bugs/mechanics, planned refactorings, and feature backlog
- [Mobile Spell Flow (`docs/MOBILE_SPELL_FLOW.md`)](docs/MOBILE_SPELL_FLOW.md) — Intentional opt-in Mobile Spell Companion design and navigation flow
- [System Architecture & Developer Guide (`docs/ARCHITECTURE.md`)](docs/ARCHITECTURE.md) — 6-tier architecture, setup/commands, quality gates, and testing strategy
- [Changelog (`docs/CHANGELOG.md`)](docs/CHANGELOG.md) — Complete release notes and milestone history

---

## 🏰 Feature-Übersicht

**The Combatant** ist ein maßgeschneidertes, mobiles und offline-fähiges Begleit-Tool für **Dungeons & Dragons 3.5e**. Es kombiniert einen hochgradig automatisierten Charakterbogen mit einer Echtzeit-Kampf- und Spielleiter-Schnittstelle nach dem **Tabletop-First-Prinzip** (automatische Formel-, Modifikator- und DC-Berechnung für echtes physisches Würfeln am Spieltisch).

---

## 👤 1. Der digitale Charakterbogen (Player Sheet)
*Alles auf einen Blick – optimiert für die schnelle Nutzung am Spieltisch oder Tablet.*
* **Visueller HP-Fokus & Temp-HP:** Eine auffällige Lebenspunkte-Kugel (Diablo-Style) plus Header-Widget mit **Temporary Hit Points (Temp-HP)** nach D&D 3.5e RAW (nicht stapelbar, Absorption vor echtem Schaden, unveränderte Max-HP).
* **12-Slot Paperdoll & Magische Gegenstände (MIC):** Vollständiges Ausrüstungssystem mit täglichen Aufladungen und automatischem *New Day Reset*.
* **Automatische Abwehrwerte:** Rüstungsklasse (AC) und Rettungswürfe (Fortitude, Reflex, Will) berechnen sich vollautomatisch inklusive korrekter Stacking-Regeln (z. B. Dodge- und Circumstance-Boni verschiedener Quellen addieren sich, gleiche Modifikatortypen nicht).
* **Automatisierter Fertigkeiten-Planer:** Klassenfertigkeiten, Ränge, Rassenboni und Attributsboni werden live berechnet – inklusive automatischer Berücksichtigung von **Fertigkeitensynergien** und **Skill Tricks**.
* **Tabellengetriebene Talent-Prüfung:** Integrierte Voraussetzungs-Validierung für Talente (Feats) über PHB, PHB II, Complete Adventurer und Complete Scoundrel hinweg.

---

## ⚔️ 2. Dynamisches Kampfsystem (Offense & Loadout)
*Schluss mit dem ständigen Nachrechnen bei komplexen Angriffsrunden.*
* **3-Slot ARPG Tactical Loadout:** Symmetrische Slots für Main Hand, Off-Hand (Waffe oder Schild inkl. *Animated Shields* & *Shield Bash*) und Class Ability Strikes (*Sneak & Sudden Strike*, *Smite Evil*, *Smite Corrupt*, *Breath Weapon*) — Körperrüstung wird direkt im 12-Slot Paperdoll verwaltet.
* **Angriffssequenz-Rechner:** Berechnet auf Knopfdruck vollständige Angriffsreihen (inkl. Iterativangriffen, Haste, Rapid Shot, Flurry of Blows) basierend auf BAB, Attributen und Talenten.
* **Zweiwaffenkampf, Doppelwaffen & Finesse:** Volle Unterstützung für Two-Weapon Fighting, Doppelwaffen und finessierbare Waffen (*Rapier*, *Whip*, *Spiked Chain*) mit exakter Power-Attack-Skalierung.
* **Natürliche Waffen:** Unterstützt Klauen, Bisse und andere natürliche Waffen mit korrekter Einteilung in Primär- und Sekundärangriffe.

---

## 🔮 3. Magie- & Zaubersystem (Spells & Slots)
*Volle Kontrolle über vorbereitete und spontane Zauber.*
* **Zauberbibliothek:** Integriertes D&D 3.5e Zauber-Kompendium (PHB, PHB II, Complete Adventurer, Complete Scoundrel) mit Volltextsuche, Schul-Spezialisierung sowie Multiclass-Zauber-SG inkl. *Spell Focus* / *Greater Spell Focus*.
* **Vorbereitung & Spontanes Wirken:** Unterstützung für vorbereitende Zauberer (Wizard, Cleric, Druid, Paladin, Ranger) und spontane Zauberer (Sorcerer, Bard, Duskblade, Assassin) inkl. RAW Zauberbuch-Caps und zweizeiligen `Grad X`-Filter-Pills (`verfügbar/max` Slots).
* **Metamagie-Assistent & Vorlagen:** Wende metamagische Talente direkt auf Zauberslots an und speichere tägliche Vorbereitungs-Templates.
* **Mobile Spell Companion (Opt-in):** Eigene Smartphone-Ansicht (`📱 Mobile View`) mit `Cast`, `Prepare`/`Slots`, `Spells`-Kompendium (`My Class` / `All Spells`), Vollbild-Detailseite und Browser-Back-Unterstützung.
* **Alchemist Savant (`moe`) — Reagents & Brew System:** Exklusiv für die Prestigeklasse *Alchemist Savant* (*Magic of Eberron* S. 53–57, ohne *Infusions*) stehen ein dedupliziertes **Reagenzien-Inventar** (`🧪 Reagents` mit 28 teuren D&D-3.5e-Komponenten/Foki, Cast-Time-Prüfung & Undo-Erstattung) sowie ein **Brew-System** (*Potions*, *Spellvials*, *Alchemical Mixtures*, *Universal Potions* als echte nutzbare `pc.items`) bereit. Druckbares Spieler-Handout: [`docs/Alchemist_Savant_Handout.pdf`](docs/Alchemist_Savant_Handout.pdf).

---

## 🐾 4. Klassenfeatures, Begleiter & Level-Up
*Maßgeschneiderte Mechaniken für jede Klasse und kontinuierliche Charakter-Entwicklung.*
* **Geführter Charakter- & Level-Up-Assistent:** Mehrstufiger Wizard für Charaktererstellung und Stufenaufstieg inkl. Attributssteigerungen, Fertigkeiten, Talenten, ACFs, Prestigeklassen und Zauberauswahl.
* **Spezial-Ressourcen & Stances:** Tracking von täglichen Ladungen und aktiven Stances (*Barbarian Rage*, *Bardic Music*, *Dragon Shaman Auras*, *Favored Enemy*, *Turn Undead*, *Smite*).
* **Tierbegleiter, Vertraute & Wild Shape:** Eigene 2-Spalten-Dashboards für Animal Companions und Familiars sowie 1-Klick Wild-Shape-Transformation für Druiden nach D&D 3.5e RAW.

---

## 📄 5. Druckbarer D&D 3.5e Charakterbogen (A4 / PDF Export)
*Klassisches Pen & Paper Feeling für den Spieltisch.*
* **Authentisches 4-Seiten A4 Folio:** Auf Knopfdruck aus dem System-Menü druckfertig aufbereitet (Kampf/Verteidigung, 45-Fertigkeiten-Matrix & Features, Ausrüstung/Rüstkammer, Zauberbuch & Begleiter-Bogen).

---

## 🔗 6. Live-Spielrunde, DM-Screen & Loot Vault
*Nahtloses Zusammenspiel am Tisch.*
* **Echtzeit-Synchronisation (Supabase Realtime):** Beitritt per Invite-Code mit <30ms Latenz, Live-Teilnehmerliste (*Live Table*), automatischem Reconnect, strikter Charakter-Isolation und Local-First Fallback.
* **Party-Auren & Buff-Sharing:** Teile Zauber und Buffs gezielt mit einzelnen Verbündeten oder per **1-Klick Party Aura (`✦`)** mit der gesamten Gruppe — inklusive sofortiger Live-Aktualisierung von AC/Saves und Empfänger-Badges auf dem DM-Screen.
* **DM-Screen, Encounter Builder, Event Log & Loot Vault:** Initiative-Tracker, Live-Übersicht aller Kämpfer, **Encounter Builder & CR/XP-Rechner** (DMG-Tabellen, Monster-Presets & Custom-Monster), kombinierter **Konzentrations-Tracker & Combat Event Log**, **Inventar-Pakete (`.json` Import/Export)** sowie ein **DM Stash & Loot Vault** mit 1-Klick-Item-Vergabe und animierter Schatztruhen-Enthüllung (`LootRevealModal`).
* **WebRTC Table Audio Broadcast (DM-Musikstream):** Werbe- und spoilerfreies Peer-to-Peer-Streaming eines DM-Browser-Tabs (Opus 128 kbps Stereo) an alle verbundenen Spieler am Live-Tisch — inkl. DM-Gain, 1-Klick **Duck 25 %**, Live-VU-Meter, nahtlosem Tab-Wechsel und strengem Supabase Feature-Flag-Gating (`profiles.can_stream_audio`). *(PC → Desktop/Laptop verifiziert; Mobile-Audio-Feinschliff in Arbeit, siehe `Planned_Features.md` §1.2).*

---

## 🛠️ Tech Stack & Entwicklung

* **Frontend:** React 19, TypeScript, Vite 6, Vanilla-JS Rules/Models Core (`UI → State → Models ← Rules`)
* **Backend / Sync:** Supabase Auth, PostgreSQL (`Local-First` + 800ms Debounce + Optimistic Locking) & Supabase Realtime Channels

```bash
npm install          # Abhängigkeiten installieren
npm run dev          # Lokaler Dev-Server
npm run typecheck    # TypeScript-Prüfung (tsc --noEmit)
npm run test:all     # Node BDD-Tests + Vitest UI/Sync-Tests
npm run build        # Production Build + Service Worker Update
```
