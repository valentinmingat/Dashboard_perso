// Captures d'écran de vérification : à lancer après `npm run build`.
// Usage : node scripts/screenshots.mjs [largeurs…]   (par défaut 320 375 390)
import { createRequire } from 'node:module'
import { mkdir } from 'node:fs/promises'

import { preview } from 'vite'

const { chromium } = createRequire(import.meta.url)('playwright')
const widths = process.argv.slice(2).map(Number).filter(Boolean)
const sizes = widths.length ? widths : [320, 375, 390]
const PORT = 4173
const BASE = `http://localhost:${PORT}/Dashboard_perso/`

// Données de test : 10 jours de journal sur les 14 derniers.
function testState(theme) {
  const journal = {}
  const now = new Date()
  for (let i = 0; i < 14; i++) {
    if ([3, 6, 9, 12].includes(i)) continue
    const d = new Date(now)
    d.setDate(d.getDate() - i)
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
    journal[key] = { text: 'Une journée bien remplie. '.repeat(1 + ((i * 7) % 9)), updatedAt: Date.now() - i * 864e5 }
  }
  return { version: 1, settings: { theme }, data: { journal } }
}


const server = await preview({ preview: { port: PORT, strictPort: true }, logLevel: 'silent' })
await mkdir('screenshots', { recursive: true })
const browser = await chromium.launch()
try {
  for (const theme of ['light', 'dark']) {
    for (const width of sizes) {
      const ctx = await browser.newContext({ viewport: { width, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true })
      await ctx.addInitScript((s) => localStorage.setItem('dashboard:v1', JSON.stringify(s)), testState(theme))
      const page = await ctx.newPage()
      page.on('pageerror', (e) => console.error('Erreur page :', e.message))
      for (const route of ['', 'journal', 'settings']) {
        await page.goto(`${BASE}#/${route}`)
        await page.waitForTimeout(500)
        await page.screenshot({ path: `screenshots/${route || 'home'}-${theme}-${width}.png`, fullPage: true })
      }
      await ctx.close()
    }
  }
} finally {
  await browser.close()
  await server.close()
}
console.log('Captures dans screenshots/')
