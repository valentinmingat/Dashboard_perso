// Test de bout en bout : parcours réels dans le navigateur, sur téléphone, ordinateur et tablette.
// À lancer après `npm run build` :  npm run smoke
import { createRequire } from 'node:module'
import { preview } from 'vite'
import { demoState } from './fixtures.mjs'

const { chromium } = createRequire(import.meta.url)('playwright')
const PORT = 4174
const BASE = `http://localhost:${PORT}/Dashboard_perso/`
const NOW = new Date('2026-12-21T10:30:00+01:00')
const results = []
const errors = []

const visible = (locator, timeout = 4000) => locator.first().waitFor({ state: 'visible', timeout })
const hidden = (locator, timeout = 4000) => locator.first().waitFor({ state: 'hidden', timeout })
function check(condition, message) {
  if (!condition) throw new Error(message)
}
// Contraste du contour des champs visibles, contre leur propre fond et contre le fond autour (WCAG : 3:1).
async function fieldBorders(page) {
  return page.evaluate(() => {
    const cv = document.createElement('canvas').getContext('2d', { willReadFrequently: true })
    const rgba = (c) => {
      cv.clearRect(0, 0, 1, 1)
      cv.fillStyle = '#000'
      cv.fillStyle = c
      cv.fillRect(0, 0, 1, 1)
      const d = cv.getImageData(0, 0, 1, 1).data
      return [d[0], d[1], d[2], d[3] / 255]
    }
    const over = (top, bottom) => [0, 1, 2].map((i) => top[i] * top[3] + bottom[i] * (1 - top[3]))
    const lum = (rgb) =>
      rgb
        .map((v) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
        .reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0)
    const ratio = (a, b) => (Math.max(lum(a), lum(b)) + 0.05) / (Math.min(lum(a), lum(b)) + 0.05)
    const opaqueBg = (el) => {
      for (let n = el; n; n = n.parentElement) {
        const c = rgba(getComputedStyle(n).backgroundColor)
        if (c[3] >= 1) return c.slice(0, 3)
      }
      return [255, 255, 255]
    }
    return [...document.querySelectorAll('input:not([type=checkbox]):not([type=radio]), textarea, select')]
      .filter((el) => el.offsetParent)
      .map((el) => {
        const inside = opaqueBg(el)
        const outside = opaqueBg(el.parentElement)
        const border = over(rgba(getComputedStyle(el).borderTopColor), inside)
        return { name: el.getAttribute('aria-label') || el.placeholder || el.id || el.type, ratio: Math.min(ratio(border, inside), ratio(border, outside)) }
      })
  })
}
// Les raccourcis s'activent juste après l'affichage de la page : une touche pressée aussitôt
// après la navigation peut arriver trop tôt. On la represse tant que son effet n'est pas constaté.
async function shortcut(page, key, effect) {
  for (let attempt = 0; attempt < 3; attempt++) {
    await page.keyboard.press(key)
    if (await effect().then(() => true, () => false)) return
  }
  throw new Error(`le raccourci « ${key} » reste sans effet`)
}
// Les intitulés des blocs de l'accueil, dans l'ordre de lecture.
const blockOrder = (page) => page.locator('main h2').allTextContents()
const HOME_ORDER = "Aujourd'hui | À venir | Objectifs | Au menu"
// Page qui défile, et zones intérieures dont une partie reste cachée.
const overflow = (page) =>
  page.evaluate(() => ({
    page: document.scrollingElement.scrollHeight - innerHeight,
    hidden: [...document.querySelectorAll('main *')]
      .filter((el) => /(auto|scroll)/.test(getComputedStyle(el).overflowY) && el.scrollHeight > el.clientHeight + 1)
      .map((el) => el.closest('section')?.getAttribute('aria-label') || el.closest('section')?.querySelector('h2')?.textContent),
  }))

async function step(name, fn) {
  try {
    await fn()
    results.push([true, name])
  } catch (e) {
    results.push([false, name, e.message.split('\n')[0]])
  }
}

