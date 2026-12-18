#!/usr/bin/env python3
"""
Build the Pillow Thief brand SVGs (mark variants, wordmark, lockups).

Requires: fonttools, uharfbuzz  (e.g. python3 -m venv /tmp/brandenv &&
/tmp/brandenv/bin/pip install fonttools uharfbuzz)

The wordmark is the app's own handwritten face — Caveat SemiBold, the same
file shipped in @expo-google-fonts/caveat — shaped with HarfBuzz (kerning
included) and emitted as outlines, so the lockup needs no font at runtime.

Outputs (all in brand/):
  mark.svg            blush pillow + charcoal mask, light surfaces
  mark-cream.svg      cream pillow + charcoal mask, rose/dark surfaces
  mark-mono.svg       single-ink stamp (mask knocked out, eyes re-cut)
  wordmark.svg        "Pillow Thief" outlines, charcoal
  logo.svg            horizontal lockup, light surfaces
  logo-on-dark.svg    horizontal lockup, rose/dark surfaces

PNG exports are produced separately by scripts/build_brand_pngs.mjs.
"""

from pathlib import Path

import uharfbuzz as hb
from fontTools.misc.transform import Transform
from fontTools.pens.recordingPen import RecordingPen
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.ttLib import TTFont

ROOT = Path(__file__).resolve().parent.parent
BRAND = ROOT / "brand"
FONT_PATH = (
    ROOT
    / "apps/mobile/node_modules/@expo-google-fonts/caveat/Caveat_600SemiBold.ttf"
)
TEXT = "Pillow Thief"

# ---------------------------------------------------------------- palette
CHARCOAL = "#211B1B"
BLUSH = "#F48FB1"
ROSE = "#E96B96"
CREAM = "#FFF1E8"
BEIGE = "#E6D2C2"

# --------------------------------------------------- mark geometry (512²)
# Pillow: concave sides, rounded corner ears. Eyes are almond holes that
# show the pillow surface through the charcoal bandit mask.
PILLOW_D = (
    "M 78 64 Q 256 116 434 64 A 16 16 0 0 1 448 80 "
    "Q 396 256 448 432 A 16 16 0 0 1 432 448 "
    "Q 256 396 78 448 A 16 16 0 0 1 64 432 "
    "Q 116 256 64 80 A 16 16 0 0 1 78 64 Z"
)
MASK_D = (
    "M 132 154 H 380 A 44 44 0 0 1 380 242 H 132 A 44 44 0 0 1 132 154 Z"
)
EYE_L_D = "M 150 198 Q 192 158 234 198 Q 192 238 150 198 Z"
EYE_R_D = "M 278 198 Q 320 158 362 198 Q 320 238 278 198 Z"


def mark_svg(pillow_fill: str, eye_fill: str, stroke: str | None, out: Path) -> None:
    stroke_attr = f' stroke="{stroke}" stroke-width="6" stroke-linejoin="round"' if stroke else ""
    out.write_text(
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" '
        f'width="512" height="512" role="img" aria-label="Pillow Thief mark">\n'
        f"  <!-- Pillow Thief mark — regenerate with scripts/build_brand.py -->\n"
        f'  <path id="pillow" d="{PILLOW_D}" fill="{pillow_fill}"{stroke_attr}/>\n'
        f'  <rect id="mask" x="88" y="154" width="336" height="88" rx="44" fill="{CHARCOAL}"/>\n'
        f'  <path id="eye-left" d="{EYE_L_D}" fill="{eye_fill}"/>\n'
        f'  <path id="eye-right" d="{EYE_R_D}" fill="{eye_fill}"/>\n'
        f"</svg>\n"
    )


def mark_mono_svg(out: Path) -> None:
    # Single ink, fill-rule evenodd: pillow (depth 1) -> mask knocked out
    # (depth 2) -> eyes re-cut inside the band (depth 3).
    d = f"{PILLOW_D} {MASK_D} {EYE_L_D} {EYE_R_D}"
    out.write_text(
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" '
        f'width="512" height="512" role="img" aria-label="Pillow Thief mark (mono)">\n'
        f"  <!-- Pillow Thief mono mark — one ink, evenodd. "
        f"Regenerate with scripts/build_brand.py -->\n"
        f'  <path fill-rule="evenodd" fill="{CHARCOAL}" d="{d}"/>\n'
        f"</svg>\n"
    )


