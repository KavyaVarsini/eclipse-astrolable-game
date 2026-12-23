# Testing & Quality Improvement Progress Log

Repository: `g1721-eclipse-astrolabe` (G1721 – Eclipse Astrolabe)  
Branch: `main`  
Previous Commit Count: 14 (baseline HEAD: `3f9de18`)  
Target Additional Commits: 22 (minimum 5-minute interval between consecutive commits)

---

## Additional Commits Log

### Additional Commit 1
- **Commit hash:** `3208555`
- **Commit message:** `test: Verify landing page navigation and buttons`
- **Feature tested:** Landing page (`#menu-screen`), Start/Play button (`#btn-play`), Select Observatory (`#btn-levels`), How to Play (`#btn-how`), Audio & Settings (`#btn-settings`), Install App (`#btn-install`), Fullscreen toggle (`#btn-menu-fullscreen`), Level Intro Home navigation (`#btn-intro-back`), and modal `[data-close]` controls.
- **Issues identified:** `src/main.js` had duplicate `initPwaInstall(...)` and `window.addEventListener('load', ...)` calls inside `requestAnimationFrame(frame)`, causing `#btn-install` to be re-hidden and listeners duplicated on every animation frame while on the landing page.
- **Fixes applied:** Removed the duplicate `initPwaInstall` and service-worker registration block inside `frame(now)` in `src/main.js`; added `tests/landing.test.js` verifying all landing page controls, `[data-close]` targets, home navigation, and absence of frame-loop listener leaks.
- **Testing result:** Passed (`npm test`: 32/32 tests passing across 12 suites).
- **Actual commit timestamp:** `2026-12-09 18:37:38 +0530`
- **Next eligible commit time:** `2026-12-09 18:42:38 +0530`

### Additional Commit 2
- **Commit hash:** `13dd1b1`
- **Commit message:** `test: Verify demo and tutorial interactions`
- **Feature tested:** Level Intro screen (`#intro-screen`) and 5-step Pre-Game Site Briefing spotlight tutorial (`src/ui/briefing.js`) — starting briefing, step navigation (`Next →`, `← Back`, step dots), keyboard shortcuts, replaying/restarting briefing, skipping/exiting briefing, and transitioning into active gameplay (`GAME_STATES.PLAYING`).
- **Issues identified:** (1) Capture-phase `keydown` listener in `SiteBriefing` intercepted `Space`/`Enter` even when focus was on `Skip Briefing`, `← Back`, or a step dot button, forcing `this.next()` instead of activating the focused control. (2) `_renderStep()` called `requestAnimationFrame` unconditionally without checking environment support.
- **Fixes applied:** Added focused-button delegation in `SiteBriefing._bindEvents()` so `Space`/`Enter` activates focused Skip/Back/dot buttons cleanly without leaking; guarded `requestAnimationFrame` in `_renderStep()`; expanded `tests/briefing.test.js` with full interactive `SiteBriefing` navigation, restart, exit, and keyboard tests.
- **Testing result:** Passed (`npm test`: 33/33 tests passing across 12 suites).
- **Actual commit timestamp:** `2026-12-09 18:49:30 +0530`
- **Next eligible commit time:** `2026-12-09 18:54:30 +0530`

### Additional Commit 3
- **Commit hash:** `88bf53a`
- **Commit message:** `test: Validate main menu functionality`
- **Feature tested:** All Main Menu and Pause Menu navigation transitions (`Begin Expedition`, `Select Observatory`, `How to Play`, `Audio & Settings`, level card selection, `Enter Observatory`, HUD Pause, Pause -> How/Settings/Main Menu, and settings synchronization).
- **Issues identified:** (1) `Begin Expedition` (`#btn-play`) read an initial startup snapshot of `save.unlockedLevel` rather than refreshing from `loadSaveData()`. (2) `showMainMenu()` closed result modals (`dialogPause`, `dialogComplete`, `dialogGameover`, `dialogVictory`) but did not ensure `dialogLevels`, `dialogHow`, or `dialogSettings` were closed if open during a menu reset.
- **Fixes applied:** Updated `showMainMenu()` in `src/main.js` to also close `dialogLevels`, `dialogHow`, and `dialogSettings` when open; refreshed `save = loadSaveData()` on `#btn-play` click; added `tests/menu.test.js` covering all menu, settings, and pause screen/state transitions.
- **Testing result:** Passed (`npm test`: 34/34 tests passing across 13 suites).
- **Actual commit timestamp:** `2026-12-09 19:06:43 +0530`
- **Next eligible commit time:** `2026-12-09 19:11:43 +0530`

### Additional Commit 4
- **Commit hash:** `b835fa2`
- **Commit message:** `test: Verify game progression and selection controls`
- **Feature tested:** Level selection grid (`#dialog-levels`), `getLevelById`, `recordLevelCompletion` progression unlocking, best score/star preservation on replay, and Act 4 completion flag.
- **Issues identified:** No functional bugs found in `populateLevelGrid()` or `recordLevelCompletion()`; added dedicated unit tests for level lookup fallback, unlock progression, and replay score/star preservation.
- **Fixes applied:** Added `tests/levelSelection.test.js` covering all 4 levels, invalid-id fallback, unlock progression, and replay high-score/star preservation.
- **Testing result:** Passed (`npm test`: 36/36 tests passing across 14 suites).
- **Actual commit timestamp:** `2026-12-22 18:37:43 +0530`
- **Next eligible commit time:** `2026-12-22 18:42:43 +0530`