async function open(browser, device, { seed } = {}) {
  const ctx = await browser.newContext({ ...device, locale: 'fr-FR', timezoneId: 'Europe/Paris' })
  await ctx.clock.setFixedTime(NOW)
  if (seed) await ctx.addInitScript(([s]) => localStorage.getItem('dashboard:v1') || localStorage.setItem('dashboard:v1', JSON.stringify(s)), [seed])
  const page = await ctx.newPage()
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('dialog', (d) => d.accept()) // confirmations (abandonner, supprimer)
  await page.goto(BASE)
  return { ctx, page }
}

const server = await preview({ preview: { port: PORT, strictPort: true }, logLevel: 'silent' })
const browser = await chromium.launch()
try {
  // ——— iPhone, premier lancement (aucune donnée) ———
  const { ctx: phoneCtx, page } = await open(browser, { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })
  const tab = (name) => page.getByRole('navigation', { name: 'Navigation principale' }).getByRole('link', { name })

  await step('iPhone : format téléphone détecté', async () => {
    await page.waitForFunction(() => document.documentElement.dataset.form === 'phone')
  })
  await step('accueil : salutation sans prénom, lien pour l’ajouter', async () => {
    check((await page.getByRole('heading', { level: 1 }).textContent()).includes('Bonjour'), 'salutation absente')
    await visible(page.getByRole('link', { name: 'Ajouter ton prénom' }))
  })
  await step('réglages : le prénom apparaît sur l’accueil', async () => {
    await page.getByRole('link', { name: 'Ajouter ton prénom' }).click()
    await page.getByLabel('Prénom').fill('Valentin')
    await page.getByLabel('Prénom').press('Enter')
    await tab('Accueil').click()
    await visible(page.getByRole('heading', { level: 1, name: /Valentin/ }))
  })
  await step('cuisine : créer une recette, elle s’ouvre en plein écran', async () => {
    await tab('Cuisine').click()
    await page.getByRole('button', { name: 'Ajouter une recette' }).click()
    await page.getByLabel('Nom').fill('Gratin dauphinois')
    await page.getByLabel('Ingrédients').fill('1 kg de pommes de terre\n50 cl de crème entière\nPour finir :\n30 g de beurre')
    await page.getByLabel('Étapes').fill('Préchauffer le four.\nÉmincer les pommes de terre.')
    await page.getByRole('button', { name: 'Enregistrer' }).click()
    await visible(page.getByRole('dialog', { name: 'Gratin dauphinois' }).getByRole('heading', { level: 1, name: 'Gratin dauphinois' }))
  })
  await step('recette : un ingrédient touché est barré, l’intertitre n’est pas une étape', async () => {
    const item = page.getByRole('button', { name: '1 kg de pommes de terre' })
    await item.click()
    check((await item.getAttribute('aria-pressed')) === 'true', 'ingrédient non barré')
    check((await page.getByRole('button', { name: 'Pour finir' }).count()) === 0, 'intertitre cliquable')
  })
  await step('recette : fermer ramène au carnet', async () => {
    await page.getByRole('button', { name: 'Fermer la recette' }).click()
    await hidden(page.getByRole('dialog', { name: 'Gratin dauphinois' }))
    await visible(page.getByRole('button', { name: /Gratin dauphinois/ }))
  })
  await step('recette : un nom déjà pris (accents, majuscules) est refusé', async () => {
    await page.getByRole('button', { name: 'Nouvelle recette' }).click()
    await page.getByLabel('Nom').fill('gratin  Dauphinois')
    await visible(page.getByText("Une recette s'appelle déjà « Gratin dauphinois »"))
    check(await page.getByRole('button', { name: 'Enregistrer' }).isDisabled(), 'enregistrement possible')
    await page.getByRole('button', { name: 'Annuler' }).click()
    await hidden(page.getByRole('dialog', { name: 'Nouvelle recette' }))
  })
  await step('repas : l’autocomplétion relie le plat à la recette', async () => {
    await page.getByRole('radio', { name: 'Repas de la semaine' }).click()
    await page.getByRole('button', { name: 'Ajouter un plat au midi, lundi 21 décembre' }).click()
    const input = page.getByRole('combobox', { name: /Plat du midi, lundi 21 décembre/ })
    await input.fill('grat')
    await visible(page.getByRole('option', { name: /Gratin dauphinois/ }))
    await input.press('Enter')
    await visible(page.getByRole('button', { name: 'Gratin dauphinois' }).and(page.locator('[title="Ouvrir la recette"]')))
  })
  await step('repas : un plat hors carnet reste en texte libre', async () => {
    const input = page.getByRole('combobox', { name: /Plat du midi, lundi 21 décembre/ })
    await input.fill('Pique-nique')
    await visible(page.getByRole('option', { name: /Ajouter « Pique-nique »/ }))
    await input.press('Enter')
    await visible(page.locator('[title="Créer cette recette dans le carnet"]', { hasText: 'Pique-nique' }))
    await input.press('Escape')
    await hidden(input)
  })
  await step('repas : toucher un plat relié ouvre la recette', async () => {
    await page.locator('[title="Ouvrir la recette"]', { hasText: 'Gratin dauphinois' }).click()
    await visible(page.getByRole('dialog', { name: 'Gratin dauphinois' }))
    await page.getByRole('button', { name: 'Fermer la recette' }).click()
    await visible(page.getByRole('radio', { name: 'Repas de la semaine', checked: true }))
  })
  await step('rappels : « Ajouter un rappel » ouvre la fenêtre, puis case cochée', async () => {
    await tab('Rappels').click()
    await page.getByRole('button', { name: 'Ajouter un rappel', exact: true }).click()
    const dialog = page.getByRole('dialog', { name: 'Nouveau rappel' })
    await dialog.getByLabel('Rappel', { exact: true }).fill('Appeler le garage')
    await dialog.getByRole('switch', { name: /Important/ }).click()
    await dialog.getByRole('button', { name: 'Enregistrer' }).click()
    const box = page.getByRole('checkbox', { name: 'Marquer « Appeler le garage » comme fait' })
    await box.click()
    check((await box.getAttribute('aria-checked')) === 'true', 'rappel non coché')
  })
  await step('rappels : l’étoile des importants prend la couleur d’accentuation', async () => {
    const colors = await page.evaluate(() => {
      const star = document.querySelector('button[aria-pressed="true"][aria-label="Retirer des importants"] svg')
      const probe = document.createElement('span')
      probe.className = 'text-accent'
      document.body.append(probe)
      const accent = getComputedStyle(probe).color
      probe.remove()
      return { fill: getComputedStyle(star).fill, accent }
    })
    check(colors.fill === colors.accent, `étoile ${colors.fill} au lieu de ${colors.accent}`)
  })
  await step('rappels : la catégorie choisie dans la fenêtre range le rappel', async () => {
    await page.getByRole('button', { name: 'Ajouter un rappel', exact: true }).click()
    const dialog = page.getByRole('dialog', { name: 'Nouveau rappel' })
    await dialog.getByLabel('Rappel', { exact: true }).fill('Acheter des ampoules')
    await dialog.getByRole('radio', { name: 'Sans échéance' }).click()
    await dialog.getByRole('button', { name: 'Enregistrer' }).click()
    check((await page.getByText('Acheter des ampoules').count()) === 0, 'rappel sans échéance affiché dans « Aujourd’hui »')
    await page.getByRole('button', { name: /^Sans échéance/ }).click()
    await visible(page.getByText('Acheter des ampoules'))
  })
  await step('rappels : la date et l’heure se retirent', async () => {
    await page.getByRole('button', { name: "Aujourd'hui", exact: false }).first().click()
    await page.getByRole('button', { name: /^Appeler le garage/ }).click()
    const dialog = page.getByRole('dialog', { name: 'Modifier le rappel' })
    await dialog.getByLabel('Heure').fill('14:30')
    await dialog.getByRole('button', { name: 'Retirer l’heure' }).click()
    check((await dialog.getByLabel('Heure').inputValue()) === '', 'heure toujours remplie')
    await dialog.getByRole('button', { name: 'Retirer la date' }).click()
    await visible(dialog.getByRole('radio', { name: 'Sans échéance', checked: true }))
    check((await dialog.getByLabel('Date').count()) === 0, 'date toujours affichée')
    await dialog.getByRole('button', { name: 'Annuler' }).click()
  })
  await step('accueil : « Ajouter un rappel » ouvre la création', async () => {
    await tab('Accueil').click()
    await page.getByRole('button', { name: 'Ajouter un rappel', exact: true }).click()
    const dialog = page.getByRole('dialog', { name: 'Nouveau rappel' })
    await dialog.getByLabel('Rappel', { exact: true }).fill('Arroser les plantes')
    await dialog.getByRole('button', { name: 'Enregistrer' }).click()
    await visible(page.getByRole('checkbox', { name: 'Marquer « Arroser les plantes » comme fait' }))
    check((await page.getByText('pour aujourd’hui').count()) + (await page.getByText("pour aujourd'hui").count()) === 0, '« pour aujourd’hui » encore affiché')
  })
  await step('agenda : créer un événement depuis le bouton flottant', async () => {
    await tab('Agenda').click()
    await page.getByRole('button', { name: 'Nouvel événement' }).click()
    // Safari (WebKit) écrase le contenu d'une fenêtre à hauteur automatique si sa base flex vaut 0 :
    // il ne resterait que le titre et les boutons. Le contenu doit partir de sa hauteur naturelle.
    const basis = await page.evaluate(() => getComputedStyle(document.querySelector('dialog[open] > header + div')).flexBasis)
    check(basis === 'auto', `contenu de la fenêtre en base flex ${basis} (écrasé dans Safari)`)
    await page.getByRole('dialog', { name: 'Nouvel événement' }).getByLabel('Titre').fill('Dentiste')
    await page.getByRole('button', { name: 'Enregistrer' }).click()
    await hidden(page.getByRole('dialog', { name: 'Nouvel événement' }))
    await visible(page.getByText('Dentiste'))
  })
  await step('agenda : en vue mois, la case du jour annonce sa date et son contenu', async () => {
    await page.goto(`${BASE}#/agenda?vue=mois`)
    await visible(page.getByRole('button', { name: /^Lundi 21 décembre, aujourd'hui, 1 événement\b/ }))
  })
  await step('objectifs : créer un objectif avec un jalon', async () => {
    await tab('Objectifs').click()
    await page.getByRole('button', { name: 'Fixer un objectif' }).click()
    await page.getByLabel('Objectif', { exact: true }).fill('Courir un semi-marathon')
    await page.getByRole('button', { name: 'Ajouter un jalon' }).click()
    await page.getByLabel('Jalon 1', { exact: true }).fill('Courir 10 km')
    await page.getByRole('button', { name: 'Enregistrer' }).click()
    await visible(page.getByRole('button', { name: /Courir un semi-marathon/ }))
  })
  await step('objectifs : une échéance mise peut être retirée', async () => {
    await page.getByRole('button', { name: /Courir un semi-marathon/ }).click()
    await page.getByRole('button', { name: 'Modifier' }).click()
    await page.getByLabel('Échéance').fill('2027-04-12')
    await page.getByRole('button', { name: 'Retirer l’échéance' }).click()
    check((await page.getByLabel('Échéance').inputValue()) === '', 'échéance toujours remplie')
    check((await page.getByRole('button', { name: 'Retirer l’échéance' }).count()) === 0, 'bouton Retirer encore là')
    await page.getByRole('button', { name: 'Enregistrer' }).click()
    await visible(page.getByText("Pas d'échéance"))
  })
  await step('objectifs : après le dernier jalon, l’objectif est la prochaine étape, puis se valide', async () => {
    await page.getByRole('button', { name: 'Marquer « Courir 10 km » comme atteint' }).click()
    await visible(page.getByText('Prochaine étape', { exact: true }))
    await page.getByRole('button', { name: 'Objectifs', exact: true }).first().click()
    await visible(page.getByText('Prochaine étape : Courir un semi-marathon'))
    const width = await page.evaluate(() => {
      const bar = [...document.querySelectorAll('li button span.bg-accent')].at(-1)
      return Math.round((bar.getBoundingClientRect().width / bar.parentElement.getBoundingClientRect().width) * 100)
    })
    check(width === 50, `barre à ${width} % au lieu de 50 % (jalon franchi, objectif restant)`)
    await page.getByRole('button', { name: /Courir un semi-marathon/ }).click()
    await page.getByRole('button', { name: 'Marquer l’objectif « Courir un semi-marathon » comme atteint' }).click()
    await visible(page.getByText('Objectif atteint le 21 décembre 2026'))
    await page.getByRole('button', { name: 'Objectifs', exact: true }).first().click()
    await visible(page.getByText('Objectif atteint le 21 décembre 2026'))
  })
  await step('champs : le contour se distingue du fond (≥ 3:1), thème clair', async () => {
    await page.goto(`${BASE}#/cuisine`)
    await page.getByRole('button', { name: 'Nouvelle recette' }).first().click()
    const fields = await fieldBorders(page)
    await page.keyboard.press('Escape')
    const weak = fields.filter((f) => f.ratio < 3)
    check(fields.length > 2, `${fields.length} champ(s) mesuré(s)`)
    check(!weak.length, weak.map((f) => `${f.name} ${f.ratio.toFixed(2)}:1`).join(', '))
  })
  await step('thèmes : choisir « Forêt nacrée » passe l’app en sombre', async () => {
    await tab('Accueil').click()
    await page.getByRole('button', { name: 'Thèmes' }).click()
    await page.getByRole('button', { name: /Forêt nacrée/ }).click()
    await page.waitForFunction(() => document.documentElement.dataset.theme === 'foret' && document.documentElement.dataset.mode === 'dark')
  })
  await step('données et thème conservés après rechargement', async () => {
    await page.goto(`${BASE}#/cuisine`)
    await page.reload()
    await visible(page.getByRole('button', { name: /Gratin dauphinois/ }))
    check((await page.evaluate(() => document.documentElement.dataset.theme)) === 'foret', 'thème perdu')
  })
  await step('champs : le contour se distingue du fond (≥ 3:1), thème sombre', async () => {
    await page.getByRole('button', { name: 'Nouvelle recette' }).first().click()
    const fields = await fieldBorders(page)
    await page.keyboard.press('Escape')
    const weak = fields.filter((f) => f.ratio < 3)
    check(fields.length > 2, `${fields.length} champ(s) mesuré(s)`)
    check(!weak.length, weak.map((f) => `${f.name} ${f.ratio.toFixed(2)}:1`).join(', '))
  })
  await phoneCtx.close()

  // ——— Mac, avec des données ———
  const { ctx: macCtx, page: mac } = await open(browser, { viewport: { width: 1440, height: 900 } }, { seed: demoState() })
  await step('Mac : format ordinateur détecté', async () => {
    await mac.waitForFunction(() => document.documentElement.dataset.form === 'desktop')
  })
  await step('Mac : l’accueil tient dans l’écran sans rien cacher (1440×780)', async () => {
    await mac.setViewportSize({ width: 1440, height: 780 })
    await visible(mac.getByRole('heading', { name: 'Au menu' }))
    const m = await overflow(mac)
    check(m.page <= 0, `la page défile de ${m.page} px`)
    check(!m.hidden.length, `contenu caché dans : ${m.hidden.join(', ')}`)
    await mac.setViewportSize({ width: 1440, height: 900 })
  })
  await step('Mac : accueil, la journée au centre et « À venir » dessous, les objectifs à droite et le menu dessous', async () => {
    const box = async (name) => mac.getByRole('heading', { level: 2, name, exact: true }).boundingBox()
    const [today, next, goals, menu] = await Promise.all(["Aujourd'hui", 'À venir', 'Objectifs', 'Au menu'].map(box))
    check(today.x < goals.x, 'la journée n’est pas à gauche des objectifs')
    check(next.y > today.y && Math.abs(next.x - today.x) < 40, '« À venir » n’est pas sous la journée')
    check(menu.y > goals.y && Math.abs(menu.x - goals.x) < 40, '« Au menu » n’est pas sous les objectifs')
  })
  await step('Mac : accueil, la date seule sous la salutation', async () => {
    await visible(mac.getByText('Lundi 21 décembre, semaine 52', { exact: true }))
    check((await mac.getByText('Nous sommes le', { exact: false }).count()) === 0, '« Nous sommes le » encore affiché')
    check((await mac.getByText('au même endroit', { exact: false }).count()) === 0, 'sous-titre du menu encore affiché')
  })
  await step('Mac : accueil, les deux objectifs dont l’échéance est la plus proche', async () => {
    const titles = await mac.locator('main article').evaluateAll((els) => els.map((el) => el.querySelector('button').textContent))
    check(titles.join(' | ') === 'Rénover la salle de bain | Courir un semi-marathon', `objectifs affichés : ${titles.join(' | ')}`)
  })
  await step('Mac : accueil, les trois prochains événements des sept jours', async () => {
    const card = mac.locator('main section').filter({ has: mac.getByRole('heading', { name: 'À venir', exact: true }) })
    const items = await card.getByRole('listitem').allTextContents()
    const expected = ['Course à pied', 'Séance de kiné', 'Réveillon chez mes parents']
    check(items.length === 3, `${items.length} événement(s) affiché(s)`)
    expected.forEach((t, i) => check(items[i]?.includes(t), `attendu « ${t} » en position ${i + 1}, vu « ${items[i]} »`))
  })
  await step('Mac : accueil, au menu les deux prochains repas ; un plat ouvre sa recette', async () => {
    const card = mac.locator('main section').filter({ has: mac.getByRole('heading', { name: 'Au menu', exact: true }) })
    const labels = await card.locator('dt').allTextContents()
    check(labels.join(', ') === 'Ce midi, Ce soir', `repas affichés à 10 h 30 : ${labels.join(', ')}`)
    await card.getByRole('link', { name: 'Salade de lentilles' }).click()
    await visible(mac.getByRole('dialog', { name: 'Salade de lentilles' }))
    await mac.keyboard.press('Escape')
    await visible(mac.getByRole('heading', { name: 'Au menu', exact: true }))
  })
  await step('Mac : le halo du prochain jalon n’est pas rogné', async () => {
    const room = await mac.evaluate(() => {
      const dot = document.querySelector('main button.ring-4')
      // ring-4 : 4 px autour du point ; le défilement horizontal rogne tout ce qui dépasse de sa zone.
      return dot.getBoundingClientRect().top - 4 - dot.closest('.overflow-x-auto').getBoundingClientRect().top
    })
    check(room >= 0, `halo rogné de ${-room} px en haut`)
  })
  await step('Mac : « n » ouvre un nouvel événement, Échap le ferme', async () => {
    await mac.goto(`${BASE}#/agenda`)
    await shortcut(mac, 'n', () => visible(mac.getByRole('dialog', { name: 'Nouvel événement' }), 1500))
    await mac.keyboard.press('Escape')
    await hidden(mac.getByRole('dialog', { name: 'Nouvel événement' }))
  })
  await step('Mac : un événement à heure fixe s’ouvre avec son heure, fenêtre entière', async () => {
    await mac.goto(`${BASE}#/agenda?vue=mois`)
    await mac.getByRole('button', { name: /Point d'équipe/ }).first().click()
    const dialog = mac.getByRole('dialog', { name: "Modifier l'événement" })
    await visible(dialog)
    check(!(await dialog.getByRole('switch', { name: 'Toute la journée' }).isChecked()), '« Toute la journée » coché pour un événement à 09:30')
    check((await dialog.getByLabel('Début').inputValue()) === '09:30', 'heure de début absente')
    const box = await dialog.boundingBox()
    check(box.height > 400, `fenêtre haute de ${Math.round(box.height)} px seulement`)
    await mac.keyboard.press('Escape')
    await hidden(dialog)
  })
  await step('Mac : la vue mois annonce chaque date en toutes lettres', async () => {
    await mac.goto(`${BASE}#/agenda?vue=mois`)
    await visible(mac.getByRole('button', { name: /^Lundi 21 décembre, aujourd'hui, \d+ événements?, \d+ rappels?$/ }))
    await visible(mac.getByRole('button', { name: 'Mardi 29 décembre, rien de prévu', exact: true }))
  })
  await step('Mac : « / » cherche dans les recettes et les ingrédients', async () => {
    await mac.goto(`${BASE}#/cuisine`)
    await shortcut(mac, '/', () => mac.waitForFunction(() => document.activeElement?.type === 'search', null, { timeout: 500 }))
    await mac.keyboard.type('crème')
    await visible(mac.getByRole('button', { name: /Gratin dauphinois/ })) // par un ingrédient
    await visible(mac.getByRole('button', { name: /Crème brûlée/ })) // par le nom
    check((await mac.getByRole('button', { name: /Quiche lorraine/ }).count()) === 0, 'filtre inactif')
  })
  await step('Mac : Échap ferme une recette ouverte', async () => {
    await mac.getByRole('button', { name: /Gratin dauphinois/ }).click()
    await visible(mac.getByRole('dialog', { name: 'Gratin dauphinois' }))
    await mac.keyboard.press('Escape')
    await hidden(mac.getByRole('dialog', { name: 'Gratin dauphinois' }))
  })
  await step('Mac : sans compte, les notifications demandent de se connecter', async () => {
    await mac.goto(`${BASE}#/reglages`)
    await visible(mac.getByText('Connecte-toi d’abord', { exact: false }))
  })
  await step('Mac : les raccourcis sont ignorés pendant la saisie', async () => {
    await mac.goto(`${BASE}#/objectifs`)
    await mac.getByLabel('Nouvelle action').first().fill('n')
    check((await mac.getByRole('dialog').count()) === 0, 'raccourci déclenché pendant la saisie')
  })
  await macCtx.close()

  // ——— iPad ———
  for (const [label, viewport, orient] of [
    ['portrait', { width: 834, height: 1194 }, 'portrait'],
    ['paysage', { width: 1194, height: 834 }, 'landscape'],
  ]) {
    const { ctx, page: pad } = await open(browser, { viewport, isMobile: true, hasTouch: true }, { seed: demoState() })
    await step(`iPad en ${label} : format tablette`, async () => {
      await pad.waitForFunction(
        (o) => document.documentElement.dataset.form === 'tablet' && document.documentElement.dataset.orient === o,
        orient,
      )
    })
    await step(`iPad en ${label} : accueil dans l’ordre de la journée, halo entier`, async () => {
      await visible(pad.getByRole('heading', { name: 'Au menu' }))
      const order = (await blockOrder(pad)).join(' | ')
      check(order === HOME_ORDER, `ordre : ${order}`)
      const room = await pad.evaluate(() => {
        const dot = document.querySelector('main button.ring-4')
        return dot.getBoundingClientRect().top - 4 - dot.closest('.overflow-x-auto').getBoundingClientRect().top
      })
      check(room >= 0, `halo rogné de ${-room} px en haut`)
    })
    await ctx.close()
  }

  // ——— iPhone dans un onglet Safari ———
  const iphoneUA =
    'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1'
  const { ctx: safariCtx, page: safari } = await open(
    browser,
    { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, userAgent: iphoneUA },
    { seed: demoState() },
  )
  await step('iPhone : accueil dans l’ordre Aujourd’hui, À venir, Objectifs, Au menu', async () => {
    await visible(safari.getByRole('heading', { name: 'Au menu' }))
    const order = (await blockOrder(safari)).join(' | ')
    check(order === HOME_ORDER, `ordre : ${order}`)
    const days = await safari.locator('main section[aria-label] h3').allTextContents()
    check(days.join(', ') === 'Demain, Jeudi', `« À venir » groupé par : ${days.join(', ')}`)
  })
  await step('iPhone dans Safari : les notifications passent par l’écran d’accueil', async () => {
    await safari.goto(`${BASE}#/reglages`)
    await visible(safari.getByText('ne marchent que depuis l’écran d’accueil', { exact: false }))
    check((await safari.getByRole('button', { name: /Activer sur cet appareil/ }).count()) === 0, 'bouton proposé à tort')
  })
  await safariCtx.close()
} finally {
  await browser.close()
  await server.close()
}

for (const [ok, name, why] of results) console.log(`${ok ? 'ok    ' : 'ÉCHEC '} ${name}${why ? `\n         ${why}` : ''}`)
if (errors.length) console.log(`Erreurs JavaScript :\n${errors.join('\n')}`)
const failed = results.filter(([ok]) => !ok).length + errors.length
console.log(failed ? `\n${failed} problème(s).` : `\n${results.length} vérifications réussies.`)
process.exit(failed ? 1 : 0)
