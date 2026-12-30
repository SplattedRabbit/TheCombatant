# Changelog

All notable changes to **The Combatant** are documented in this file.
The project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added (Magic of Eberron, Alchemist Savant, Reagents Inventory & Brew System)
- **Rulebook `moe` & Prestige Class *Alchemist Savant* (`f5944f5`, `bca9891`):**
  - Registered `moe` (*Magic of Eberron*) as its own selectable rulebook in `js/rules/sourceRegistry.js`, `RulebookSelectionModal.tsx`, and `RulebookQuickPicker.tsx` (`All Books (6)`).
  - Added *Alchemist Savant* (`alchemist_savant`, MoE pp. 53–57) exclusively — without *Infusions*, *Alchemist's Frost/Spark*, or other Eberron-only content — using the official MoE p. 57 adaptation `Skill Focus (Craft)` (strictly validated via `featOptions` in `classValidation.js`).
  - Added optional backwards-compatible `specialty?: string` on `Craft` (`pc.skills.craft.specialty`) across Character Sheet, Creation Wizard (with target PrC guidance), and Level-Up Wizard.
  - Added `js/data/prestigeClasses-moe.js` and `src/components/player/features/registry/prestige/moePrestige.ts` with all 5 class features fully documented (*Efficient Alchemy*, *Poison Use*, *Brew Spellvial*, *Create Alchemical Mixture*, *Brew Universal Potion*).
- **Alchemist Savant Reagents Inventory & Brew System (`feat/alchemist-component-inventory`, `7878f81`):**
  - Added canonical deduplicated catalog `js/data/reagents-data.js` (28 expensive D&D 3.5e material components & foci covering 32 verified spell keys).
  - Added strictly Alchemist-Savant-only `🧪 Reagents` tab (`AlchemistComponentsPanel.tsx`) as a 3rd tab next to `Compendium` (Desktop) and 4th tab in the single-row Mobile bottom navigation (`MobileSpellView.tsx`, `css/mobile.css`).
  - Added cast-time-only reagent check & consumption (`consumeSpellReagents()` in `js/rules/alchemistComponentRules.js` + `grimoireActions.ts`), blocking casts with missing components (preventing `onBack()` on Mobile), leaving reusable foci untouched, and refunding `consumedReagentIds` on Undo (`restorePreparedSpell()`).
  - Added `BrewItemModal.tsx` & `js/rules/alchemistBrewRules.js` to brew Potions, Spellvials (150%), Alchemical Mixtures, and Universal Potions directly as usable `Item`s in `pc.items` (with `Item.category` persistence for Daily-Reset protection and 1,000 gp *Efficient Alchemy* warning).
  - Added demo character *Janmari Flaskweaver* (Wizard 5 / Alchemist Savant 4) and printable 3-page player handout `docs/Alchemist_Savant_Handout.pdf` (rules-focused, Milestone-XP callout, blank tabletop tables).

### Changed & Fixed (Clean Cut, Review Cleanup, Zero ESLint Warnings & Android Audio)
- **Clean Cut Refactor & Zero-Warning QA (`9c5acac`, `b402aeb`, `a2116b8`, `99ddf28`):**
  - Centralized entity ID generation in `js/models/idUtils.js` (`generateEntityId`) across domain/spell/inventory modules and reused `generateUUID()` in `PCSpellbookTab.tsx` and `PrepareSpellDialog.tsx`.
  - Consolidated `localPCId` resolution across `CharacterService.ts`, `CharacterCloudRepo.ts`, and `LocalStorageAdapter.ts`.
  - Routed direct `console.*` calls across 19 `src/` files through `src/utils/logger.ts`.
  - Added `AbortSignal.timeout(8000)` to spell book fetching in `js/spells.js`.
  - Fixed all 14 `react-hooks/exhaustive-deps` ESLint warnings (`npm run lint`: 0 errors, 0 warnings).
  - Split all 6 remaining UI components over 450 lines into focused helpers/subcomponents (`wizardFeatFilter.ts`, `FavoredEnemyFooter.tsx`, `DMStashModals.tsx`, `useLevelConfigSync.ts`, `CompendiumSpellRow.tsx`, `GrimoireSearchInput.tsx`); every `.tsx` file in `src/components/` is now `<= 450` lines.
  - Closed all 8 finished local branches, 2 remote branches, and `refactor/review-cleanup` (only `main` and `stable/7.0.0` remain).
- **WebRTC Audio Android Playback Hardening (`b8d85d0`, `abe4730`, `edffd57`):**
  - Unlocked playback on an empty `MediaStream` directly inside the join tap, added incoming tracks without swapping `srcObject`, switched Android to plain `<audio>`, unmuted on volume slider drag, kept `<audio>` active when `AudioContext` is suspended, and added watchdog + event log diagnostics (`WebRTCAudio.test.ts`: 13/13).

### Added (Intentional Mobile Spell Companion)
- **Mobile Spell Companion (`src/components/mobile/`, `css/mobile.css`):**
  - Added an intentional, opt-in mobile spell tracking view (`dd_mobile_spell_mode` in `localStorage`, triggered via `📱 Mobile View` in `PCSpellsHeaderBar.tsx` or `PlayerSheet.tsx`, exited via `🖥️ Full`) that fixes `--app-scale` to `1.0` without altering desktop or tablet layouts.
  - Added thumb-friendly `⚡ Cast`, `📝 Prepare`/`Slots`, and `📚 Spells` bottom-navigation tabs reusing `grimoireActions.ts` (including extracted `triggerNewDaySpellReset()` for Cleric domain re-injection), `SpellSlotCalculator.js`, and `getSpellSaveDC()`.
  - Added a dedicated full-page spell reader (`MobileSpellDetailPage.tsx`) with large mobile typography, scroll-position preservation, and isolated Browser/Mobile-Back (`pushState`/`popstate`) navigation.
  - Added `✨ My Class` vs. `🌐 All Spells` toggle with class and class-specific spell level filtering in `MobileSpellCompendiumTab.tsx`, plus horizontal scroll support (`overflow-x: auto`) in portrait full-view on screens `<= 720px` (`css/layout.css`), verified in `src/__tests__/MobileSpellView.test.tsx`.

### Added & Fixed (Mobile WebRTC Audio, Armory Sets/Relics, Skills & Review Hardening)
- **WebRTC Mobile Playback & RTP Diagnostics (`8372969`, `1792a63`, `0c7a1c8`):**
  - Preserved gesture unlock across `handleOffer` (`closePeer(true)`), added iOS `navigator.audioSession.type = 'playback'`, `track.onunmute` play retry, and `pc.getStats()` diagnostics (`getDiagnostics()`).
  - Separated disposable silent-WAV unlock from `#combatant-table-audio-el` and routed live mobile playback through the unlocked `AudioContext` (`createMediaStreamSource -> GainNode -> destination`) while keeping `<audio>` muted as a Chromium RTP pull-sink (`WebRTCAudio.test.ts`: 11/11).
- **Armory Upgrade: Custom Item Sets, Relic Slots & Item Inspector (`868f8e8`):**
  - Added custom item sets (`pc.customSets`), green set highlighting across Paperdoll, Backpack & Compendium, live set-bonus tracking, 3 Relic slots under Feet/Ring, curated campaign sets/relics, read-only `ItemInspectorModal`, and role-selection reload fix for unauthenticated local sessions.
- **Skills & Paladin Rules Fixes (`96db2ec`):**
  - Fixed Paladin `sense_motive` class skill, Cleric domain class skills, base INT skill point calculation, half-rank rounding, green/red open-SP badge styling, and cleaned up sample character *Sir Valerius*.
- **Review Hardening Packages 1–4 (`00014c6`, `d4d96cc`, `87fadb2`, `8c42a03`–`99fb8e5`):**
  - Replaced weak invite codes with `crypto.getRandomValues()` tokens and explicit online join errors (`CampaignService.ts`, `CampaignCloudRepo.ts`, `CampaignJoin.test.ts`).
  - Switched `listCampaigns()` and `listCharacters()` to metadata-only column selects with limits (`CampaignCloudRepo.ts`, `CharacterCloudRepo.ts`).
  - Added `eslint.config.js` with `react-hooks` + `@typescript-eslint/no-explicit-any: 'error'`, extracted `useAnchoredPopover`, added `HeaderAudioAndStats.test.tsx`, and eliminated `any` across all `src/` modules and `src/__tests__/`.

### Changed (Header UI Streamlining, Audio Popover & Inline HP Bar)
- **Header-Anchored Table Audio Popover (`4958f1e`, `6f01752`):**
  - Replaced the bottom-right floating `TableAudioDock` with a viewport-aware popover anchored to `HeaderAudioButton.tsx` (matching `TablePresenceBar`), including an inline live `AudioVuMeter` + 1-click Quick-Duck (`🗣️`) button for DM hosts and one-time auto-invite popover + `▶ Enable Sound` header unlock for players.
  - Removed `TableAudioDock.tsx` and the collapsed dock state in `DMAudioControls.tsx`; fixed `PlayerAudioControls.tsx` container width (`width: max-content; minWidth: 292px`) and `.hdr-action-btn` (`white-space: nowrap; flex-shrink: 0`).
- **Streamlined Player Header & Inline Health Bar (`c6c7af2`, `ce7ec9e`, `1e29b8d`, `b050c88`, `8dc919a`):**
  - Separated `PCHeader.tsx` into a balanced two-column header: Character Title + Race/Class/`+ Level Up` pills on the left, utility buttons (`HeaderAudioButton`, `TablePresenceBar` with contextual `Join Table` / `Switch Table`, `Roster`, compact `SyncIndicator`, and shortened `UserMenu`) on the right.
  - Converted `PCHeaderStatsWidget.tsx` on non-overview tabs into a full-width inline double-layered Health Bar pill (`❤️ HP/MaxHP` + `+TempHP` + `Init`) stretched flush across the right utility column, with a click-to-open Damage/Heal/Temp-HP interaction popover.

