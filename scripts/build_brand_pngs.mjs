#!/usr/bin/env node
/**
 * Export the brand SVGs (scripts/build_brand.py) to the PNGs the apps ship:
 *
 *   apps/mobile/assets/icon.png           1024² opaque — app icon (iOS/Android legacy)
 *   apps/mobile/assets/adaptive-icon.png 1024² transparent — Android adaptive foreground
 *   apps/mobile/assets/splash.png        1536×1024 transparent — splash lockup
 *   apps/mobile/assets/mark.png          512² blush mark — in-app badges/watermarks
 *   apps/mobile/assets/mark-cream.png    512² cream mark — on rose/dark surfaces
 *   apps/mobile/assets/favicon.png       48² — web favicon
 *   apps/admin/public/logo.svg(.on-dark) lockups for the dashboard
 *   apps/admin/src/app/icon.png          64² — Next.js auto-served icon
 *
 * Run: npm install (root) && npm run brand
 */

import { mkdirSync, readFileSync, writeFileSync, copyFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const brand = join(root, 'brand')
const mobileAssets = join(root, 'apps/mobile/assets')
const adminPublic = join(root, 'apps/admin/public')
const adminApp = join(root, 'apps/admin/src/app')
mkdirSync(mobileAssets, { recursive: true })
mkdirSync(adminPublic, { recursive: true })
mkdirSync(adminApp, { recursive: true })

const CREAM = '#FFF1E8'
const svg = (name) => readFileSync(join(brand, name))
/** Render an SVG at 4× then downsample for clean edges. */
const raster = (buf, size) => sharp(buf, { density: 288 }).resize(size, size, { fit: 'contain' }).png().toBuffer()

const roseGradient = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024">
  <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
    <stop offset="0" stop-color="#F48FB1"/><stop offset="1" stop-color="#E96B96"/>
  </linearGradient></defs><rect width="1024" height="1024" fill="url(#g)"/></svg>`)

const creamMark = svg('mark-cream.svg')
const blushMark = svg('mark.svg')
const logoLight = svg('logo.svg')

// The mark SVG has 64/512 padding on each side, so the pillow occupies 75%
// of any rendered box: box = target_pillow / 0.75.
const PILLOW_IN_BOX = 0.75

// ---- App icon: opaque, full-bleed rose gradient, cream mark at ~68% ------
{
  const mark = await raster(creamMark, Math.round(700 / PILLOW_IN_BOX))
  const out = await sharp(roseGradient)
    .composite([{ input: mark, gravity: 'centre' }])
    .removeAlpha()
    .png()
    .toBuffer()
  writeFileSync(join(mobileAssets, 'icon.png'), out)
  console.log('  apps/mobile/assets/icon.png')
}

// ---- Android adaptive foreground: transparent, pillow at 60% (safe zone) -
{
  const mark = await raster(creamMark, Math.round(620 / PILLOW_IN_BOX))
  const out = await sharp({ create: { width: 1024, height: 1024, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
    .composite([{ input: mark, gravity: 'centre' }])
    .png()
    .toBuffer()
  writeFileSync(join(mobileAssets, 'adaptive-icon.png'), out)
  console.log('  apps/mobile/assets/adaptive-icon.png')
}

// ---- Splash: transparent canvas, light lockup centred (config bg cream) --
{
  const lockup = await sharp(logoLight, { density: 288 }).resize({ width: 1040 }).png().toBuffer()
  const { height } = await sharp(lockup).metadata()
  const out = await sharp({ create: { width: 1536, height: 1024, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
    .composite([{ input: lockup, left: Math.round((1536 - 1040) / 2), top: Math.round((1024 - height) / 2) }])
    .png()
    .toBuffer()
  writeFileSync(join(mobileAssets, 'splash.png'), out)
  console.log('  apps/mobile/assets/splash.png')
}

// ---- In-app marks: blush (light surfaces) + cream (rose/dark surfaces) ---
{
  writeFileSync(join(mobileAssets, 'mark.png'), await raster(blushMark, 512))
  writeFileSync(join(mobileAssets, 'mark-cream.png'), await raster(creamMark, 512))
  console.log('  apps/mobile/assets/mark.png, mark-cream.png')
}

// ---- Favicon: rose gradient tile + cream mark ----------------------------
{
  const mark = await raster(creamMark, 40)
  const out = await sharp({ create: { width: 48, height: 48, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
    .composite([
      { input: await sharp(roseGradient).resize(48, 48).png().toBuffer() },
      { input: mark, gravity: 'centre' },
    ])
    .png()
    .toBuffer()
  writeFileSync(join(mobileAssets, 'favicon.png'), out)
  console.log('  apps/mobile/assets/favicon.png')
}

// ---- Admin: SVG lockups for the sidebar/login, and the Next.js icon -----
{
  copyFileSync(join(brand, 'logo.svg'), join(adminPublic, 'logo.svg'))
  copyFileSync(join(brand, 'logo-on-dark.svg'), join(adminPublic, 'logo-on-dark.svg'))
  copyFileSync(join(brand, 'mark.svg'), join(adminPublic, 'mark.svg'))
  const mark = await raster(creamMark, 56)
  const out = await sharp({ create: { width: 64, height: 64, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
    .composite([
      { input: await sharp(roseGradient).resize(64, 64).png().toBuffer() },
      { input: mark, gravity: 'centre' },
    ])
    .png()
    .toBuffer()
  writeFileSync(join(adminApp, 'icon.png'), out)
  console.log('  apps/admin/public/{logo,logo-on-dark,mark}.svg, src/app/icon.png')
}

console.log('brand PNGs exported.')
