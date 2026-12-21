// Données d'exemple pour les captures et le test de bout en bout.
// `demoState` s'exécute DANS la page (addInitScript) : aucune dépendance extérieure,
// les dates sont calculées par rapport au jour courant du navigateur.
export function demoState({ theme = 'lin', nightTheme = null, firstName = 'Valentin' } = {}) {
  const pad = (n) => String(n).padStart(2, '0')
  const key = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
  const day = (n) => {
    const d = new Date()
    d.setHours(12, 0, 0, 0)
    d.setDate(d.getDate() + n)
    return key(d)
  }
  const monday = (() => {
    const d = new Date()
    const w = d.getDay() || 7
    return 1 - w
  })()
  const now = Date.now()
  const stamp = (doc, i = 0) => ({ ...doc, createdAt: now - (100 - i) * 864e5, updatedAt: now - i * 1000 })
  const byId = (list) => Object.fromEntries(list.map((x, i) => [x.id, stamp(x, i)]))

  const events = byId([
    { id: 'e1', title: "Point d'équipe", date: day(0), start: '09:30', end: '10:30', group: 'travail' },
    { id: 'e2', title: 'Déjeuner avec Camille', date: day(0), start: '12:30', end: '13:45', group: 'perso' },
    { id: 'e3', title: 'Séance de kiné', date: day(1), start: '18:00', end: '18:45', group: 'sante' },
    { id: 'e4', title: 'Course à pied', date: day(1), start: '07:15', end: '08:00', group: 'loisirs' },
    { id: 'e5', title: 'Réveillon chez mes parents', date: day(3), start: '19:30', end: '23:30', group: 'famille' },
    { id: 'e6', title: 'Noël', date: day(4), allDay: true, group: 'famille' },
    { id: 'e7', title: 'Week-end à Annecy', date: day(5), endDate: day(6), allDay: true, group: 'loisirs' },
    { id: 'e8', title: 'Contrôle technique', date: day(-3), start: '14:00', end: '15:00', group: 'admin' },
    { id: 'e9', title: 'Dentiste', date: day(9), start: '10:00', end: '10:30', group: 'sante' },
    { id: 'e10', title: 'Revue de projet', date: day(0), start: '15:00', end: '16:30', group: 'travail' },
    { id: 'e11', title: 'Atelier poterie', date: day(-5), start: '18:30', end: '20:30', group: 'loisirs' },
    { id: 'e12', title: 'Impôts : déclaration en ligne', date: day(16), allDay: true, group: 'admin' },
  ])

  const reminders = byId([
    { id: 'r1', title: 'Appeler le garage', kind: 'once', date: day(0), time: '08:30', important: true, done: false },
    { id: 'r2', title: 'Prendre les vitamines', kind: 'daily', days: [], time: '07:30', doneOn: {} },
    { id: 'r3', title: 'Étirements', kind: 'daily', days: [1, 3, 5], doneOn: {} },
    { id: 'r4', title: "Payer la facture d'électricité", kind: 'once', date: day(-1), important: true, done: false },
    { id: 'r5', title: 'Acheter les cadeaux de Noël', kind: 'once', date: day(2), done: false },
    { id: 'r6', title: 'Trier les photos de vacances', kind: 'someday', done: false },
    { id: 'r7', title: 'Renouveler le passeport', kind: 'someday', important: true, done: false },
    { id: 'r8', title: 'Arroser les plantes', kind: 'once', date: day(0), done: true, doneAt: now - 3600e3 },
    { id: 'r9', title: 'Réserver le restaurant du 31', kind: 'once', date: day(4), time: '11:00', done: false },
  ])

  const goals = byId([
    {
      id: 'g1',
      title: 'Courir un semi-marathon',
      success: 'Finir les 21,1 km en moins de deux heures',
      targetDate: day(112),
      group: 'loisirs',
      milestones: [
        { id: 'm1', title: 'Courir 5 km sans pause', date: day(-67), done: true },
        { id: 'm2', title: "10 km en moins d'une heure", date: day(-16), done: true },
        { id: 'm3', title: 'Sortie longue de 15 km', date: day(34), done: false },
        { id: 'm4', title: "18 km à l'allure cible", date: day(76), done: false },
      ],
      actions: [
        { id: 'a1', title: "S'inscrire à la course", done: true },
        { id: 'a2', title: 'Acheter des chaussures de course', done: false },
      ],
    },
    {
      id: 'g2',
      title: "Apprendre l'italien",
      success: 'Tenir une conversation pendant les vacances à Rome',
      targetDate: day(191),
      group: 'perso',
      milestones: [
        { id: 'm5', title: 'Finir le niveau A1', date: day(-21), done: true },
        { id: 'm6', title: 'Quinze minutes de conversation', date: day(69), done: false },
        { id: 'm7', title: 'Lire un roman en italien', date: day(161), done: false },
      ],
      actions: [{ id: 'a3', title: 'Trouver un partenaire de conversation', done: false }],
    },
    {
      id: 'g3',
      title: 'Rénover la salle de bain',
      targetDate: day(100),
      group: 'famille',
      milestones: [
        { id: 'm8', title: 'Choisir le carrelage', date: day(-3), done: true },
        { id: 'm9', title: 'Devis du plombier', date: day(20), done: false },
        { id: 'm10', title: 'Travaux', date: day(84), done: false },
      ],
      actions: [],
    },
  ])

  const recipe = (id, name, category, extra = {}) => ({ id, name, category, ...extra })
  const recipes = byId([
    recipe('gratin', 'Gratin dauphinois', 'plat', {
      servings: 6,
      prep: 20,
      cook: 75,
      ingredients: [
        '1,5 kg de pommes de terre à chair ferme',
        '50 cl de crème entière',
        '50 cl de lait entier',
        "2 gousses d'ail",
        '30 g de beurre',
        'Noix de muscade',
        'Sel et poivre',
      ],
      steps: [
        'Préchauffer le four à 150 °C.',
        'Éplucher les pommes de terre et les couper en rondelles de 3 mm, sans les laver.',
        "Frotter un plat à gratin avec une gousse d'ail coupée en deux, puis le beurrer.",
        "Porter à frémissement le lait, la crème, l'ail écrasé, la muscade, le sel et le poivre.",
        'Ajouter les pommes de terre et cuire 10 minutes à feu doux en remuant délicatement.',
        "Verser dans le plat et enfourner 1 h 15, jusqu'à ce que le dessus soit bien doré.",
      ],
      notes: "Ne pas laver les pommes de terre après la découpe : leur amidon lie la sauce.",
    }),
    recipe('blanquette', 'Blanquette de veau', 'plat', {
      servings: 6,
      prep: 30,
      cook: 120,
      ingredients: [
        'Pour la viande :',
        "1,2 kg d'épaule de veau",
        '2 carottes',
        '1 oignon piqué de 2 clous de girofle',
        '1 bouquet garni',
        'Pour la sauce :',
        '250 g de champignons de Paris',
        '40 g de beurre',
        '40 g de farine',
        '20 cl de crème fraîche',
        "1 jaune d'œuf",
        '1/2 citron',
      ],
      steps: [
        "Couvrir la viande d'eau froide, porter à ébullition et écumer.",
        "Ajouter les carottes, l'oignon et le bouquet garni ; cuire 1 h 30 à petit feu.",
        'La sauce :',
        'Faire un roux avec le beurre et la farine, puis mouiller avec 1 litre de bouillon.',
        'Ajouter les champignons et laisser épaissir 10 minutes.',
        "Hors du feu, lier avec la crème, le jaune d'œuf et le jus de citron. Remettre la viande.",
      ],
    }),
    recipe('risotto', 'Risotto aux champignons', 'plat', { servings: 4, prep: 15, cook: 25 }),
    recipe('basquaise', 'Poulet basquaise', 'plat', { servings: 4, prep: 20, cook: 50 }),
    recipe('quiche', 'Quiche lorraine', 'plat', { servings: 6, prep: 15, cook: 35 }),
    recipe('lasagnes', 'Lasagnes à la bolognaise', 'plat', { servings: 6, prep: 40, cook: 45 }),
    recipe('pesto', 'Pâtes au pesto', 'plat', { servings: 2, prep: 10, cook: 10 }),
    recipe('potimarron', 'Velouté de potimarron', 'entree', { servings: 4, prep: 15, cook: 30 }),
    recipe('mimosa', 'Œufs mimosa', 'entree', { servings: 4, prep: 15, cook: 10 }),
    recipe('lentilles', 'Salade de lentilles', 'entree', { servings: 4, prep: 15, cook: 20 }),
    recipe('tarte', 'Tarte aux pommes', 'dessert', { servings: 8, prep: 25, cook: 40 }),
    recipe('mousse', 'Mousse au chocolat', 'dessert', { servings: 6, prep: 20 }),
    recipe('creme', 'Crème brûlée', 'dessert', { servings: 6, prep: 15, cook: 50 }),
    recipe('ile', 'Île flottante', 'dessert', { servings: 4, prep: 25, cook: 10 }),
    recipe('vin', 'Vin chaud', 'boisson', { servings: 6, prep: 10, cook: 15 }),
    recipe('citronnade', 'Citronnade maison', 'boisson', { servings: 6, prep: 10 }),
    recipe('bechamel', 'Sauce béchamel', 'sauce', { prep: 5, cook: 10 }),
    recipe('vinaigrette', 'Vinaigrette à la moutarde', 'sauce', { prep: 5 }),
    recipe('puree', 'Purée de pommes de terre', 'sauce', { servings: 4, prep: 15, cook: 25 }),
  ])

  const link = (id) => ({ text: recipes[id].name, recipeId: id })
  const meals = byId([
    { id: day(monday + 0), midi: [link('lentilles')], soir: [link('potimarron'), link('quiche')] },
    { id: day(monday + 1), midi: [{ text: 'Restes de quiche' }], soir: [link('risotto')] },
    { id: day(monday + 2), midi: [link('pesto')], soir: [link('basquaise')] },
    { id: day(monday + 3), soir: [{ text: 'Réveillon chez mes parents' }] },
    { id: day(monday + 4), midi: [link('blanquette'), link('ile')] },
    { id: day(monday + 5), midi: [{ text: 'Pique-nique au lac' }], soir: [link('gratin')] },
  ])

  for (const m of Object.values(meals)) delete m.id
  for (const list of [events, reminders, goals, recipes]) for (const doc of Object.values(list)) delete doc.id

  return {
    version: 1,
    settings: {},
    data: { prefs: { main: { theme, nightTheme, firstName, updatedAt: now } }, events, reminders, goals, recipes, meals },
  }
}