def shape_wordmark():
    """Shape TEXT with Caveat SemiBold; return (paths, width, height, bbox)."""
    blob = hb.Blob.from_file_path(str(FONT_PATH))
    face = hb.Face(blob)
    hb_font = hb.Font(face)
    upem = face.upem

    buf = hb.Buffer()
    buf.add_str(TEXT)
    buf.guess_segment_properties()
    hb.shape(hb_font, buf)

    tt = TTFont(str(FONT_PATH))
    order = tt.getGlyphOrder()
    glyph_set = tt.getGlyphSet()

    # Pass 1 — record transformed points (baseline at y = upem, y-flipped)
    # to measure the exact ink box in font units.
    rec = RecordingPen()
    pen_x = 0
    for info, pos in zip(buf.glyph_infos, buf.glyph_positions):
        name = order[info.codepoint]
        t = Transform(1, 0, 0, -1, pen_x + pos.x_offset, upem)
        glyph_set[name].draw(TransformPen(rec, t))
        pen_x += pos.x_advance

    xs, ys = [], []
    for _op, pts in rec.value:
        for x, y in pts:
            xs.append(x)
            ys.append(y)
    x0, x1, y0, y1 = min(xs), max(xs), min(ys), max(ys)
    w, h = x1 - x0, y1 - y0

    # Pass 2 — emit outlines at a target height, origin top-left, padded.
    target_h = 160
    k = target_h / h
    pad = 0
    paths = []
    pen_x = 0
    for info, pos in zip(buf.glyph_infos, buf.glyph_positions):
        name = order[info.codepoint]
        # x'' = k*(pen_x + xoff + x) - k*x0 ; y'' = k*(upem - y) - k*y0
        t = Transform(k, 0, 0, -k, k * (pen_x + pos.x_offset - x0), k * (upem - y0))
        svg_pen = SVGPathPen(glyph_set)
        glyph_set[name].draw(TransformPen(svg_pen, t))
        d = svg_pen.getCommands()
        if d:
            paths.append(d)
        pen_x += pos.x_advance

    width = k * w
    return " ".join(paths), width, target_h


def write(path: Path, body: str) -> None:
    path.write_text(body)
    print(f"  wrote {path.relative_to(ROOT)}")


def main() -> None:
    if not FONT_PATH.exists():
        raise SystemExit(f"Caveat font not found: {FONT_PATH} (run npm install in apps/mobile)")
    BRAND.mkdir(exist_ok=True)

    print("brand: marking variants…")
    mark_svg(BLUSH, BLUSH, BEIGE, BRAND / "mark.svg")
    mark_svg(CREAM, CREAM, None, BRAND / "mark-cream.svg")
    mark_mono_svg(BRAND / "mark-mono.svg")

    print("brand: shaping wordmark…")
    wordmark_d, wm_w, wm_h = shape_wordmark()
    write(
        BRAND / "wordmark.svg",
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {wm_w:.1f} {wm_h}" '
        f'width="{wm_w:.1f}" height="{wm_h}" role="img" aria-label="Pillow Thief">\n'
        f"  <!-- Pillow Thief wordmark (Caveat SemiBold outlines) — "
        f"regenerate with scripts/build_brand.py -->\n"
        f'  <path fill="{CHARCOAL}" d="{wordmark_d}"/>\n'
        f"</svg>\n",
    )

    print("brand: composing lockups…")
    mark_h = 320
    mark_scale = mark_h / 512
    gap = 56
    wm_scale = 186 / wm_h  # wordmark ink height ≈ 58% of the mark
    wm_w_scaled = wm_w * wm_scale
    wm_h_scaled = wm_h * wm_scale
    canvas_w = mark_h + gap + wm_w_scaled
    canvas_h = mark_h
    # Optical centring: lift the wordmark a touch (x-height-heavy script).
    wm_y = (canvas_h - wm_h_scaled) / 2 - 6
    wm_x = mark_h + gap

    def lockup(pillow: str, eye: str, stroke: str | None, ink: str, out: Path) -> None:
        stroke_attr = f' stroke="{stroke}" stroke-width="6" stroke-linejoin="round"' if stroke else ""
        # Wordmark ink recoloured for the surface.
        wm_path = wordmark_d  # paths were built for charcoal; recolour via fill
        body = (
            f'<svg xmlns="http://www.w3.org/2000/svg" '
            f'viewBox="0 0 {canvas_w:.1f} {canvas_h}" width="{canvas_w:.1f}" '
            f'height="{canvas_h}" role="img" aria-label="Pillow Thief logo">\n'
            f"  <!-- Pillow Thief lockup — regenerate with scripts/build_brand.py -->\n"
            f'  <g transform="translate(0 0) scale({mark_scale:.4f})">\n'
            f'    <path d="{PILLOW_D}" fill="{pillow}"{stroke_attr}/>\n'
            f'    <rect x="88" y="154" width="336" height="88" rx="44" fill="{CHARCOAL}"/>\n'
            f'    <path d="{EYE_L_D}" fill="{eye}"/>\n'
            f'    <path d="{EYE_R_D}" fill="{eye}"/>\n'
            f"  </g>\n"
            f'  <g transform="translate({wm_x:.1f} {wm_y:.1f}) scale({wm_scale:.4f})">\n'
            f'    <path fill="{ink}" d="{wm_path}"/>\n'
            f"  </g>\n"
            f"</svg>\n"
        )
        write(out, body)

    lockup(BLUSH, BLUSH, BEIGE, CHARCOAL, BRAND / "logo.svg")
    lockup(CREAM, CREAM, None, CREAM, BRAND / "logo-on-dark.svg")

    print(f"brand: wordmark {wm_w:.0f}×{wm_h}u → lockup {canvas_w:.0f}×{canvas_h}")


if __name__ == "__main__":
    main()