### Fixed (Optimistic-Locking Sync Conflict UX & DB Timestamp Sync)
- **Campaign/Cloud Sync Conflict Hardening (`28b17ef`):**
  - Fixed `CustomConfirmModal.tsx`, `DialogContext.tsx`, and `js/ui/components/dialogs.js` to forward custom `confirmText` / `cancelText` button labels instead of always rendering `Yes` / `No`.
  - Updated `DMScreen.tsx` and `SyncIndicator.tsx` conflict dialogs with clear action labels (`Load Cloud Version` vs. `Keep Local & Overwrite`) and explanatory descriptions.
  - Updated `CampaignCloudRepo.ts` (`saveActiveCampaign` fallback branch & `saveCampaign`) and `CharacterCloudRepo.ts` to read Postgres `updated_at` via `.select('updated_at').maybeSingle()`, preventing false-positive optimistic-locking conflicts.
  - Paused automatic debounced cloud writes in `SupabaseStorageAdapter.ts` while `lastStatus === 'conflict'` (preserving local cache updates until resolved) so the conflict prompt appears at most once per conflict series.

### Added (WebRTC DM Table Audio Broadcast — Phase 1 MVP)
- **Peer-to-Peer DM Table Audio Broadcast (`5287e77`):**
  - Added `WebRTCAudioHostService.ts` (isolated browser tab audio capture via `getDisplayMedia`, immediate video track termination, Web Audio API Master Gain / 25% Ducking / Mute All / RMS VU metering, 1:N `RTCPeerConnection` pool, and seamless `switchTabSource`).
  - Added `WebRTCAudioClientService.ts` (receive-only WebRTC client, host-only signaling authorization, 100% spoiler-free opt-in invitation, local volume/mute persistence via `dd_table_audio_prefs`, late-join probing, and automatic 1x ICE reconnect).
  - Added `sdpUtils.ts` (Opus 128 kbps CBR stereo SDP tuning with DTX disabled, STUN/TURN configuration hook, Chromium tab-audio support & iOS detection, and `canBroadcastTableAudio()` feature-flag gate).
  - Added Supabase feature-flag migration `docs/supabase/add_audio_host_flag.sql` (`public.profiles.can_stream_audio boolean NOT NULL DEFAULT false` + anti-tampering trigger `prevent_self_audio_flag_elevation`), updated `docs/supabase/schema.sql` and `database.types.ts`.
  - Added persistent `TableAudioContext.tsx` and portal-rendered UI (`TableAudioDock.tsx`, `DMAudioControls.tsx`, `AudioVuMeter.tsx`, `PlayerAudioControls.tsx`, `HeaderAudioButton.tsx`) wired into `App.tsx`, `DMHeader.tsx`, and `PCHeaderInfo.tsx`.
  - Added Vitest suite `src/__tests__/WebRTCAudio.test.ts` (9 tests). Verified live end-to-end PC (DM) → Laptop (Player) on GitHub Pages.

### Fixed (WebRTC Mobile Playback/Signaling Hardening & GitHub Pages Deploy)
- **WebRTC Audio Playback, DOM Attachment & Signaling Hardening (`8c5ed7b`):**
  - Attached client `<audio>` element (`#combatant-table-audio-el`) to `document.body` (never detached / never `display: none`), added synchronous silent-WAV gesture unlock in `joinAudio()`, automatic play re-attempt on ICE `connected`, and explicit `▶ Tap to Enable Sound` (`resumePlayback()`) fallback in `PlayerAudioControls.tsx`.
  - Added muted hidden DOM keep-alive `<audio>` sink on Host `dest.stream` to prevent Chromium from optimizing away `MediaStreamAudioDestinationNode` output, plus automatic `rtc_audio_status` re-broadcast when the DM connects to the Live Table while already live.
  - Fixed `WebRTCAudioClientService.bindSignaling()` listener registration order (`onEvent` before synchronous `onStatusChange`), added 1.5s probe retry & host-presence probing, and updated `RealtimeManager.handlePresenceSync()` to preserve `'host'` role when the same account is logged in on multiple devices.
- **GitHub Pages Deploy Race & Node 24 CI Upgrade (`2a2c069`):**
  - Split `.github/workflows/deploy.yml` into two separate jobs (`build` → `deploy` with `needs: build`, `cancel-in-progress: false`, and `workflow_dispatch`) to eliminate Pages Artifact API race errors (`No artifacts named "github-pages" were found`).
  - Upgraded GitHub Actions in `deploy.yml` and `ci.yml` to Node 24 (`checkout@v6`, `setup-node@v6`, `configure-pages@v6`, `upload-pages-artifact@v5`, `deploy-pages@v5`).
  - Created clean pre-audio backup branch `stable/7.0.0` at `2a2c069`.

### Changed (Legacy DE/EN Cleanup & 100% English Standardization)
- **Canonical English Entity & UI Standardization (`68652ee`):**
  - Stripped ~2,700 redundant legacy `nameDe`/`nameEn`/`benefitDe`/`benefitEn`/`benefitRaw` keys across 20 static data files and 72 `src/` files + tests.
  - Translated remaining visible German UI strings, tooltips, and modifier breakdowns to English across UI and rules.
  - Added backward-compatible legacy DE/EN entity migration in `StorageManager.migrateLoadedState()` and `CharacterService.importCharacterFromJson()` (verified in `Tests/schema_migration.test.js`).

### Fixed (DM Campaign Sync, F5 Hydration & Index-0 Preservation)
- **Prevented Index-0 Combatant Deletion on Campaign Load (`934b6a9`):**
  - Added immediate `if (isHostSession(s)) return null;` guard at the top of `getActivePC()` in `js/state/state-core.js`, preventing `localPCId` from being bound to `combatants[0]` in DM/host sessions.
  - Ordered `CombatState.updateSession(true, 'host', roomCode)` before `applyLoadedState()` in `CampaignService.switchActiveCampaign()`.
- **DM Campaign Reload & Realtime Sync Hardening (`4a8bb14`):**
  - Unified Realtime room joining in `CampaignService.switchActiveCampaign()` to always resolve and use `inviteCode` instead of the raw `campaignId` UUID, and removed the duplicate `joinCampaign` call in `CampaignManagerDialog.tsx`.
  - Updated `SupabaseStorageAdapter.loadState()` to hydrate from `campaigns` when `activeCampaignId` and a DM cache exist, skipped `characterService.autoLoadRecentCharacter()` in `AuthContext.tsx` during active DM sessions, and ensured `DMScreen.tsx` hydrates `activeCampId` from Supabase on mount.
  - Added immediate `storageService.flushPendingSaves()` after `pc_sync` merges in `RealtimeSyncBridge.ts` and proactive DM conflict resolution prompts (*Load Cloud State* vs. *Force Local Save*) in `DMScreen.tsx` and `SyncIndicator.tsx`.

### Changed (Architecture, Token Optimization & Test Hygiene)
- **Storage & Type Modularization (`74de7b0`, `285a8b7`):**
  - Split `src/types/core-modules.d.ts` into layer-specific ambient files (`core-state.d.ts`, `core-rules.d.ts`, `core-models.d.ts`, `core-data.d.ts`, `core-ui.d.ts`) behind a slim `/// <reference>` facade.
  - Extracted `DebouncedSaveQueue.ts`, `CharacterCloudRepo.ts`, and `CampaignCloudRepo.ts` from `SupabaseStorageAdapter.ts` with expanded mock safety-net tests in `src/__tests__/SupabaseStorageAdapter.test.ts`.
- **UI Modularization & Helper Centralization (`5c4efcf`, `7111a12`):**
  - Modularized 6 large React components (`ArmoryTab`, `PCFeaturesTab`, `LevelHeaderAndStats`, `FeatsTabContent`, `PCOffenseTab`, `SpellLibraryList`) so 100% of UI components in `src/components/` are `<= 450` lines.
  - Centralized `isHostSession`, `isBuffTargetingCombatant`, `isClassSkillForClass`, and `normalizeFeatsList`; added `channel === this.activeChannel` guard in `RealtimeManager.ts`.
  - Provided a synchronous `AuthContext.Provider` in `src/test/test-utils.tsx` to eliminate `act(...)` warnings in Vitest.

## [7.0.0] - 2026-12-07

### Added (Party Auras & Combat Event Log)
- **Party Auras (`sharedWithAllies`) & Live DM-Screen Aura Badges:**
  - Added `sharedWithAllies` support across `SpellModifierApplier.js`, `AttackContext.js`, `CastSuccessDialog.tsx` (`✦ Party Aura (All allies at table)`), and `src/types/combat.ts` without range restrictions.
  - Added incoming aura badges (`✦ <Buff> (<Caster>)`) to `CombatantRow.tsx` and closed Host/Client aura sync gaps in `EncounterManager.js` and `SyncProtocol.js` (`rebuildStatModifiers` for all allies + `pc_changed` emit).
- **Combat Event Log (`DMToolbox.tsx`):**
  - Integrated a `🔮 Tracker | 📜 Event Log` tab switcher into the DM side panel (`state.combatLog`, capped at 50 entries) logging round/turn transitions, damage, healing, Temp-HP absorption, conditions, and incoming party buffs/auras.
