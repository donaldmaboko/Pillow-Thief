# Pillow Thief — brand kit

The mark is a plump pillow (concave sides, soft corner ears) wearing a
bandit mask: "steal a cuddle, keep the comfort." The wordmark is the app's
own handwritten face — **Caveat SemiBold** — shaped to outlines, so the
lockups carry no font dependency at runtime.

## Palette

| Token | Hex | Use |
| --- | --- | --- |
| Blush | `#F48FB1` | pillow on light surfaces, primary buttons |
| Rose | `#E96B96` | gradients, accents, links |
| Cream | `#FFF1E8` | light backgrounds, pillow on dark/rose surfaces |
| Beige | `#E6D2C2` | hairlines, secondary text on dark |
| Charcoal | `#211B1B` | the bandit mask, primary text |
| Brown | `#49352D` | admin sidebar, premium surfaces |

## Files

| File | Surface | Notes |
| --- | --- | --- |
| `mark.svg` | light | blush pillow, beige hairline, charcoal mask |
| `mark-cream.svg` | rose / dark | cream pillow, charcoal mask |
| `mark-mono.svg` | single ink | mask knocked out of the pillow, eyes re-cut (evenodd) |
| `wordmark.svg` | any recolour | "Pillow Thief" outlines only |
| `logo.svg` | light | horizontal lockup: mark + wordmark |
| `logo-on-dark.svg` | brown / dark | cream lockup |

**Clear space:** keep at least ¼ of the mark's height free on all sides.
**Minimum sizes:** mark 20 px, lockup 120 px wide. Below 32 px use
`mark-cream`/`mark` alone (the icon export is the reference).
The mono variant's mask band renders as the surface showing through —
expected for single-ink stamps.

## Regeneration

SVGs (needs `fonttools` + `uharfbuzz`, and the app's fonts installed):

```sh
python3 -m venv /tmp/brandenv && /tmp/brandenv/bin/pip install fonttools uharfbuzz
/tmp/brandenv/bin/python scripts/build_brand.py
```

PNG exports into `apps/mobile/assets/`, `apps/admin/public/` and
`apps/admin/src/app/icon.png` (needs root `npm install` for `sharp`):

```sh
npm run brand
```

`app.json` keeps pointing at `./assets/icon.png`, `./assets/adaptive-icon.png`
and `./assets/splash.png` (transparent lockup over `#FFF1E8`), so Expo picks
the new art up with no config change.
