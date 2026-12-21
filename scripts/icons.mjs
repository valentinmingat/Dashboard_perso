// Génère les icônes de l'app : « D » italique en Bodoni Moda, couleur lin, sur vert nacré (RAL 6035).
// Usage : node scripts/icons.mjs   → public/icons/*.png
import { createRequire } from 'node:module'
import { readFile } from 'node:fs/promises'

const { chromium } = createRequire(import.meta.url)('playwright')
const GREEN = '#1C542D'
const LINEN = '#E8E1D3'
const BRASS = '#B08443'

const font = await readFile(
  new URL('../node_modules/@fontsource-variable/bodoni-moda/files/bodoni-moda-latin-opsz-italic.woff2', import.meta.url),
)
const out = (name) => new URL(`../public/icons/${name}`, import.meta.url).pathname

// `inset` : marge autour du motif (zone sûre des icônes « maskable ») ; `radius` : coins arrondis.
function html(size, { radius = 0.22, inset = 0 } = {}) {
  const box = size * (1 - 2 * inset)
  // Petites tailles : dessin plus robuste (déliés plus épais), sinon le D s'efface dans l'onglet.
  const small = size <= 64
  return `<!doctype html><html><head><style>
    @font-face { font-family: Bodoni; src: url(data:font/woff2;base64,${font.toString('base64')}) format('woff2');
      font-style: italic; font-weight: 400 900; }
    html, body { margin: 0; background: transparent; }
    .tile { width: ${size}px; height: ${size}px; display: grid; place-items: center;
      background: ${GREEN}; border-radius: ${radius * size}px; }
    .mark { position: relative; width: ${box}px; height: ${box}px; display: grid; place-items: center; }
    .d { font-family: Bodoni; font-style: italic; font-weight: ${small ? 700 : 500}; font-variation-settings: 'opsz' ${small ? 8 : 18};
      font-size: ${box * 0.74}px; line-height: 1; color: ${LINEN}; transform: translate(-${box * 0.015}px, ${box * 0.02}px); }
    .rule { position: absolute; left: 27%; right: 27%; bottom: 17%; height: ${Math.max(2, box * 0.028)}px;
      background: ${BRASS}; border-radius: 99px; }
  </style></head><body><div class="tile"><div class="mark"><span class="d">D</span><span class="rule"></span></div></div></body></html>`
}

const browser = await chromium.launch()
const page = await browser.newPage()
async function render(size, name, options) {
  await page.setViewportSize({ width: size, height: size })
  await page.setContent(html(size, options))
  await page.evaluate(() => document.fonts.ready)
  await page.screenshot({ path: out(name), omitBackground: true, clip: { x: 0, y: 0, width: size, height: size } })
}

await render(512, 'icon-512.png')
await render(192, 'icon-192.png')
await render(32, 'favicon-32.png')
// Android découpe les icônes « maskable » à sa façon : fond plein, motif dans les 80 % du centre.
await render(512, 'icon-maskable-512.png', { radius: 0, inset: 0.1 })
// iOS n'accepte pas la transparence et arrondit lui-même les coins.
await render(180, 'apple-touch-icon.png', { radius: 0 })
await browser.close()
console.log('Icônes générées dans public/icons/')