- **Encounter Builder & CR/XP Calculator (`EncounterBuilderTab.tsx`):**
  - Added a 3rd tab (`👹 Encounter Builder`) to `DMScreen.tsx` backed by pure DMG Table 2-6 / 3-1 rules (`js/rules/EncounterRules.js`) and curated D&D 3.5e RAW Monster Manual I presets (`js/data/monsters-data.js`) plus custom non-SRD enemy entry and 1-click numbered spawning into combat.

### Fixed (Level-Up, Temp-HP, Spells & Table-Sync)
- **Level-Up Persistence, Ability Increases & Multiclass Skills (`aca0584`):**
  - Added `levelIncreases` and `characterId` to `Combatant` constructor and `toJSON()`, and applied `levelIncreases` via `applyLevelIncreases()` in `CombatantModifiers.js` (suppressing physical increases during Wildshape).
  - Frozen `initialDraft` on `LevelUpDialog` open, normalized `feats` as arrays across `LevelUpDialog` / `Step4Review` / `levelUpSaveHelper`, and used `prevClasses` for legacy `curSpent` skill cost fallbacks during multiclassing.
  - Awaited `storageService.flushPendingSaves()` on Level-Up completion with explicit conflict resolution (`forceFlushPendingSaves()` via `IStorageAdapter`).
- **Temp-HP & Damage Mechanics (D&D 3.5e RAW, `aca0584`):**
  - Removed `maxHP` and `hp` inflation in `ConditionManager.js` (`applyTempHP`, `applyDamage`, `toggleCondition('Temp-HP')`) and matching subtraction hacks in `PCHealthGlobe.tsx` and `PCHeaderStatsWidget.tsx`.
  - Enforced RAW non-stacking (`Math.max`), partial absorption in `tmpVal`, overflow damage to real `hp`, and healing capped at true `maxHP`.
- **Table-Session Realtime Sync Hardening (`aca0584`, `1417b1d`):**
  - Added targeted `full_sync_request` / `full_sync_response` handshake (`targetUserId`), unified `isHostSession()`, removed 3x `pc_sync` burst, and added exponential-backoff reconnect in `RealtimeManager.ts`.
  - Protected local PC sheets on `importEncounterState(..., true)` (for both `'client'` and `'player'`), preserved local PC object identity and host combat flags (`hp`, `conditions`, `activeBuffs`, `init`, `isBlinded`) on path-based `state_diff`, preserved host combat state around `recalculatePCStats` on `pc_diff`, and prevented cloud-save races via `saveToStorage({ localOnly: true })`.
- **Spells, Magic Items & UI Fixes (`e22f3f2`..`7ed5804`):**
  - Aligned PHB/PHB2 spell levels and missing `classLevels` with D&D 3.5e RAW.
  - Reset daily magic item charges on *New Day Reset* (`9b87015`).
  - Clamped `TablePresenceBar` dropdown within viewport bounds (`cd2d2a1`), redesigned Grimoire/Spellbook filter pills into 2-line badges (`e8def60`), and derived prepared caster slot usage from actual spent spells (`7ed5804`).

### Added
- **Inventory & Loadout Package Import / Export (`dnd35e-inventory-package`):**
  - Added `js/state/pc/equipment/PCInventoryPackage.js` (`parseInventoryPackage`, `importPCInventoryPackage`, `exportPCInventoryPackage`) and DM Stash package operations (`exportStashPackage`, `importStashPackage` in `js/state/DMStash.js`).
  - Supports shorthand registry `presetKey` strings (weapons, armors, shields, wondrous items, consumables) as well as full custom item objects.
  - Atomic batch import with **Merge** (`merge`) or **Replace** (`replace`) modes, D&D 3.5e RAW slot conflict resolution (`autoEquip`: concurrent body armor + shield, 2H weapon vs. shield exclusivity, smart `ring1`/`ring2` assignment, consumables kept unequipped in backpack), and instant `recalculatePCStats(pc)` recalculation.
  - Integrated `ImportInventoryPackageModal.tsx` and export controls in `ArmoryTab.tsx` (Player Armory) and `DMStashTab.tsx` (DM Loot Vault).

### Changed
- **Modularization & Table-Driven Prerequisites (`b5fe99b`, `043c338`):**
  - Extracted combat stance and class power panels from `ClassCombatAbilitiesCard.tsx` into `src/components/player/offense/stances/` (`RageStanceSection.tsx`, `MonkStanceSection.tsx`, `BardicMusicSection.tsx`, `FavoredEnemySection.tsx`, `SpecialPowersSection.tsx`).
  - Extracted feat prerequisite validation from `js/rules/RulesFeats.js` into a table-driven registry in `js/rules/featPrerequisites.js`.
  - Extracted static racial trait metadata into `src/components/player/features/racialTraitsData.ts` and consolidated test suites.
- **Tabletop-First Principle — Removal of Digital Dice Bots (`4fb657a`, `0092265`):**
  - Removed all remaining `Math.random()` digital dice rollers (Dragon Shaman Breath Weapon, Ranger Wild Empathy, Living Construct Repair, and Potion fallback) in favor of pure tabletop formula, modifier, and DC displays.