### Additional Commit 5
- **Commit hash:** `86e53a3`
- **Commit message:** `test: Validate core gameplay mechanics`
- **Feature tested:** Core gameplay loop — Star-Chart Fragment collection, Telescope bearing observation, Optical Mirror rotation (`E` snap & `Q`/`R`), Sub-Astrolabe & Main Astrolabe calibration, and Control Beacon prerequisite gating.
- **Issues identified:** (1) Standing beside `sub_astrolabe` in Act 3 did not allow `Q`/`R` ring rotation outside the modal (`nearbyInteractable.kind === 'astrolabe'` only). (2) `validateActiveAstrolabe()` emitted completion burst particles at `astrolabePos` even when solving `subAstrolabe`.
- **Fixes applied:** Updated `src/engine/game.js` to support `Q`/`R` rotation for both `astrolabe` and `sub_astrolabe` and emit burst particles at `subAstrolabePos` when solving `subAstrolabe`; added `tests/coreGameplay.test.js`.
- **Testing result:** Passed (`npm test`: 38/38 tests passing across 15 suites).
- **Actual commit timestamp:** `2026-12-22 18:42:52 +0530`
- **Next eligible commit time:** `2026-12-22 18:47:52 +0530`

### Additional Commit 6
- **Commit hash:** `48c9828`
- **Commit message:** `test: Verify player controls and input handling`
- **Feature tested:** `InputManager` keyboard (`A/D/W/S/Arrow/Space/E/Q/R`), mouse pointer coordinate mapping (`1280x720` logical viewport), `justPressed` / `justClicked` per-frame lifecycle, `blur` reset, and multi-touch virtual key handling.
- **Issues identified:** No functional bugs found in `InputManager` or `TouchControls`; added automated coverage for keyboard, mouse pointer, `blur` reset, and simultaneous multi-touch input.
- **Fixes applied:** Expanded `tests/input.test.js` with keyboard, mouse logical coordinate, `endFrame()`, and `blur` reset tests.
- **Testing result:** Passed (`npm test`: 39/39 tests passing across 15 suites).
- **Actual commit timestamp:** `2026-12-22 18:50:50 +0530`
- **Next eligible commit time:** `2026-12-22 18:55:50 +0530`

### Additional Commit 7
- **Commit hash:** `4715b35`
- **Commit message:** `test: Verify interactive game elements`
- **Feature tested:** In-game HUD action buttons (`#btn-hud-map`, `#btn-minimap-close`, `#btn-hud-fullscreen`, `#btn-hud-mute`, `#btn-hud-pause`), Telescope modal controls (`#btn-tel-record`, `#btn-tel-close`), and Astrolabe modal controls (`#btn-astro-engage`, `#btn-astro-close`, ring rows).
- **Issues identified:** No non-functional buttons or missing bindings found; all in-game interactive controls respond as designed.
- **Fixes applied:** Added `tests/interactiveElements.test.js` verifying all in-game interactive elements and instrument modal button handlers.
- **Testing result:** Passed (`npm test`: 41/41 tests passing across 16 suites).
- **Actual commit timestamp:** `2026-12-22 19:35:25 +0530`
- **Next eligible commit time:** `2026-12-22 19:40:25 +0530`

### Additional Commit 8
- **Commit hash:** `a0665d7`
- **Commit message:** `test: Validate game state transitions`
- **Feature tested:** `GameSession` state machine (`LEVEL_INTRO`, `SITE_BRIEFING`, `PLAYING`, `PAUSED`, `TELESCOPE`, `ASTROLABE`, `GAME_OVER`, `LEVEL_COMPLETE`, `VICTORY_CINEMATIC`, `VICTORY`).
- **Issues identified:** No invalid state transitions found; all state transitions and Escape key exits behave as designed.
- **Fixes applied:** Added `tests/gameState.test.js` covering all state transitions including `VICTORY_CINEMATIC` -> `VICTORY` progression.
- **Testing result:** Passed (`npm test`: 43/43 tests passing across 17 suites).
- **Actual commit timestamp:** `2026-12-22 19:52:04 +0530`
- **Next eligible commit time:** `2026-12-22 19:57:04 +0530`

### Additional Commit 9
- **Commit hash:** `43cd77c`
- **Commit message:** `test: Verify timer and progress tracking`
- **Feature tested:** Dawn Countdown timer accuracy (`dawnTimeLeft`, `getDawnProgress()`), pause/resume freezing, and live objective progress tracking (`getCurrentObjectiveText()`).
- **Issues identified:** No timer drift or progress-tracking bugs found; countdown freezes cleanly during `PAUSED` and resumes accurately.
- **Fixes applied:** Added `tests/timerProgress.test.js` covering timer accuracy, pause/resume behavior, and all objective progression stages.
- **Testing result:** Passed (`npm test`: 45/45 tests passing across 18 suites).
- **Actual commit timestamp:** `2026-12-22 20:21:08 +0530`
- **Next eligible commit time:** `2026-12-22 20:26:08 +0530`
