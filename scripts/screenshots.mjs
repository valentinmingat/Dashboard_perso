// Captures de vérification sur les trois formats (iPhone, iPad, Mac), en clair et en sombre.
// À lancer après `npm run build` :  npm run screenshots [-- --theme lin] [-- --device iphone]
// Chaque page est capturée telle qu'on la voit sur l'appareil (écran visible), puis la suite
// en faisant défiler (fichiers « -suite1 », « -suite2 ») : une capture « pleine page » agrandirait
// la fenêtre, et l'app changerait de mise en page (l'iPad en paysage passerait en portrait).
// Vérifie aussi, page par page : le format détecté, l'absence de défilement horizontal
// et l'absence d'erreur JavaScript. Option --axe <chemin/axe.min.js> : contrôle des contrastes
// (texte d'au moins 4,5:1, grand texte d'au moins 3,5:1). `--theme tous` passe chaque thème.
import { createRequire } from 'node:module'
import { mkdir, readFile } from 'node:fs/promises'
import { parseArgs } from 'node:util'
import { preview } from 'vite'
import { demoState } from './fixtures.mjs'
import { PALETTES } from '../src/theme/palettes.js'

const { chromium } = createRequire(import.meta.url)('playwright')
const { values: opts } = parseArgs({
  options: { theme: { type: 'string', multiple: true }, device: { type: 'string', multiple: true }, axe: { type: 'string' } },
})

export const DEVICES = {
  iphone: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, form: 'phone' },
  'iphone-375': { viewport: { width: 375, height: 667 }, isMobile: true, hasTouch: true, form: 'phone', scale: 1 },
  'iphone-320': { viewport: { width: 320, height: 568 }, isMobile: true, hasTouch: true, form: 'phone', scale: 1 },
  'ipad-portrait': { viewport: { width: 834, height: 1194 }, isMobile: true, hasTouch: true, form: 'tablet' },
  'ipad-paysage': { viewport: { width: 1194, height: 834 }, isMobile: true, hasTouch: true, form: 'tablet' },
  mac: { viewport: { width: 1440, height: 900 }, form: 'desktop' },
}

const PAGES = [
  ['accueil', ''],
  ['agenda', 'agenda'],
  ['agenda-jour', 'agenda?vue=jour'],
  ['agenda-mois', 'agenda?vue=mois'],
  ['rappels', 'rappels'],
  ['objectifs', 'objectifs'],
  ['objectif', 'objectifs/g1'],
  ['recettes', 'cuisine'],
  ['recette', 'cuisine/recette/blanquette'],
  ['repas', 'cuisine/semaine'],
  ['themes', 'themes'],
  ['reglages', 'reglages'],
]

const PORT = 4173
const BASE = `http://localhost:${PORT}/Dashboard_perso/`
// Lundi 21 décembre 2026, 10 h 30 à Paris : des captures identiques d'une fois sur l'autre.
const NOW = new Date('2026-12-21T10:30:00+01:00')

const themes = opts.theme?.includes('tous') ? PALETTES.map((p) => p.id) : opts.theme || ['lin', 'foret']
const devices = opts.device || Object.keys(DEVICES)
const axeSource = opts.axe ? await readFile(opts.axe, 'utf8') : null
const problems = []

const server = await preview({ preview: { port: PORT, strictPort: true }, logLevel: 'silent' })
await mkdir('screenshots', { recursive: true })
const browser = await chromium.launch()
try {
  for (const theme of themes) {
    for (const name of devices) {
      const { form, scale = 2, ...device } = DEVICES[name]
      const ctx = await browser.newContext({
        ...device,
        deviceScaleFactor: scale,
        locale: 'fr-FR',
        timezoneId: 'Europe/Paris',
        reducedMotion: 'reduce',
      })
      await ctx.clock.setFixedTime(NOW)
      await ctx.addInitScript(
        ([state]) => {
          if (!localStorage.getItem('dashboard:v1')) localStorage.setItem('dashboard:v1', JSON.stringify(state))
        },
        [demoState({ theme })],
      )
      const page = await ctx.newPage()
      page.on('pageerror', (e) => problems.push(`${name} ${theme} : erreur JS ${e.message}`))
      page.on('console', (m) => m.type() === 'error' && problems.push(`${name} ${theme} : console ${m.text()}`))
      for (const [label, route] of PAGES) {
        await page.goto(`${BASE}#/${route}`)
        await page.evaluate(() => window.scrollTo(0, 0))
        await page.evaluate(() => document.fonts.ready)
        await page.waitForTimeout(250)
        const check = await page.evaluate(() => {
          const width = window.innerWidth
          const wide = [...document.querySelectorAll('body *')]
            .filter((el) => {
              const r = el.getBoundingClientRect()
              return r.width && r.right > width + 1 && !el.closest('.overflow-x-auto, .no-scrollbar, [aria-hidden="true"]')
            })
            .slice(0, 3)
            .map((el) => `${el.tagName.toLowerCase()}.${String(el.className).slice(0, 60)}`)
          return { form: document.documentElement.dataset.form, overflow: document.documentElement.scrollWidth > width + 1, wide }
        })
        if (check.form !== form) problems.push(`${name} ${label} : format ${check.form} au lieu de ${form}`)
        if (check.overflow || check.wide.length) problems.push(`${name} ${theme} ${label} : déborde (${check.wide.join(' | ')})`)
        if (axeSource) {
          await page.evaluate(axeSource)
          const result = await page.evaluate(() => {
            // Grand texte (24 px, ou 18,66 px en gras) : 3,5:1 au lieu des 3:1 de WCAG.
            window.axe.configure({
              checks: [{ id: 'color-contrast', options: { contrastRatio: { normal: { expected: 4.5 }, large: { expected: 3.5 } } } }],
            })
            return window.axe.run(document, { runOnly: ['color-contrast'], resultTypes: ['violations'] })
          })
          for (const v of result.violations)
            for (const n of v.nodes.slice(0, 4))
              problems.push(`${name} ${theme} ${label} : contraste ${n.any[0]?.data?.contrastRatio} « ${n.target.join(' ')} »`)
        }
        const path = `screenshots/${name}-${theme}-${label}.png`
        await page.screenshot({ path })
        // Suite de la page : on fait défiler la fenêtre, ou le plein écran ouvert (recette).
        const screens = await page.evaluate(() => {
          const el = document.querySelector('[aria-modal="true"]') || document.scrollingElement
          return Math.ceil(el.scrollHeight / window.innerHeight)
        })
        for (let i = 1; i < Math.min(screens, 3); i++) {
          await page.evaluate((y) => {
            const el = document.querySelector('[aria-modal="true"]') || document.scrollingElement
            el.scrollTop = y
          }, i * (device.viewport.height - 80))
          await page.waitForTimeout(120)
          await page.screenshot({ path: path.replace('.png', `-suite${i}.png`) })
        }
      }
      await ctx.close()
    }
  }
} finally {
  await browser.close()
  await server.close()
}
console.log(problems.length ? `À vérifier :\n${[...new Set(problems)].join('\n')}` : 'Aucun problème détecté.')
console.log('Captures dans screenshots/')