### Fixed
- **D&D 3.5e RAW Combat, Class & Racial Audits (Bugs #10–#31, #35, #37, #39–#44):**
  - **Finessable vs. Light Weapons (#39):** Introduced `isFinessable: true` (`isFinessableWeapon`) for *Rapier*, *Whip*, and *Spiked Chain* while setting `isLight: false`, restoring RAW 2x two-handed Power Attack damage for Spiked Chain, 1x one-handed Power Attack for Rapier, and accurate TWF penalties.
  - **Smite Evil & Smite Corrupt Separation & Charge Safeguards (#18, #37, #40):** Provisioned separate tactical strike cards for Paladin *Smite Evil* and Shadowbane Inquisitor *Smite Corrupt*, fixed Lv.10 Inquisitor Smite cap (3/day), prevented double charge consumption across attack/damage rolls, and restricted Smite bonuses strictly to the first primary attack of a sequence.
  - **Shadowbane Inquisitor RAW Fixes (#37):** Corrected *Sacred Stealth* (divine spell slot sacrifice, minute duration) and *Burning Light* (4d6 holy damage).
  - **Dragon Shaman & Aura Mechanics (#21, `36f7712`):** Integrated Breath Weapon into the active loadout strike slot, enforced single active Draconic Aura (dual at Lv.20), and connected skill/initiative aura bonuses.
  - **Armor, Shield & Monk AC Rules (#14, `fb8d62c`):** Suspended Monk/Ninja Wisdom and class AC bonuses when wearing armor or shields (including Buckler RAW handling per PHB p. 123).
  - **Modifier Stacking & Spell Scaling (#10, #11, #12, #15, #16):** Fixed *Righteous Might* (`natural_enhancement`, min +2), *Magic Vestment* / *Greater Magic Weapon* (min +1), additive Circumstance bonus stacking from distinct sources, Generalist Wizard specialist slot exclusion, and `NaN` spell slot guards.
  - **Racial Traits & Saves (#22, #24, #28, #35, #41, #42):** Restored Lizardfolk 2x Claws + Bite, Deep Halfling +1 racial saves, Dwarf *Stonecunning* (`search` & `appraise`), `baseZa`/`baseFort` reference coupling after deserialization, and header display for Initiative values `<= 0`.
  - **DM Encounter & Multiplayer Persistence (#25–#31, #43, #44, `43c6e4f`):** Fixed DM encounter data loss on tab-switch and F5 reload, isolated player roster saves via `localPCId`, and prevented host diffs from overwriting rich local PC data.

## [6.9.3] - 2026-09-18

### Added
- **Concurrent Body Armor & Shield Equipping (D&D 3.5e RAW Compliance):**
  - **Independent Equipment Slots:** Resolved UAT issue where characters (e.g. Clerics) with both Body Armor and a Shield could only equip one or the other.
  - **Category-Safe Helper (`isShieldItem`):** Added `isShieldItem(item)` in `js/models/Armor.js`, exported via `js/models/model-core.js`, and typed in `src/types/core-modules.d.ts`. Safeguards plain objects and deserialized state by checking explicit boolean `item.isShield` and falling back to `ARMOR_REGISTRY[item.type]?.isShield`.
  - **Stacking & Limits Verification:** Fully verified that armor and shield AC bonuses stack, Max Dex is capped by the lower of the two, and Armor Check Penalties (ACP) accumulate cumulatively per PHB p. 134. Two-handed weapon equips automatically unequip shields while safely preserving body armor.
  - **Unit Regression Suite:** Added `Tests/armor_shield_dual_equip.test.js` covering concurrent equipping, plain-object resilience, and 2H interaction (100% passing).
- **4th ARPG Tactical Loadout Slot for Body Armor:**
  - Integrated dedicated `ArmorSlot.tsx` directly into the Combat Tab's *Active Loadout & Attacks* panel (`ActiveEquipmentSlots.tsx`), displaying equipped armor name, enhancement glow, AC contribution, MaxDex cap, ACP, Arcane Spell Failure %, and movement speed modifier.
  - Includes a 1-click quick-unequip button (`✕`) in the slot header.
- **Off-Hand Shield Bash Tactical Combat Integration:**
  - Equipping a Light or Heavy Shield in the Off-Hand slot dynamically provisions dedicated `[ BASH +X ]` and `[ DMG +Y ]` roll buttons directly powered by `AttackEngine` (Heavy Shield: `1d6`, Light Shield: `1d4`), allowing dual combatants to strike with their shield seamlessly.
- **Sticky Action Feedback Toasts in Item Compendium:**
  - Added unobtrusive, auto-dismissing (2.2s) tactical parchment toasts in `ArmoryTab.tsx` and `SlotEquipModal.tsx` whenever items are added, equipped, or stashed from the compendium, providing instant visual feedback.

### Changed
- **Symmetrical 5-Zone Grid & Typography Across All 4 Loadout Slots:**
  - Harmonized `MainHandSlot.tsx`, `OffHandSlot.tsx`, `ArmorSlot.tsx`, and `StrikeAbilitySlot.tsx` into a strict 5-zone vertical grid:
    1. *Zone 1:* Slot label uppercase (`var(--font-title)`) with quick-action `✕`.
    2. *Zone 2:* Item / strike title in `var(--font-title)` (Cinzel serif, 9.5px, bold, `var(--red)`).
    3. *Zone 3:* Property chips (damage dice/crit, AC/shield type, strike action).
    4. *Zone 4:* Compact 1-line tactical info (iterative attacks, ACP/Fail, speed/MaxDex).
    5. *Zone 5:* Strictly aligned 18px horizontal bottom action row (`[ ATK ]` / `[ DMG ]` or status pills `[ 🛡️ +X AC ]` / `[ 🏃 Speed ]`).
  - Completely eliminated empty deadspace and vertical card jumping across all screen resolutions.
- **Unified Empty Slot Quick-Action Navigation:**
  - Clicking an empty Main Hand slot immediately activates the **⚔️ Weapons** arsenal tab.
  - Empty Off-Hand slot provides two explicit quick buttons: `[🛡️ Shield]` (opens Armor/Shields) and `[⚔️ Weapon]` (opens Weapons).
  - Clicking an empty Body Armor slot immediately activates the **🛡️ Armor & Shields** arsenal tab.
- **Informational Class Ability Empty State:**
  - If a character's class has no strike abilities (e.g. pure Cleric, Fighter without ACF), `StrikeAbilitySlot.tsx` renders a quiet, clean empty slot (`🎯 Class Ability` • `No class attacks available`) without redundant fake standard attack buttons.

### Fixed
- **Multiplayer State & Realtime Sync Resilience (Bug 45):**
  - **Smart Merge on Reconnect:** `EncounterManager.mergeIncomingPC` now preserves DM volatile combat state (current HP, conditions, active buffs, and initiative) when players reconnect or re-sync their character sheet.
  - **Entity-Safe ID State Diffs:** `SyncProtocol.js` now broadcasts and applies HP diffs by entity ID (`combatant_hp_by_id`) rather than array index paths, preventing HP mismatches if combatants are sorted or added in differing order between host and client.
  - **Zero-Loss Roster Identity Lock:** Removed aggressive single-PC fallback in `SupabaseStorageAdapter` and `LocalStorageAdapter`, preventing cross-character row overwrites when multiple combatants are present.
  - **Auto-Reconnect on Reload:** `CombatEngineContext` automatically reconnects to the WebSocket room upon page reload (F5) if an active session exists, eliminating zombie disconnected states.
  - **Cross-Tab Instance Echo Separation:** `RealtimeManager` attaches unique `tabId` to broadcast envelopes, allowing multiple tabs under the same user account or guest ID to communicate seamlessly without self-echo suppression.
  - **Cache Clearance on Room Switch:** `CampaignService` and `RealtimeManager` flush delta caches upon switching or leaving campaigns to prevent stale diff bleed.
- **Storage Session Defensive Initialization:**
  - Added safety fallback `if (!s.session) s.session = {};` in `js/state/StorageManager.js` before applying `s.session.active`, preventing rare initialization errors when loading state snapshots without an active session object.

## [6.9.2] - 2026-09-15

### Added
- **Theatrical Loot Reveal Animation:**
  - Added a highly polished, immersive medieval treasure chest animation (`LootRevealModal.tsx`) when a DM distributes an item from the campaign stash directly to a player.
  - Automatically triggers via real-time network broadcast (`item_gift` packet) on the receiving player's screen.
  - Features particle effects, dynamic chest opening sequence, and prominent display of the received item.

### Changed
- **Safe Character Import & Roster Management:**
  - `CombatState.importPC()` now safely imports characters into the local roster without implicitly overwriting the currently active character in the session.
  - Added duplicate name detection (`"Name (1)"`) to prevent accidental collisions.
  - Automatically decodes HTML entities (like `&#x27;`) in imported character names.

### Fixed
- **Campaign Session Joining (DM vs Player Sync):**
  - Aligned DM and Player WebSocket channel room codes. DMs now automatically connect to the `campaign:<inviteCode>` channel instead of the internal UUID, ensuring players using the short human-readable code land in the exact same channel.
  - Added a 1-click copy badge for the active Invite Code directly in the `DMHeader`.
  - Fixed a hard database-block bug where `joinCampaignByCode` would fail with an error if the campaign was created locally/offline (Guest mode) because it couldn't find the invite code in Supabase. Both offline and authenticated users now flawlessly sync presence and combat data through the same room channel.
  - Enhanced Node test runner handling with `BroadcastChannel.unref()` to allow seamless cross-tab synchronization during local development without keeping tests indefinitely open.

## [6.9.1] - 2026-09-13

### Added
- **D&D 3.5e RAW Wizard Per-Level Spellbook Limits (Option C):**
  - **Dynamic Per-Level Formula:** Implemented organic leveling spellbook caps based on PHB p. 52–57 in `src/components/player/spells/wizardBudget.ts`. Spells of level $G > 1$ unlocked at caster level $W_G = 2 \times G - 1$ are dynamically capped at $\text{Cap}_G = (W - W_G + 1) \times 2$. Level 1 spells remain bounded by total career budget ($3 + \text{INT mod} + 2 \times (W - 1)$), and Cantrips (0th level) remain unconstrained.
  - **Prestige Class Spellcasting Advancement:** Integrated with `getEffectiveCasterLevel(pc, 'wizard')` to automatically advance caster levels from prestige classes (e.g. Spellwarp Sniper).
  - **Hard-Blocking & Live UI Validation:**
    - `PCSpellCompendium.tsx`: Automatically disables the `+ Buch` button with contextual tooltips (`Limit für Grad G erreicht (X/Y Zauber aus Levelups erlaubt)` or `Gesamtbudget erreicht`) whenever a level cap or career budget is reached.
    - `PCSpellCompendium.tsx`: Displays level-specific budget counters when filtering by spell level (`Lvl G: X / Y Zauber im Buch — voll!`).
  - **Visual Over-Cap Indicators for Legacy Characters:**
    - `SpellLibraryList.tsx`: Level filter pills display `(Current/Cap)` and highlight red with warnings (`⚠️ Limit`) if an imported or pre-existing character exceeds their RAW cap.
    - `SpellLibraryItemRow.tsx`: Excess spells in the grimoire are highlighted with a soft red background and marked with a `⚠️ Über Limit` badge.
    - `PCSpellsHeaderBar.tsx`: Enhanced tooltip with comprehensive per-level breakdown and `⚠️` alert if any cap is violated.
- **Assassin Spells Known Progression & Table Enforcement:**
  - Added `ASSASSIN_KNOWN_TABLE` to `js/rules/data/spellTables.js` (DMG p. 181: Levels 1–10, up to 4th level spells) and exported through `js/rules/RulesData.js` and `js/rules.js`.
  - Updated `checkSpellKnownLimit` in `js/rules/RulesSpells.js` to enforce spells known limits for Assassins identically to Sorcerers and Bards.
  - Added quota tracking and compendium integration for Assassin spells in `PCSpellsHeaderBar.tsx`, `SpellLibraryList.tsx`, and `PCSpellCompendium.tsx`.

### Changed
- **Unified Precision Damage Homebrew (Sneak Attack & Sudden Strike):**
  - Combined *Sneak Attack* and *Sudden Strike* into a single unified tactical strike option (`Sneak & Sudden Strike`) in `StrikeAbilitySlot.tsx` and `StrikeCardViews.tsx` rather than forcing players to choose between two separate competing cards.
  - Automatically rolls the full aggregated precision dice pool (`pc.getSneakAttackDiceCount()`), assuming qualifying combat conditions are met.
  - Updated `DamageChoiceDialog.tsx` and `DamageFormulaBuilder.js` to dynamically label and apply the unified precision damage breakdown.
  - Explicitly clarified Spellwarp Sniper prerequisite in `constants.ts` to `Arcane spells 3rd lvl, Sneak Attack or Sudden Strike +1d6`.

### Fixed
- **Modal Overlay Backdrop Coverage & Pinch-to-Zoom Glitch Across Platforms:**
  - Removed `transform: scale(var(--app-scale))` on full-screen backdrop overlay containers in `css/popups.css`, ensuring dark backdrops always cover 100% of the viewport on all resolutions and browsers (iOS, Windows, Android, macOS).
  - Targeted inner parchment dialog cards (`.custom-alert-box`, `.custom-scroll-box`, `.parchment-border`, `.ref-modal`, `.role-container`) with `zoom: var(--app-scale, 1)`, keeping backdrops at a clean 100vw × 100vh while scaling dialog contents.
  - Mounted all dialogs and modals directly to `document.body` via React `createPortal` in `DialogContext.tsx`, `DialogOverlay.tsx`, and standalone modals (`BeltItemModal`, `SlotEquipModal`, `ItemEditorModal`, `ItemCompendiumModal`, `DruidFeaturesCard` WildShape, `SkillTrickDetailsDialog`, `CompanionAbilityDetailsDialog`, `CampaignManagerDialog`, `CreateCampaignModal`, `CreateCharacterModal`), decoupling them from `#appRoot` and preventing pinch-to-zoom jitter/desync.
- **iPad Pinch-to-Zoom Jump & Viewport Glitch:**
  - Replaced CSS `transform: scale(var(--app-scale))` on `#appRoot` and `.react-modal-container > div` with native `zoom: var(--app-scale, 1)`.
  - Removed artificial JavaScript height recalculations (`syncBodyHeight()` and `ResizeObserver`) from `App.tsx` as native `zoom` naturally scales layout flow without leaving excessive blank page space.
  - Removed disruptive `handleScroll`, `handleViewportScroll`, and `handleFocusIn` listeners in `App.tsx` that forcibly snapped `scrollX` back to `0`, allowing smooth, unrestricted native pinch-to-zoom and pan interactions on iPad and touch devices.
- **Prepared Spells Minimum INT Requirement Check:**
  - Fixed an ability modifier vs. ability score check in `GrimoireLevelGroup.tsx` where preparing spells checked `intMod >= 10 + lvl` instead of `intScore >= 10 + lvl` (e.g. INT 18 was erroneously blocked for level 5 spells).

## [6.9.0] - 2026-09-09

### Added
- **Character Creation Wizard Inline Spell Selection (`src/components/player/wizard/spells/`):**
  - **Zero-Popup / Zero-Modal Full-Page Flow:** Integrated a dedicated full-page inline spell selection view (`Step3SpellSelectionView.tsx`) directly into Step 3 of the character creation wizard. Transition occurs seamlessly within the main wizard container when leveling up a spellcasting class.
  - **Dynamic Level Step Transition:** For caster levels (Wizard, Sorcerer, Bard, Duskblade, etc.), the footer action button dynamically displays `"Select Spells for Level N →"`. Clicking it advances to the Level $N$ Spell Selection view, which transitions forward to Level $N+1$ (or Step 4 Review) once quotas are satisfied.
  - **D&D 3.5e RAW Spell Quota Calculator (`spellSelectionRules.ts`):** Automatically computes spell allowances per level according to D&D 3.5e RAW (Wizard Lv.1: $3 + \max(0, \text{INT mod})$, Sorcerer/Bard spells known progression, Duskblade progression, and auto-cantrip grants).
  - **Wizard School Specialization & Prohibited Schools Selector:** On Wizard Level 1, players can choose a Specialist School (Abjuration, Conjuration, Divination, Enchantment, Evocation, Illusion, Necromancy, Transmutation) or Generalist. Specialist selection enforces selection of required prohibited schools (1 for Divination, 2 for other schools). Prohibited schools are automatically excluded and locked out of the spell compendium.
  - **100% Component Reuse of `PCSpellCompendium.tsx`:** Embedded the compendium directly into the inline spell selection view with support for custom learned spell sets (`customLearnedSpells`, `onLearnSpell`), full-text search, multi-source filters (PHB, PHB II, Complete Arcane, Complete Scoundrel), and spell details cards.
  - **Wizard Review & Save Pipeline (`wizardSaveHelper.ts`, `Step4Review.tsx`):** All chosen spells and auto-granted Level 0 cantrips are saved to `freshPC.learnedSpells`, and Wizard specialization/prohibited schools are persisted to `freshPC.wizardSpecialization`, `freshPC.wizardProhibited1`, and `freshPC.wizardProhibited2`. Step 4 Review displays a complete summary of chosen schools and spells.

## [6.8.0] - 2026-09-09

### Added
- **100% D&D 3.5e RAW Class Audits & Expansions:**
  - **Spellwarp Sniper (*Complete Scoundrel*):** Complete RAW implementation of *Spellwarp (Su)* (levels 1–5 area-to-ray conversions without Reflex saves), *Sudden Raystrike (Ex)* (+1d6 at Lv.2, +2d6 at Lv.4), *Precise Shot* bonus feat at Lv.3, *Ray Mastery (Ex)* at Lv.5 (60 ft precision range, ray Coup de Grace, 1/day free Empower Ray), and full 5/5 spellcaster advancement.
  - **Weapon-like Spell Slot Integration:** Generic *"Ray Spell Attack"* weapon slot with Ranged Touch Attack calculation, critical threat (20/x2), and precision damage toggles (Sneak Attack / Sudden Strike / Sudden Raystrike).
  - **Ninja (*Complete Adventurer*):** Complete RAW implementation of *Ki Power*, *Ghost Step* (Swift Action Invisibility/Ethereal), *Sudden Strike* (+1d6 to +10d6), *AC Bonus* (Wisdom to AC unarmored), *Trapfinding*, *Poison Use*, *Speed Climb*, *Great Leap*, and *Ghost Strike*.
  - **Dragon Shaman (*Player's Handbook II*):** Full 20-level implementation of *Draconic Auras* (+1 to +5 bonus, 3 to 7 auras known, dual aura projection at Lv.20 *Communal Dragon*), *Breath Weapon* (2d6 to 10d6, cone/line, DC 10 + 1/2 DS level + CON mod, 1d4 round recharge), *Touch of Vitality* (2x level HP pool, condition removal), *Draconic Resolve* (sleep/paralysis/frightful presence immunities), *Natural Armor* (+1/+2/+3), *Energy Immunity*, and *Draconic Wings* (fly speed).
  - **Battle Trickster (*Complete Scoundrel*):** 3-level martial prestige class with bonus skill tricks, fighter bonus feat, and *Tricky Fighting* (+1 weapon damage).
- **Wizard Arcane School Specialization & Prohibited Schools UI (`WizardSpecializationDialog.tsx`, `PCSpellbookTab.tsx`, `PCFeaturesTab.tsx`):**
  - Interactive ancient-parchment modal dialog allowing players to choose or change their Wizard School Specialization and Prohibited Schools directly within Player View (enforcing RAW 3.5e constraints: Diviners select 1 prohibited school, other specialists select 2 distinct schools, neither can ban Divination or chosen specialty).
  - Prominent Arcane Specialization status banner in the Spellbook tab with one-click `[⚙️ Specialize]` / `[⚙️ Change School]`.
  - Prioritized display in Class Features: The Arcane School / Specialization card is **always positioned at the very top** of the features list and subtly elevated with an elegant left accent border, warm parchment gradient, and arcane academy badge.
  - Interactive RAW Rules Inspector Drawer action button to trigger school reconfiguration.
  - Contextual specialization indicator in the Level-Up Wizard spell selection banner with automatic filtering of banned schools.
  - Automatic purging of prohibited spells (`cleanProhibitedSpells`) and instant recalculation of specialist spell slots (+1 per level 1–9 via `SpellSlotCalculator`).
- **Level-Up Spell Selection Wizard & D&D 3.5e RAW Quota Engine (`LevelUpDialog.tsx`, `StepSpells.tsx`, `levelUpSpellRules.ts`):**
  - Integrated dynamic Step 4 (`🔮 Spells`) into the Level-Up assistant for spellcasters (non-casters retain a sleek 4-step flow):
    - *Wizard / Spellbook Casters:* 2 free spells of any accessible spell level.
    - *Spontaneous Casters (Sorcerer, Bard):* Exact derivation of new spells known based on RAW progression tables.
    - *Divine & Full-List Casters (Cleric, Druid, Paladin, Ranger):* Informational banner detailing newly unlocked spell levels.
    - *Prestige Class Advancement:* Seamless resolution of `prestigeSpellLinks` (e.g. Spellwarp Sniper advancing Wizard).
  - Searchable spell picker with level & school filter pills, quota counter badge, and live RAW rules inspector drawer.
  - Progression validation guard enforcing complete spell quota fulfillment before moving to Review.
  - Automatic persistence of selected spells into `activePC.learnedSpells` and dynamic recalculation of `pc.spellSlots`.

### Fixed
- **Level-Up Historical Skill Ranks Halving Bug:** Fixed a calculation error in `getDraftPCState` / `getCompletedDraftPCState` where pre-existing skill ranks in `levelConfigs[0]` were treated as freshly purchased points and halved if level 1 was cross-class, causing prestige class prerequisites to fail falsely.

### Changed
- **Complete Attack & Damage Breakdown Localization:**
  - Standardized all remaining German labels across `SequenceBuilder.js`, `ModifierCalculator.js`, `AttackContext.js`, and `AttackEngine.js` to pure English (*Base Attack Bonus*, *STR/DEX Modifier*, *Main Hand Attack*, *Off-Hand Attack*, *Haste Bonus Attack*, *Rapid Shot Extra Attack*, *Flurry of Blows Penalty*, *Two-Weapon Fighting Penalty*, *Power Attack*, *Combat Expertise*, *Ranged (Crossbow: no STR)*, *STR Penalty*, *Smite Evil*).
- **Character Creation Wizard QoL:** Clarified optional status of Alternate Class Features in the Wizard tab header (`(0 selected - optional)` with instructional banner).

## [6.7.0] - 2026-09-09

### Added
- **Modular Unified Class Features Registry (`src/components/player/features/registry/`):**
  - Modularized class ability rules and token management into dedicated domain registries: `coreClasses.ts`, `expansionClasses.ts`, `prestigeClasses.ts`, and specialized modules like `prc/spellwarpSniper.ts`.
  - Added full D&D 3.5e RAW rules, mechanics, action costs, ranges, saving throws, and rule descriptions for Base Classes, Expansion Classes (Duskblade, Scout, Ninja, Knight, Dragon Shaman), and Prestige Classes (Spellwarp Sniper, Assassin, Dragon Disciple, Shadowbane Inquisitor, Arcane Trickster, Mystic Theurge, Eldritch Knight, Hierophant, Archmage, Horizon Walker, Duelist, Loremaster, Dwarven Defender, Thaumaturgist, Red Wizard).
  - Integrated automated RAW rule audits and assertions into `Tests/unified_feature_registry.test.js`.
- **Interactive Companion & Familiar RAW Rule Modals (`CompanionAbilityDetailsDialog.tsx`, `companionAbilitiesRules.ts`):**
  - Clickable ancient-parchment modal dialogs for all Animal Companion traits (*Link*, *Share Spells*, *Evasion*, *Devotion*, *Multiattack*, *Trip*, *Pounce*, *Improved Grab*, *Scent*, *Low-Light Vision*) and Familiar special abilities (*Alertness*, *Improved Evasion*, *Share Spells*, *Empathic Link*, *Deliver Touch Spells*, *Speak with Master*, *Speak with Animals of its Kind*, *Spell Resistance*, *Scry on Familiar*).
  - Normalizing lookup helper resolving any dynamic or hardcoded trait string into its canonical D&D 3.5e RAW entry.

### Changed
- **Animal Companion & Familiar Dashboard Optimization (`CompanionSheet.tsx`, `FamiliarSheet.tsx`):**
  - Re-architected both sheets into a balanced 2-column responsive dashboard with dedicated vital cards, attribute matrices, defenses, and attack rosters.
  - Eliminated plain white backgrounds across attack cards and score boxes, replacing them with theme-consistent parchment tones (`rgba(200, 169, 110, 0.08)` and `0.5px solid var(--pb)`).

### Fixed
- **Prestige Class Creation Wizard Domain Link Crash:** Resolved `TypeError: (intermediate value).getSelectedDomains is not a function` in `PrestigeSpellLinkSection.tsx` and `PCFeaturesTab.tsx` when selecting or leveling prestige spellcaster classes.
- **Stacking Source Formatting:** Standardized multi-source stacking source descriptions in `featureRegistry.ts` to display human-readable, title-cased class names (e.g. *Spellwarp Sniper Lv.4 (+2d6)* instead of raw internal snake_case tokens).

## [6.6.0] - 2026-09-08

### Added
- **Class & Companion Features Tab Redesign:**
  - **Daily Combat Resources Bar (`QuickCombatDashboard.tsx`):** Interactive daily resource pips directly accessible at the top of the features tab. Provides click-to-expend/restore pips for Smite Evil / Smite Corrupt, Turn Undead, Barbarian Rage, Bardic Music, and an interactive HP counter for Lay on Hands.
  - **Live Search & Category Filter Bar (`FeaturesFilterBar.tsx`):** Instant search filtering across feature names, origins, summaries, and full RAW rules. Includes category pills with dynamic counts (`All`, `Combat / Active`, `Daily Resources`, `Passives`, `Auras`, `Spell-like`).
  - **Unified Feature Cards with Stacking & Merging (`UnifiedFeatureCard.tsx`, `featureRegistry.ts`):** Automatically consolidates multi-source cumulative abilities (such as *Sneak Attack* from Rogue + Shadowbane Inquisitor or combined effective *Turn Undead* levels) with origin badges and category classifications.
  - **RAW Rules Inspector Drawer (`RulesInspectorDrawer.tsx`):** Embedded slide-out drawer providing official D&D 3.5e RAW rules text on click, with structured action cost, duration, range, and stacking sources.
  - **Companion Hub & Sidebar Mini-Widget (`CompanionMiniStatusWidget.tsx`):** Persistent right-column mini-widget displaying companion HP, AC, and one-click attacks, coupled with header sub-tabs for switching between Class Features and full Companion Sheets.
  - **Warm Parchment Fantasy Styling:** Refined all panels, search inputs, badges, and drawers to strictly adhere to the warm fantasy parchment theme, eliminating harsh white backgrounds.
- **Level 13 Battle Trickster Demo Character ("Kaelen Swiftblade"):**
  - Integrated a fully configured Level 13 Human Fighter 6 / Rogue 4 / Battle Trickster 3 into `encounter-samples.js` and `SampleChoiceDialog.tsx`. Features BAB +11/+6/+1, iterative attacks, *+2 Keen Rapier*, equipped skill tricks (*Acrobatic Backstab*, *Spot the Weak Point*, *Nimble Stand*, *Sudden Draw*), and full magic equipment suite (AC 24, Touch 17).

### Changed
- **Character Wizard Keyword Search Audit:** Audited and verified deep keyword search across Feats, ACFs, and Skill Tricks within Step 3 of the Character Creation Wizard.

## [6.5.0] - 2026-09-07

### Changed
- **100% D&D 3.5e RAW English Standardization:**
  - **Feat Databases (`js/data/feats/**/*.js`):** Standardized all 12 feat files (Combat, General, Magic across PHB, PHB II, CA, CS). Removed German `benefitDe` and legacy German `appEffect` texts. Mapped `name`, `nameEn`, and `nameDe` to canonical RAW English; mapped `benefit`, `benefitRaw`, and `benefitDe` to canonical RAW English text. Standardized concise English `appEffect` strings.
  - **Spell Databases (`data/spells-*.json`):** Standardized all 4 spell catalogs (`spells-phb.json`, `spells-phb2.json`, `spells-ca.json`, `spells-cs.json`). Set `name: nameEn` and `nameDe: nameEn`. Translated all 35 German spell effect sources (`"Stärke des Stiers"` $\rightarrow$ `"Bull's Strength"`, `"Hast"` $\rightarrow$ `"Haste"`, `"Schild"` $\rightarrow$ `"Shield"`, etc.) so that dice roll breakdowns display pure English.
  - **Engine & Rules (`RulesData.js`, `RulesSpells.js`, `PCFeatsSpells.js`):** Prestige classes standardized to canonical English (*Mystic Theurge*, *Arcane Trickster*, *Dragon Disciple*, *Assassin*, *Shadowbane Inquisitor*). Spell eligibility, prohibited school, and feat validation errors converted to English (*"Not a Spellcaster"*, *"Cannot Learn Spell"*, *"Prohibited School"*).
  - **UI & Dialog Cleanups:** Removed German subtitles, alternate name inputs, and fallback strings across `FeatScrollDialog`, `SpellCompendium`, `SpellbookTab`, `SpellPreparation`, `SpellCreatorDialog`, `SpellDetailsDialog`, `SpellScrollDialog`, and `SkillTrickDetailsDialog`.
  - **Character Wizard & Alignment:** Updated alignment select dropdown in `Step1RaceName` to pure canonical English (*Lawful*, *Neutral*, *Chaotic*, *Good*, *Neutral*, *Evil*). Translated prestige class prerequisite checking and confirmation dialogs in `LevelHeaderAndStats` to English.
  - **Print Layouts:** Standardized `PrintPage2SkillsFeatures`, `PrintPage3EquipmentArmory`, and `PrintPage4SpellsCompanion` to prioritize canonical English names and rule descriptions.

### Fixed
- **Test Suite Updates:** Updated `Tests/spell_eligibility_validation.test.js` to assert canonical English error messages. Fixed JSX closing tag in `PCSpellCompendium.tsx`.

## [6.4.1] - 2026-09-05

### Added
- **Core, CAd, CS & PHB II Feats Catalog Expansion:**
  - Integrated over 100 missing feats across Combat, General, and Magic categories from Player's Handbook, Player's Handbook II, Complete Adventurer, and Complete Scoundrel (luck feats excluded).
- **Class Feature Feats & Slot Mechanics:**
  - Automated `(Fixed)` slots in Character Creation Wizard and Level-Up Assistant for mandatory class-granted feats (Shadowbane Inquisitor 3, Ranger 1/3, Monk 1, Wizard 1, Duskblade 2, Knight 2, Dragon Shaman 2).
  - Automated `(Class Choice)` slots for restricted selections (Ranger Combat Styles, Monk Bonus Feats).
  - Added visual `🛡️ Class Feature` badge in the feat selection compendium.
- **Skill Point Tracking & UI Guidance:**
  - Added amber/gold visual highlight (`borderLeft: 3.5px solid #b8860b`) for skills with ranks from previous levels in the creation wizard and level-up dialog.
  - Universal `spent` points tracking (`pc.skills[id].spent`) across character sheet, wizard, and level-up adapter, preserving cross-class cost investments (2 pts/rank).

### Fixed
- **Prestige Class Base Skill Lookup:** Added all prestige classes to `CLASS_BASE_SKILLS` in `RulesData.js` and added dynamic fallback to `CLASSES_LIST.find()?.skillBase`.
- **Prerequisite Validation Hardening (`feats-data.js`):** Support for both `name`/`value` and `skill`/`ranks` formats, preventing `undefined.split()` TypeError. Added dynamic parsing for `special` requirements (`sneak attack +Xd6`, `turn undead`, `bardic music`, `evasion`, etc.).

## [6.4.0] - 2026-09-03

### Added
- **D&D 3.5e Core Deities Registry (`js/data/deities-data.js`):**
  - Integrated all 19 Core Greyhawk deities (Pelor, Kord, Moradin, Heironeous, St. Cuthbert, Wee Jas, Boccob, Fharlanghn, Obad-Hai, Olidammara, Ehlonna, Hextor, Nerull, Vecna, Erythnul, Gruumsh, Corellon Larethian, Garl Glittergold, Yondalla) plus abstract philosophical worship (`"none"`).
  - Configured each deity with alignment, domain portfolios, favored weapons, titles, and descriptions.
  - Implemented `isAlignmentWithinOneStep` adhering strictly to D&D 3.5e RAW Manhattan distance on the 3x3 alignment grid.
- **D&D 3.5e Core Cleric Domains Engine (`js/data/domains-data.js`):**
  - Integrated all 22 Core PHB Domains: *Air, Animal, Chaos, Death, Destruction, Earth, Evil, Fire, Good, Healing, Knowledge, Law, Luck, Magic, Plant, Protection, Strength, Sun, Travel, Trickery, War, Water*.
  - Full domain definitions with granted powers descriptions and complete spell progressions (Levels 1–9).
  - 100% audit of all 198 domain spells: imported 44 missing Core spells into `spells-phb.json` with SRD metadata, casting profiles, and class spell lists.
- **Cleric Spell Preparation & Domain Slots Engine (`RulesSpells.js`, `SpellSlotCalculator.js`, `SpellPreparation.js`):**
  - Added `+1` Domain Slot per spell level (1st–9th) for Clerics when base slots > 0.
  - Domain spell eligibility: Clerics can learn and cast domain spells that originate from outside the Cleric spell list (e.g. *Fly* from Travel, *Barkskin* from Plant).
  - Non-cleric domain spells are strictly designated for domain slots.
  - Tracked `isDomain: boolean` on prepared spells and enforced 1-domain-spell-per-level cap.
- **Rich User Interface Enhancements:**
  - `ClericFeaturesCard.tsx`: Dedicated interactive deity selector with alignment compatibility advice, domain 1 & 2 selectors, granted powers, and 1-9 domain spell lists.
  - `PrepareSpellDialog.tsx`: Contextual domain slot detection with a dedicated "Prepare in Domain Slot ([Domain] [Lvl])" checkbox and real-time availability feedback.
  - `PCSpellPreparation.tsx`: Visual domain slot display (`☀️ [D]` badge, crimson parchment accents, cast/unprepare actions).
  - `PCSpellCompendium.tsx`: Domain badges on spells with green highlight if accessible through the character's chosen domains.
  - `SpellDetailsDialog.tsx`: Added `Domains:` row in metadata grid with direct indication of cleric domain availability.
  - `PCHeaderInfo.tsx` & Print Sheets (`PrintPage1CoreCombat.tsx`, `PrintPage4SpellsCompanion.tsx`): Displays deity and chosen domains in header and formats domain-prepared spells with `[D]` prefix on exported print sheets.
- **Automated Test Suite Expansion (`Tests/cleric_domains.test.js`):**
  - Added 5 comprehensive automated tests verifying the One-Step alignment rule, domain database integrity (all 198 spells exist), cleric slot calculations, Travel domain cross-class access, and domain preparation tracking. All 330 test suites are passing.

## [6.3.1] - 2026-09-03

### Fixed
- **Spell Eligibility & Learning Validation Engine (`RulesSpells.js`):**
  - Implemented `validateSpellLearnEligibility` to guard spell learning in all dialogs and compendiums against class mismatch, caster level caps, and prohibited schools.
  - Hardened `isSpellEligibleForPC`: removed permissive fallback for missing `classLevels` and enforced strict spellcasting class check (non-casters cannot learn spells; Paladin/Ranger unlocked at CL 4+).
  - Added `getSpellClassLevels` helper with seamless fallback to `classes` and `level`.
  - Refactored `checkSpellKnownLimit` with `countLearnedSpellsForClass` helper to eliminate duplication.
- **Spell Data Normalization Across All Books:**
  - Added missing `classLevels` arrays for all spells in `spells-phb2.json` (*Arcane Turmoil*, *Dimension Hop*, *Chimeric Curve*, *Evard's Menacing Tentacles*, *Ray of Deanimation*, *Seeking Ray*), `spells-ca.json` (*Baleful Transposition*, *Arrow Mind*, *Aura of Evasion*, *Blindsight*, *Sniper's Eye*), `spells-phb.json` (Alignment Domain spells), and `spells-cs.json`.
- **UI Guardrails & Reactive Guidance (`PCSpellCompendium.tsx` & `SpellDetailsDialog.tsx`):**
  - Fixed filter checkbox *"Only show spells matching my class & level"* to strictly exclude foreign class spells.
  - Visually dimmed ineligible spells in browsing mode and hooked `[+ Book]` to informative explanation dialogs.
  - Updated `SpellDetailsDialog` footer to render class-ineligibility reasons and prevent invalid additions.
- **Test Suite Expansion:**
  - Added `Tests/spell_eligibility_validation.test.js` (5 test suites verifying cross-class restrictions, non-caster blocking, and auditing all 461 spells for valid `classLevels`). Total test suite now stands at 325 passing tests.

## [6.3.0] - 2026-09-03

### Added
- **Complete Spellbook Overhaul (PHB, PHB II, Complete Adventurer):**
  - **461 Total Spells:** Fully cataloged, validated, and tested across all four spellbooks (`spells-phb.json`, `spells-phb2.json`, `spells-ca.json`, `spells-cs.json`).
  - **Missing PHB Spells Restored:** Added *Cure Minor Wounds*, *Inflict Minor Wounds*, *Read Magic*, *Daze*, *Know Direction*, and *Comprehend Languages* with full SRD rules text and casting profiles.
  - **Player's Handbook II Expansion:** Integrated complete catalog including *Alter Fortune*, *Celerity* series (*Lesser*, *Standard*, *Greater*), *Deflect* series, *Heart of X* series (*Air*, *Water*, *Earth*, *Fire*), *Kelgore's* series (*Fire Bolt*, *Grave Mist*), *Chain Missile*, *Energy Aegis*, *Stay the Hand*, *Hesitate*, *Chasing Perfection*, *Vertigo Field*, *Legion of Sentinels*, *Sure Strike*, *Blade Brothers*.
  - **Complete Adventurer Expansion:** Integrated complete catalog including *Iron Silence*, *Wraithstrike*, *Sniper's Shot*, *Guided Shot*, *Critical Strike*, *Bladeweave*, *Sonic Weapon*, *Arrow Mind*, *Wild Instincts*, *Tactical Teleportation*.
  - **Complete Descriptions:** Added missing SRD rules descriptions for 10 previously empty PHB spells (*Analyze Dweomer*, *Animate Dead*, *Antilife Shell*, *Bless Weapon*, *Disrupting Weapon*, *Helping Hand*, *Holy Smite*, *Refuge*, *Repulsion*, *Wall of Force*).
  - **Automated Spellbook Test Suite:** Added `Tests/spellbooks_audit.test.js` validating structural integrity, school metadata, level assignments, and description completeness.
- **Complete Adventurer Feats Catalog:**
  - Added ~60 Complete Adventurer feats across Combat, General, and Magic domains.

### Fixed
- **Spell & Feat Parchment Popups Visual Harmonization (`SpellDetailsDialog.tsx` & `SpellScrollDialog.tsx`):**
  - Redesigned the spell details dialog to match the Ancient Parchment design of `FeatScrollDialog.tsx` (`#f4e8c1` parchment background, `#8b1a1a` red borders, gold dashed inner frame, 540px width, 54vh scrollable height).
  - Enhanced metadata grid (School, Level, Casting Time, Components, Range, Duration, Saving Throw, Spell Resistance, Target/Area/Effect, Classes).
  - Unified action buttons (`[Learn]`, `[Unlearn]`, `[Close]`) with backdrop click-to-close behavior.
- **D&D 3.5e RAW General Feat Slot Progression Formula (`RulesFeats.js` & `PCFeatsTab.tsx`):**
  - Fixed mathematical progression formula from `1 + Math.floor((level - 1) / 3)` to RAW `1 + Math.floor(level / 3) + (isHuman ? 1 : 0)`.
  - Characters at level 6 now correctly receive 3 general feat slots (levels 1, 3, 6).
- **Prerequisite Evaluation Engine & Human-Readable Labels (`RulesFeats.js` & `feats-data.js`):**
  - Replaced technical selector IDs with clean human-readable dictionaries (`SKILL_NAMES_MAP`, `CLASS_NAMES_MAP`).
  - Added full evaluation for custom class features: *Trapfinding*, *Favored Enemy*, *Smite Evil*, *Evasion*, *Rage*, *Ki Strike*, *Turn Undead*, *Bardic Music*, *Wild Shape*, *Spontaneous Arcane Spells*, *Familiar*.
- **Feat Management & Reactivity (`FeatScrollActions.tsx`, `useCombatState.ts`, `PCFeatsSpells.js`):**
  - Decoupled Learn/Unlearn action branches so learned feats always provide `[Unlearn Feat]` and stackable feats offer both `[Unlearn]` and `[Learn Another]`.
  - Fixed in-place array mutation in `addPCFeat`/`removePCFeat` to trigger immediate React re-renders in `PCFeatsTab`.
- **Malformed PHB Spell Keys:**
  - Renamed 6 OCR/parser-corrupted keys: `enchantment_compulsion_` $\rightarrow$ `aid`, `enchantment_compulsion_mind_` $\rightarrow$ `animal_messenger`, `enchantment_compulsion_fear_mind_` $\rightarrow$ `bane`, `enchantment_compulsion_language_` $\rightarrow$ `command`, `illusion_phantasm_mind_affecting_` $\rightarrow$ `nightmare`, `enchantment_compulsion_death_` $\rightarrow$ `power_word_kill`.
  - Cleaned swallowed tail header text from 300+ spell descriptions.
- **Character Creation Wizard Multiclass Feat Resolution (`FeatSlotsSidebar.tsx` & `Step3LevelConfig.tsx`):** Fixed multiclass character creation soft-lock where class-granted bonus feats (such as *Scribe Scroll* for Wizard 1) were unpopulated in draft state, rendered as unclickable `— Select —`, and blocked level progression. Added automatic `defaultFeat` population, visual `✓ Fixed` indicators, and step validation bypass.
- **Anima-Construct Race Selection (`PCClassesManager.tsx` & `PCHeaderInfo.tsx`):** Restored the *Anima-Construct* (Living Construct) race option in the Player Sheet race dropdown selector and character header display.
- **Character Creation Wizard Save Finalization (`wizardSaveHelper.ts` & `helpers.ts`):** Fixed runtime `TypeError` on clicking `✦ Create & Save` by harmonizing `allSkills` and `allSkillTricks` return signatures in `getCompletedDraftPCState` and adding defensive iterable fallbacks.

---

## [6.2.2] - 2026-09-03

### Fixed
- **D&D 3.5e RAW Ability Modifier Calculation (`Combatant.getAttributeMod`):** Fixed attribute modifier calculation for scores 1–9 by replacing the flawed ternary lookup table with the universal mathematical rule `Math.floor((score - 10) / 2)` (RAW PHB p.8), correctly resolving scores 3–5 to `-4` and `-3` instead of off-by-one errors. Added full regression test suite in `Tests/attribute_modifiers_raw.test.js`.
- **Error Boundary Auth Persistence (`ErrorBoundary.tsx`):** Fixed crash recovery reset to selectively remove only application state keys (`dd_combatsheet_state`, `dd_active_character_id`, `dd_active_campaign_id`) instead of executing `localStorage.clear()`, preserving user authentication sessions in Supabase.
- **Resilient Spell Database Loading (`spells.js`):** Upgraded `loadSpells()` to use `Promise.allSettled()`, ensuring supplemental book network/CDN dropouts do not block core PHB/PHB2 spell databases from loading.
- **Printable Folio Spell Effect Summaries (`PrintPage4SpellsCompanion.tsx`):** Added `formatSpellSummary()` to parse long spell descriptions into concise, 1-line Effect Summaries (max ~85 characters with word-boundary ellipsis and tooltip), preventing table row bloat and preserving the strict 296mm A4 print layout.
- **Root Application Type Safety (`App.tsx` & `combat.ts`):** Removed `as any` cast on `useCombatState()`, strictly typed `SessionInfo.role` to encompass all valid role states (`host`, `dm`, `player`, `client`, `choice`, `wizard`), and typed root content as `React.ReactNode`.
- **Bilingual Stacking & Spell Slot Dialogs (`BuffRules.js`):** Standardized all remaining alert, confirm, and prompt dialogs in `activateBuffByKey()` to English D&D 3.5e RAW terms (`Spell Slot Expended`, `Stacking Conflict`, `Buff Overridden`, `Caster Level`, `No Available Spell Slots`, `Cast Spell?`).
- **Standardized Duration Parsing (`BuffRules.js`):** Enhanced `calculateDurationRounds()` with comprehensive regular expression recognition supporting all standard D&D 3.5e SRD duration increments (`round/level`, `10 min./level`, `min./level`, `rounds`, `minutes`).
- **CQS Clarification & Default Character Name (`state-core.js`):** Documented the bootstrap side-effect of `getActivePC()` via JSDoc `@sideEffects` and updated the default fallback character moniker to `'Adventurer'`.

---

## [6.2.1] - 2026-09-02

### Fixed
- **Typography & Accessibility (`Roboto`):** Preserved accessible sans-serif `Roboto` as the primary body font while eliminating rendering artifacts, blurry edges, and kerning jitter through `-webkit-font-smoothing: antialiased`, `-moz-osx-font-smoothing: grayscale`, and `text-rendering: optimizeLegibility`.
- **Overlay & Popup Scaling Architecture:** Restored unified overlay transform scaling rule in `css/popups.css` across all dialogs (`#featScrollOverlay`, `#spellScrollOverlay`, etc.) while removing duplicate inline scale in `DialogOverlay.tsx`, preventing both miniature unscaled popups and 2.56x double-scaled alerts.
- **Feats Typography & Accessibility:** Increased feat card titles and benefits from 8.5px/9px to 10.5px for comfortable readability and tablet-first touch inspection.
- **Creation Wizard Ergonomics:** Capped desktop creation wizard scale to 1.2 to preserve balanced proportions on high-resolution screens.

---

## [6.2.0] - 2026-09-02

### Added
- **Printable Character Sheet Folio (A4 / PDF Export):** Authentic D&D 3.5e 4-page character folio accessible via System Options (`PrintableCharacterSheetModal.tsx`).
  - **Page 1 (Core Combat & Defenses):** Character header, HP/Wounds, Base Stats & Modifiers, Armor Class breakdown, Saving Throws with conditional modifiers, Initiative, BAB, Weapons & Strike card attacks matrix.
  - **Page 2 (Skills & Class Features):** Full 45-skill matrix with cross-class markers and synergy notes, learned feats compendium, and special abilities/ACFs.
  - **Page 3 (Equipment & Armory):** Equipped armor/shields with ACP/check penalties, magic item & belt slots, ammunition, money purse, and carrying capacity/encumbrance tracking.
  - **Page 4 (Spells & Companion / Familiar):** Prepared/spontaneous spell slots per day with bonus slots & save DCs, active buff list, and dedicated companion sub-sheet.
  - **Print Layout Engine:** Pixel-perfect CSS page budget (`296mm` height, zero margin `@page`, `@media print` isolation) eliminating blank pages and browser header/footer clipping.
- **ACF Conflict Resolution & Swapping:** Enhanced ACF selection in Wizard and Level-Up with mutual exclusion detection and one-click swapping when replacing the same base class feature.
- **Automated Printable & ACF Tests:** Added Vitest integration tests in `src/__tests__/PrintableCharacterSheet.test.tsx` and `src/__tests__/ACFRestrictions.test.tsx`.

---

## [6.1.0] - 2026-09-02

### Added
- **Guided Level-Up Assistant (`LevelUpDialog`):** Interactive step-by-step advancement for existing characters directly on the Player Sheet.
  - Reuses existing Wizard sub-components for Skills (`SkillsTabContent`), Skill Tricks (`SkillTricksTabContent`), Feats (`FeatsTabContent`), and ACFs (`ACFsTabContent`).
  - Automatic milestone detection: +1 Ability score increase (levels 4, 8, 12, 16, 20), general feats (levels 3, 6, 9, 12, 15, 18), and class bonus feats.
  - HP gain calculator (+ CON modifier) and transactional state persistence via `CombatState.updatePCBatch()`.
  - Prominent `+ Level Up` triggers in [`PCHeaderInfo.tsx`](file:///c:/Users/styles/PRIVATE/TheCombatant/TheCombatant/src/components/player/header/PCHeaderInfo.tsx) and [`PCClassesManager.tsx`](file:///c:/Users/styles/PRIVATE/TheCombatant/TheCombatant/src/components/player/attributes/PCClassesManager.tsx).
- **Automated Level-Up Tests:** Added 4 Vitest unit and integration test cases in `src/__tests__/LevelUp.test.tsx`.

---

## [6.0.0] - 2026-09-02

### Added
- **Full UI Modularization (Option A):** Refactored all 13 oversized UI components into focused, maintainable domain sub-components (`<= 450 lines` per file across all 144 UI component files).
- **Vitest & React Testing Library Integration:** Added automated UI testing suite (`npm run test:ui`) with 14 passing component tests for `PlayerSheet`, `CharacterWizard`, and `DialogContext`.
- **Prestige Classes Engine:** Dedicated D&D 3.5e RAW rules modules for 6 core prestige classes (Arcane Trickster, Assassin, Battle Trickster, Eldritch Knight, Shadowbane Inquisitor, Spellwarp Sniper).
- **Zero-Overhead Logger:** Introduced `src/utils/logger.ts` for clean environment-gated logging.
- **Service Worker Precache Enhancement:** Updated precache manifest ensuring 100% offline availability for 18 production assets.

### Changed
- **Vite Build Chunking:** Configured `manualChunks` in `vite.config.ts` separating vendor libraries, state core, and UI bundles for zero runtime latency.
- **Strict Typing:** Eliminated 100% of `@ts-ignore` directives across the codebase with full TypeScript definitions (`src/types/combat.ts` and `src/types/core-modules.d.ts`).
- **Declarative Dialogs:** Replaced imperative modal bridges with unified `DialogContext` and `useDialog()` hook.

### Security
- Enforced 100% DOMPurify HTML sanitization across all `dangerouslySetInnerHTML` occurrences.

---

## [5.1.0] - 2026-08-20

### Added
- **Multi-Character Library (Roster):** Create, duplicate, delete, and switch between multiple characters with instant zero-loss local/cloud hydration.
- **DM Multi-Campaign Dashboard:** Manage distinct campaign encounters, generate 8-character invite codes, and isolate active combatants per campaign.
- **Supabase Cloud Sync & Realtime:** Replaced legacy WebRTC with Supabase PostgreSQL JSONB storage and low-latency (<30ms) Realtime WebSocket channels.

---

## [4.0.0] - 2026-06-15

### Added
- **Digital Character Creation Wizard:** 4-step wizard with 74-point buy attribute distribution, level progression loop, and feat prerequisite validation.
- **Wild Shape System:** One-click animal transformations (Wolf, Leopard, Bear) with dynamic attribute overrides and natural attacks management.
- **Tactical Belt & Magic Item Slots:** Dedicated slots for quick-use potions, scrolls, wands, and magic items with daily charge tracking.

---

## [3.5.0] - 2026-04-10

### Added
- **D&D 3.5e RAW Rules Engines:** Complete integration of BAB sequences, Two-Weapon Fighting penalties, Power Attack slider, and modifier stacking.
- **Animal Companion & Familiar Sheets:** Embedded sub-sheets with stats linked directly to class levels.
- **Ancient Parchment UI Aesthetics:** Custom theme tokens, Diablo-style HP health globe, and responsive mobile/tablet layout.

---

## [1.0.0 - 3.0.0] - Legacy Milestones
*Detailed commit-level history and legacy release tags for versions v1.0 through v3.0 are maintained in the Git repository history.*
