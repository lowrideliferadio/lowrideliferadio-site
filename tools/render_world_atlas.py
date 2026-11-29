# Renders assets/map/world-atlas-{1200,2000}.webp for the F4 listener atlas.
# Source: Natural Earth "Cross Blended Hypso with Shaded Relief, Water, Drainages and Ocean Bottom" (HYP_LR_SR_OB_DR, 10m, v2.0.0),
# public domain (https://www.naturalearthdata.com/about/terms-of-use/). Download: https://naciscdn.org/naturalearth/10m/raster/HYP_LR_SR_OB_DR.zip
# Usage: python render_world_atlas.py 2000 final  (needs rasterio, pyproj, scipy, pillow). Constants in js/app.js (WT_SX/WT_SY/POLE) match this layout.
import numpy as np, rasterio, sys
from PIL import Image, ImageDraw, ImageFilter
from scipy.ndimage import map_coordinates
from pyproj import Transformer
W = int(sys.argv[1]) if len(sys.argv) > 1 else 2400
src = rasterio.open('/workspace/llr-map-data/HYP_LR_SR_OB_DR.tif')
DS = 2 if W <= 2400 else 1          # downsample source for speed
R = src.read(out_shape=(3, src.height // DS, src.width // DS)).astype(np.float32)
SH, SW = R.shape[1:]
def sample(lon, lat):
    c = (lon + 180) / 360 * SW - .5; r = (90 - lat) / 180 * SH - .5
    c = np.mod(c, SW)
    return np.stack([map_coordinates(R[i], [r, c], order=1, mode='nearest') for i in range(3)], -1)

def grade(rgb, lat=None):
    # gentle atlas grading: richer ocean blue, a touch more land saturation/contrast
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    ocean = (np.clip((b - np.maximum(r, g) - 4) / 18, 0, 1) * np.clip((228 - rgb.mean(-1)) / 14, 0, 1))[..., None]
    lum = rgb.mean(-1, keepdims=True)
    land = lum + (rgb - lum) * 1.18
    land = (land - 128) * 1.06 + 128
    # ocean: map luminance to a deeper atlas blue ramp (dark trenches -> light shelves)
    t = np.clip((lum - 120) / 125, 0, 1)
    deep = np.array([28, 78, 140.]); shelf = np.array([150, 205, 228.])
    oc = deep + (shelf - deep) * t ** 1.15
    oc = oc * .82 + rgb * .18
    out = land * (1 - ocean) + oc * ocean
    return np.clip(out, 0, 255)

PHI1 = np.arccos(2 / np.pi)
def wintri(lam, phi):
    a = np.arccos(np.cos(phi) * np.cos(lam / 2)); s = np.where(a == 0, 1, np.sin(a) / np.where(a == 0, 1, a))
    return .5 * (lam * np.cos(PHI1) + 2 * np.cos(phi) * np.sin(lam / 2) / s), .5 * (phi + np.sin(phi) / s)
XM, YM = .5 * (np.pi * np.cos(PHI1) + np.pi), np.pi / 2   # 2.5708, 1.5708
PAD = round(W * .02)
S = (W - 2 * PAD) / (2 * XM)
H = round(2 * YM * S + 2 * PAD)
IVORY = np.array([241, 233, 210.])
inv = Transformer.from_pipeline('+proj=pipeline +step +inv +proj=wintri +R=1 +step +proj=unitconvert +xy_in=rad +xy_out=deg')
yy, xx = np.mgrid[0:H, 0:W].astype(np.float64)
X = (xx + .5 - W / 2) / S; Y = (H / 2 - (yy + .5)) / S
lon, lat = inv.transform(X, Y)
lon = np.asarray(lon); lat = np.asarray(lat)
ok = np.isfinite(lon) & np.isfinite(lat) & (np.abs(lon) <= 180.0001) & (np.abs(lat) <= 90)
# verify by forward projection (inverse can converge outside the oval)
fx, fy = wintri(np.radians(np.where(ok, lon, 0)), np.radians(np.where(ok, lat, 0)))
ok &= (np.abs(fx - X) < 2 / S) & (np.abs(fy - Y) < 2 / S)
img = np.empty((H, W, 3), np.float32); img[:] = IVORY
img[ok] = grade(sample(lon[ok], lat[ok]))
# soft edge anti-alias on the oval
okf = Image.fromarray((ok * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(.7))
m = np.asarray(okf, np.float32)[..., None] / 255
base = np.empty_like(img); base[:] = IVORY
full = np.empty_like(img); full[ok] = img[ok]
# fill outside with nearest so blur doesn't pull ivory into edge
full[~ok] = IVORY
img = base * (1 - m) + full * m
# paper grain on ivory
rng = np.random.default_rng(7)
grain = rng.normal(0, 3.2, (H, W, 1)).astype(np.float32)
img = np.where(m > .01, img, img + grain)
im = Image.fromarray(np.clip(img, 0, 255).astype(np.uint8))
d = ImageDraw.Draw(im, 'RGBA')
def proj_px(lo, la):
    x, y = wintri(np.radians(lo), np.radians(la)); return W / 2 + x * S, H / 2 - y * S
lw = max(1, round(W / 1600))
for la in range(-60, 61, 30):
    pts = [proj_px(lo, la) for lo in np.linspace(-180, 180, 361)]
    d.line(pts, fill=(255, 255, 255, 120 if la == 0 else 70), width=lw)
for lo in range(-180, 181, 30):
    pts = [proj_px(lo, la) for la in np.linspace(-90, 90, 181)]
    d.line(pts, fill=(255, 255, 255, 70), width=lw)
# tropics / polar circles dashed
for la in (23.44, -23.44, 66.56, -66.56):
    pts = [proj_px(lo, la) for lo in np.linspace(-180, 180, 721)]
    for i in range(0, len(pts) - 1, 4): d.line(pts[i:i + 3], fill=(255, 255, 255, 80), width=lw)
# oval outline
pts = [proj_px(-180, la) for la in np.linspace(-90, 90, 181)] + [proj_px(180, la) for la in np.linspace(90, -90, 181)]
d.line(pts + [pts[0]], fill=(31, 52, 77, 230), width=2 * lw)
d.line([proj_px(lo, 90) for lo in (-180, 180)], fill=(31, 52, 77, 230), width=2 * lw)
d.line([proj_px(lo, -90) for lo in (-180, 180)], fill=(31, 52, 77, 230), width=2 * lw)

# polar insets (Lambert azimuthal equal-area), drawn as discs in the top corners
def polar(D, north, lon0, latlim=50):
    rmax = 2 * np.sin(np.radians(90 - latlim) / 2)
    yy, xx = np.mgrid[0:D, 0:D].astype(np.float64)
    x = (xx + .5 - D / 2) / (D / 2) * rmax; y = (D / 2 - (yy + .5)) / (D / 2) * rmax
    rho = np.hypot(x, y); inside = rho <= rmax
    colat = 2 * np.arcsin(np.clip(rho / 2, 0, 1))
    if north: la = 90 - np.degrees(colat); lo = lon0 + np.degrees(np.arctan2(x, -y))
    else: la = np.degrees(colat) - 90; lo = lon0 + np.degrees(np.arctan2(x, y))
    lo = (lo + 180) % 360 - 180
    out = np.zeros((D, D, 4), np.float32)
    out[inside, :3] = grade(sample(lo[inside], la[inside]))
    a = np.clip((rmax - rho) / rmax * D / 2 + .5, 0, 1); out[..., 3] = a * 255
    disc = Image.fromarray(out.astype(np.uint8), 'RGBA'); dd = ImageDraw.Draw(disc, 'RGBA')
    def pp(lo_, la_):
        r = 2 * np.sin(np.radians(90 - abs(la_)) / 2); t = np.radians(lo_ - lon0)
        px, py = r * np.sin(t), (-r * np.cos(t) if north else r * np.cos(t))
        return D / 2 + px / rmax * D / 2, D / 2 - py / rmax * D / 2
    for la_ in ((60, 70, 80) if north else (-60, -70, -80)):
        dd.line([pp(l, la_) for l in np.linspace(-180, 180, 361)], fill=(255, 255, 255, 80), width=lw)
    for l in range(-180, 180, 30):
        dd.line([pp(l, 50 if north else -50), pp(l, 89.5 if north else -89.5)], fill=(255, 255, 255, 70), width=lw)
    return disc
D = round(W * .145)
for north, lon0, cx in ((True, -100, D * .5 + W * .012), (False, 0, W - D * .5 - W * .012)):
    disc = polar(D, north, lon0)
    cy = D * .5 + W * .012
    ring = round(W * .006)
    d.ellipse([cx - D / 2 - ring, cy - D / 2 - ring, cx + D / 2 + ring, cy + D / 2 + ring], fill=(241, 233, 210, 255), outline=(31, 52, 77, 255), width=2 * lw)
    im.paste(disc, (round(cx - D / 2), round(cy - D / 2)), disc)
    d.ellipse([cx - D / 2, cy - D / 2, cx + D / 2, cy + D / 2], outline=(31, 52, 77, 220), width=lw)
    print('inset', 'N' if north else 'S', 'cx', cx / W, 'cy', cy / H, 'd', D / W, D / H)
# frame: double rule
d.rectangle([lw, lw, W - 1 - lw, H - 1 - lw], outline=(31, 52, 77, 255), width=2 * lw)
d.rectangle([5 * lw, 5 * lw, W - 1 - 5 * lw, H - 1 - 5 * lw], outline=(31, 52, 77, 140), width=lw)
print('W H PAD S', W, H, PAD, S)
im.save(f'/workspace/llr-map-data/out/map-{W}-{sys.argv[2] if len(sys.argv)>2 else "x"}.png')
