# Litex Arrival Hall — Prototype 01

A standalone Three.js prototype for the first interactive Litex environment.

## Folder structure

```text
arrival-hall-prototype/
├── index.html
├── README.md
└── src/
    ├── main.js
    └── styles.css
```

## Preview

This project uses native JavaScript modules and an import map that loads Three.js from jsDelivr. It must be served over HTTP(S), not opened as a `file://` page.

For GitHub Pages, upload the contents of this folder into a folder named `arrival-hall-prototype` in the portfolio repository. The preview URL will be:

`https://excellight.github.io/Portfolio-website-/arrival-hall-prototype/`

If GitHub Pages is configured to publish the repository root, the `index.html` in this folder is the entry point for that URL.

## Controls

- Drag to look around.
- Pinch to zoom on touchscreens.
- Use Reset View to return to the initial camera.

These are temporary inspection controls for the prototype. The game-style mobile joystick and walking/collision system are a later milestone.

## Current scope

Included: hall architecture, panoramic procedural space window, metallic floor and lighting, two portal structures, central physical doorway and the start of the corridor.

Not included yet: robot guide, animated portal tunnel transitions, cinematic exterior approach/docking sequence, joystick walking, collision boundaries, and live destination links.

The panoramic stars/planet/galaxy artwork is procedurally generated in code so no separate image asset is required.
