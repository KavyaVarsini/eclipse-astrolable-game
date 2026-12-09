# Testing & Quality Improvement Progress Log

Repository: `g1721-eclipse-astrolabe` (G1721 – Eclipse Astrolabe)  
Branch: `main`  
Previous Commit Count: 14 (baseline HEAD: `3f9de18`)  
Target Additional Commits: 22 (minimum 5-minute interval between consecutive commits)

---

## Additional Commits Log

### Additional Commit 1
- **Commit hash:** (pending commit)
- **Commit message:** `test: Verify landing page navigation and buttons`
- **Feature tested:** Landing page (`#menu-screen`), Start/Play button (`#btn-play`), Select Observatory (`#btn-levels`), How to Play (`#btn-how`), Audio & Settings (`#btn-settings`), Install App (`#btn-install`), Fullscreen toggle (`#btn-menu-fullscreen`), Level Intro Home navigation (`#btn-intro-back`), and modal `[data-close]` controls.
- **Issues identified:** `src/main.js` had duplicate `initPwaInstall(...)` and `window.addEventListener('load', ...)` calls inside `requestAnimationFrame(frame)`, causing `#btn-install` to be re-hidden and listeners duplicated on every animation frame while on the landing page.
- **Fixes applied:** Removed the duplicate `initPwaInstall` and service-worker registration block inside `frame(now)` in `src/main.js`; added `tests/landing.test.js` verifying all landing page controls, `[data-close]` targets, home navigation, and absence of frame-loop listener leaks.
- **Testing result:** Passed (`npm test`: 32/32 tests passing across 12 suites).
- **Actual commit timestamp:** (pending commit)
- **Next eligible commit time:** (pending commit)
