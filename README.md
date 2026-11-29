# lowrideliferadio.com

Public GitHub Pages site for [Lowride Life Radio](https://lowrideliferadio.com).

This repo holds the live static build at the repository root (`CNAME` + `.nojekyll`).
Pages is served from the `main` branch, folder `/` (root). There are no server secrets in this tree.

The player streams from `https://stream.lowrideliferadio.com` (HTTPS on port 443).

## F4 listener map (The Lowride World)
- Base art: `assets/map/world-atlas-{1200,2000}.webp`, rendered by `tools/render_world_atlas.py` from Natural Earth's public-domain
  *Cross Blended Hypso with Shaded Relief and Ocean Bottom* raster (HYP_LR_SR_OB_DR). Winkel Tripel main map, Lambert azimuthal polar insets.
- Listener dots come only from `GET /api/public/map` (city-level points from the stream API); `js/app.js` projects them with the same math.
  No points are drawn unless the API returns them. Refreshes every 60 s while the page is visible.
