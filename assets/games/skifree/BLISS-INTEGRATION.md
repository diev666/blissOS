# SkiFree Web in BLISS

**Local review only.** Publication and inclusion in a shared checkpoint are blocked pending permission to redistribute the original game materials.

- Original SkiFree: Chris Pirih, 1991.
- Three.js remake: Ary Ribeiro, [upstream repository](https://github.com/aryribeiro/skifree).
- Integration: BLISS®.
- Upstream commit: `fcaa71befb5c7926621bad1a0644af498a8a60bd`.
- Static Vite build payload: 584,528 bytes before the review icon, integration notes and separate license files.
- Icon: the transparent PNG supplied by DIEV, reused across all three systems.

Build from the pinned upstream checkout in a temporary directory. Apply `bliss-adapter.patch`, install from the original lockfile using `npm ci --ignore-scripts`, then run `npm run build`. Copy the resulting `index.html` and `assets/` into this integration directory. The patch removes the web language selector and country lookup and exposes the runtime's existing start, pause, restart and language behavior for the shared BLISS iframe shell. It cancels frame scheduling, aborts listeners and releases WebGL on close. Physics, modes, sprites, touch controls and the original local record storage are retained.

The iframe reports readiness after loading its bitmaps. The integration fetches the original 4-bit, uncompressed Windows BMP bytes and decodes them into canvas image data before Three.js texture creation; this avoids relying on WebKit's unsupported BMP image decoding while preserving the original bitmap data and nearest-neighbor textures. The Game Registry owns the ID and credits. BLISS sends its current language to the active iframe without reloading it, and its shared input shield gates input against window focus. There are no BLISS volume controls because the upstream does not provide audio.

`LICENSE` covers the remake code and `LICENSE-THREE.txt` covers the bundled Three.js code. Upstream `NOTICE.md` explicitly excludes the original bitmaps and recovered game tables from the remake's MIT license. Redistribution permission for those materials and the submitted icon has not been verified. The local build contains these materials from upstream. Keep the preview out of published deployments.
