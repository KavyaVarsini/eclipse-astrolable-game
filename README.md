<p align="center">
  <img src="assets/logo.png" alt="G1721 – Eclipse Astrolabe Logo" width="760" />
</p>

<p align="center">
  <a href="https://g1721-eclipse-astrolable-game.vercel.app"><strong>▶ Play Live on Vercel</strong></a> ·
  <span>HTML5 Canvas</span> ·
  <span>ES Modules</span> ·
  <span>Installable PWA</span> ·
  <span>MIT License</span>
</p>

# G1721 – Eclipse Astrolabe

A 2D celestial exploration, optical mirror, star-bearing triangulation, and astronomical puzzle game built from scratch with HTML5, CSS3, ES Modules JavaScript, and HTML5 Canvas.

## Overview

Long ago, four ancient celestial observatories monitored the movement of stars and solar eclipses via the **Eclipse Astrolabe**. When the central instrument fractured, star bearings were scattered across four sky-bound observatories. As sunrise approaches, you play as a young **Celestial Cartographer** who must traverse floating marble balconies, operate telescopes, triangulate star bearings, redirect starlight through rotatable optical mirrors, outmaneuver dynamic solar umbras and crumbling floor tiles, and restore the observatory network before dawn.

## Four Playable Levels

1. **Act I – The Forgotten Observatory (Easy)**  
   Floating marble balconies above a midnight cloud sea. Introduces exploration, star-chart fragments, telescope star-bearing observation, basic mirror alignment, and a 2-ring Eclipse Astrolabe.
2. **Act II – The Shattered Balconies (Medium)**  
   Interconnected floating ruins featuring **2.0-second crumbling floor tiles**, moving astronomical lifts, two separate telescope stations, a dual-mirror optical chain, creeping solar penumbras, and a 3-ring astrolabe.
3. **Act III – The Umbra Labyrinth (Hard)**  
   Inside a colossal celestial dome with **oscillating umbra & penumbra cycles**, telegraphed warning zones, restricted telescope observation windows, a Conduit Sub-Astrolabe, dual spectral beams across three mirrors, and rapid crumbling bridges.
4. **Act IV – The Eclipse Sanctuary (Expert / Final Stage)**  
   The grand celestial sanctuary combining three telescope stations, a four-mirror twin-beam constellation array, rapid crumbling sky-bridges, sweeping solar eclipses, and a **two-stage, 4-ring Grand Eclipse Astrolabe** culminating in the constellation restoration finale.

## Key Features & Polish

- **5-Step Pre-Game Site Briefing:** Interactive spotlight tutorial introducing the live HUD, Dawn Countdown, telemetry, observatory floor, and controls before gameplay starts (replayable from Intro, Pause, or Settings).
- **Interactive Observatory Minimap (`M` / `🗺`):** Toggleable live map showing platforms, moving lifts, crumbling tiles, ladders, camera viewport, uncollected Star-Chart Fragments, Telescopes, Mirrors, Astrolabes, Checkpoints, Beacon, and your position.
- **Off-Screen Objective Pointers:** Pulsing directional edge chevrons guide you toward the next active objective whenever it lies outside the camera viewport.
- **Shareable Victory Summary Card (`Copy Result`):** One-click clipboard summary on Level Complete and Final Victory modals featuring Observatory name, `★` rating, Score, Dawn Time Left, Star Charts, and Umbra Hits.
- **Mobile-Ready & Installable PWA:** Responsive portrait/landscape HUD, multi-touch D-Pad and action buttons with customizable **Touch Button Size / Opacity**, smoother **Auto-Climb Ladders**, pointer-friendly Telescope/Astrolabe controls, Fullscreen toggles, `manifest.webmanifest`, offline-ready `sw.js`, and an Android/Chrome **Install App** prompt.

## Core Mechanics & Instruments

- **Telescope Star Triangulation:** Aim across the sky dome and record **3 intersecting star bearings** to lock target coordinates on the triangulation chart.
- **Optical Mirrors & Prism Apertures:** Rotate mirrors (`Q` / `R`, `E` for +15° snap, or pointer aim) to bounce spectral beams into crystal receptors while avoiding solid blockers.
- **Eclipse Astrolabe Console:** Once triangulation and optics are ready, align concentric brass rings (2 to 4 rings, plus two-stage calibration in Act IV) and press **Engage Alignment**, then activate the **Control Beacon**.
- **Hazards & Dawn Timer:** **Crumbling floor tiles** collapse **2.0 seconds** after being stepped on (and reform after 6.5s); **Penumbra** slows movement, **Solar Umbra** strikes after an amber warning, and reaching `00:00` on the **Dawn Countdown** ends the run.

