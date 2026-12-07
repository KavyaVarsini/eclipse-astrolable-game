<p align="center">
  <img src="assets/logo.png" alt="G1721 – Eclipse Astrolabe Logo" width="760" />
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

## Controls

| Key / Input | Action |
| :--- | :--- |
| `A` / `D` or `←` / `→` | Move left / right |
| `Space` | Jump |
| `W` / `S` or `↑` / `↓` | Climb celestial ladders |
| `E` | Interact (Telescope, Astrolabe, Mirror snap, Control Beacon) |
| `Q` / `R` | Rotate nearby Optical Mirrors or Astrolabe Rings |
| `1` – `4` | Select Astrolabe Ring (inside Astrolabe Console) |
| `Mouse` | Aim Telescope reticle, drag Astrolabe rings, or click to aim mirrors |
| `Esc` | Exit instrument view / Pause |

## Installation & Local Execution

No build tools or external dependencies are required—only a modern browser and Python 3 or Node.js.

```bash
# 1. Clone or enter the project folder
cd g1721-eclipse-astrolabe

# 2. Start a local static web server (ES modules require HTTP)
npm start
# or: python3 -m http.server 8080
```

Then open **http://localhost:8080** in your browser.

## Running Automated Tests

Requires Node.js v20+ (verified on v25.6.1):

```bash
npm test
```

The test suite verifies character physics, 2.0-second crumbling floor tile timers, moving platform carry, optical ray-mirror reflection math, star-bearing triangulation convergence, oscillating umbra/penumbra cycles, dawn timer failure, and end-to-end puzzle solvability across all four levels.

## Project Structure

```text
g1721-eclipse-astrolabe/
├── index.html              # Responsive viewport, HUD, and native <dialog> instrument interfaces
├── package.json
├── README.md
├── .gitignore
├── styles/main.css         # Celestial navy/gold/cyan UI styling
├── src/
│   ├── main.js             # Game loop, screen management, input & audio wiring
│   ├── core/               # Constants, 2D vector/ray/triangulation math, input, Web Audio synth, save storage
│   ├── engine/             # Physics, optical ray-tracing, astrolabe solver, shadow cycles, particles, session
│   ├── levels/             # Configurations for all 4 observatories
│   ├── render/             # Sky/dawn, world architecture, optics, shadows, character animations, overlays
│   └── ui/                 # Animated menu background, HUD updater, telescope & astrolabe UIs
└── tests/                  # Automated Node unit & level verification tests
```
