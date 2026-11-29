# lowrideliferadio.com

Public GitHub Pages site for [Lowride Life Radio](https://lowrideliferadio.com).

This repo holds the live static build at the repository root (`CNAME` + `.nojekyll`).
Pages is served from the `main` branch, folder `/` (root). There are no server secrets in this tree.

The player streams from `https://stream.lowrideliferadio.com` (HTTPS on port 443).

## F4 listener globe (The Lowride World)
- `js/globe.js`: three.js Earth in space (same construction as the Dungeon Sampler World Radio globe): NASA Blue Marble day map, Black Marble
  city lights on the real night side, clouds, ocean glint, #7EC8E3 atmosphere, stars, slow auto-spin, drag to turn (vertical page scroll stays native).
  three.js r171 (MIT) is vendored in `js/vendor/three-r171/` and lazy-loaded via dynamic `import()` when #map is near; textures in `assets/earth/` (see CREDITS.txt).
  Dots come only from `/api/public/map` via `ETB_GLOBE.setPoints`. No WebGL -> the flat atlas below is shown instead.

### Flat atlas fallback
- Base art: `assets/map/world-atlas-{1200,2000}.webp`, rendered by `tools/render_world_atlas.py` from Natural Earth's public-domain
  *Cross Blended Hypso with Shaded Relief and Ocean Bottom* raster (HYP_LR_SR_OB_DR). Winkel Tripel main map, Lambert azimuthal polar insets.
- Listener dots come only from `GET /api/public/map` (city-level points from the stream API); `js/app.js` projects them with the same math.
  No points are drawn unless the API returns them. Refreshes every 60 s while the page is visible.

## Deck volume (extra gain)
The deck volume keys go past 100% (up to 2.5×) for quiet phone speakers. 0–100% is a linear gain (100% = the stream at unity). Above 100% a makeup GainNode, DynamicsCompressor limiter, and soft-clip sit in the Web Audio graph *after* the EQ and *before* the visualizer analysers. The phone's own volume is unchanged. Default for new visitors is 100%, not boost. Remembered as `etb.vol` in localStorage.
