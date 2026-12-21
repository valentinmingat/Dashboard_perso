// Génère les icônes PNG de la PWA à partir de public/icons/icon.svg.
import { createRequire } from 'node:module'
// Playwright préinstallé globalement (require) ou dans le projet.
const { chromium } = createRequire(import.meta.url)('playwright')
import { readFile } from 'node:fs/promises'

const svg = await readFile(new URL('../public/icons/icon.svg', import.meta.url), 'utf8')
const out = (name) => new URL(`../public/icons/${name}`, import.meta.url).pathname
const browser = await chromium.launch()
const page = await browser.newPage()

async function render(size, name, { maskable = false } = {}) {
  await page.setViewportSize({ width: size, height: size })
  // Maskable : fond plein et motif réduit pour rester dans la zone sûre (80 %).
  const inner = maskable ? svg.replace('rx="112"', 'rx="0"').replace('viewBox="0 0 512 512"', 'viewBox="-64 -64 640 640"') : svg
  const bg = maskable ? '#0f172a' : 'transparent'
  await page.setContent(`<html><body style="margin:0;background:${bg}">${inner.replace('<svg ', `<svg width="${size}" height="${size}" `)}</body></html>`)
  await page.screenshot({ path: out(name), omitBackground: !maskable, clip: { x: 0, y: 0, width: size, height: size } })
}

await render(192, 'icon-192.png')
await render(512, 'icon-512.png')
await render(512, 'icon-maskable-512.png', { maskable: true })
// Apple n'accepte pas la transparence : fond plein, iOS arrondit lui-même.
await page.setViewportSize({ width: 180, height: 180 })
await page.setContent(`<html><body style="margin:0;background:#0f172a">${svg.replace('rx="112"', 'rx="0"').replace('<svg ', '<svg width="180" height="180" ')}</body></html>`)
await page.screenshot({ path: out('apple-touch-icon.png') })
await browser.close()
console.log('icônes générées')