## Controls

| Key / Input | Action |
| :--- | :--- |
| `A` / `D` or `←` / `→` | Move left / right |
| `Space` | Jump |
| `W` / `S` or `↑` / `↓` | Climb celestial ladders |
| `E` | Interact (Telescope, Astrolabe, Mirror snap, Control Beacon) |
| `Q` / `R` | Rotate nearby Optical Mirrors or Astrolabe Rings |
| `1` – `4` | Select Astrolabe Ring (inside Astrolabe Console) |
| `M` | Toggle Interactive Observatory Minimap |
| `Mouse` / `Touch` | Aim Telescope reticle, drag Astrolabe rings, click/tap to aim mirrors, or use on-screen mobile controls |
| `Esc` | Exit instrument view / Pause |

## Audio & Settings

All preferences and progress (`unlockedLevel`, `bestScores`, `bestStars`) persist automatically in browser `localStorage`:

| Setting | Options / Range | Purpose |
| :--- | :--- | :--- |
| **Master / Music / SFX Volume** | `0% – 100%` + `Mute All` | Adjust synthesized Web Audio music and SFX |
| **Touch Controls** | `Auto` / `Always On` / `Off` | Show on-screen D-Pad & action buttons |
| **Touch Button Size** | `75% – 135%` | Scale mobile D-Pad and action cluster |
| **Touch Opacity** | `35% – 100%` | Adjust on-screen control transparency |
| **Auto-Climb Ladders** | `On` / `Off` | Automatically catch ladders mid-air and center while climbing |
| **Always Show Site Briefing** | `On` / `Off` | Replay the 5-step spotlight tutorial before every launch |
| **Display Mode** | `Enter / Exit Fullscreen` | Toggle fullscreen play on desktop and Android |

## Installing as a Mobile App (PWA)

- **Android / Chrome:** Tap **⬇ Install App** on the Main Menu (or choose **Install app** from the browser menu).
- **iOS Safari:** Tap **Share → Add to Home Screen** for a standalone fullscreen launch.
- **Offline Support:** Powered by [manifest.webmanifest](manifest.webmanifest) and [sw.js](sw.js) with network-first caching.

## Installation & Local Execution

No build tools or external dependencies are required—only a modern browser and Python 3 or Node.js.

```bash
# 1. Clone or enter the project folder
cd g1721-eclipse-astrolabe

# 2. Start a local static web server (ES modules require HTTP)
npm start
# macOS/Linux: python3 -m http.server 8080
# Windows:     python -m http.server 8080
```

Then open **http://localhost:8080** in your browser.

## Running Automated Tests

Requires Node.js v20+ (verified on v25.6.1):

```bash
npm test
```

The test suite (30 tests across 11 suites) verifies character physics, 2.0-second crumbling floor tile timers, moving platform carry, auto-climb ladder grab & centering, optical ray-mirror reflection math, star-bearing triangulation convergence, oscillating umbra/penumbra cycles, dawn timer failure, end-to-end puzzle solvability across all four levels, Site Briefing state/steps, virtual touch input & layout scaling, off-screen objective pointers, interactive minimap rendering, PWA manifest/icon/app-shell integrity, and shareable victory summary formatting.

## Project Structure

```text
g1721-eclipse-astrolabe/
├── index.html              # Responsive viewport, HUD, minimap, touch controls, and <dialog> modals
├── manifest.webmanifest    # Installable PWA manifest
├── sw.js                   # Network-first service worker for offline app-shell caching
├── package.json
├── README.md
├── .gitignore
├── assets/                 # Custom game logo (SVG/PNG) and PWA icons (192px, 512px, SVG)
├── styles/main.css         # Responsive Blood Moon / Crimson Eclipse UI styling
├── src/
│   ├── main.js             # Game loop, screen management, fullscreen, PWA, input & audio wiring
│   ├── core/               # Constants, 2D vector/ray/triangulation math, input, Web Audio synth, save storage
│   ├── engine/             # Physics, optical ray-tracing, astrolabe solver, shadow cycles, particles, session
│   ├── levels/             # Configurations for all 4 observatories
│   ├── render/             # Sky/dawn, world architecture, optics, shadows, character animations, overlays/pointers
│   └── ui/                 # Menu background, HUD, telescope/astrolabe UIs, minimap, briefing, share, touch & PWA install
└── tests/                  # Automated Node unit & level verification tests
```

## License

Licensed under the [MIT License](package.json).
