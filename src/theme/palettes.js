// Collection de thèmes. Chaque palette donne 6 couleurs ; tout le reste est calculé
// (buildTheme.js) avec un contraste d'au moins 4,5:1 pour le texte.
//   canvas  : fond de page        card   : surfaces (cartes, champs)
//   ink     : texte principal     accent : boutons, cases, mots en italique
//   accent2 : accent secondaire   panel  : panneau mis en avant (couleurs inversées)

export const DEFAULT_THEME_ID = 'lin'

export const PALETTES = [
  // Clairs
  { id: 'lin', name: 'Lin et vert nacré', mode: 'light', canvas: '#E8E1D3', card: '#F4EFE6', ink: '#1E2A22', accent: '#1C542D', accent2: '#B08443', panel: '#1C542D' },
  { id: 'sauge', name: 'Sauge', mode: 'light', canvas: '#E4E7DC', card: '#F2F4EC', ink: '#1D2620', accent: '#46664A', accent2: '#C29A5B', panel: '#2D4231' },
  { id: 'ble', name: 'Blé et encre', mode: 'light', canvas: '#F1E9DA', card: '#FAF5EC', ink: '#1B2232', accent: '#22375A', accent2: '#C58A2E', panel: '#22375A' },
  { id: 'olive', name: 'Olive et miel', mode: 'light', canvas: '#ECE7D6', card: '#F7F3E6', ink: '#23231A', accent: '#5B5E1F', accent2: '#D7A63E', panel: '#3A3B17' },
  { id: 'terre', name: 'Terre cuite', mode: 'light', canvas: '#EFE2D4', card: '#F9F1E8', ink: '#2A1E17', accent: '#A4482A', accent2: '#5F7F69', panel: '#3B2219' },
  { id: 'abricot', name: 'Abricot et menthe', mode: 'light', canvas: '#F8ECE3', card: '#FEF7F1', ink: '#2A201B', accent: '#B5652A', accent2: '#6BA89A', panel: '#2E4A44' },
  { id: 'cerisier', name: 'Fleur de cerisier', mode: 'light', canvas: '#F5E7E9', card: '#FDF5F6', ink: '#2A1C20', accent: '#A8385A', accent2: '#8DAF73', panel: '#3D1E2A' },
  { id: 'lavande', name: 'Lavande', mode: 'light', canvas: '#ECE8F2', card: '#F8F6FB', ink: '#221D2C', accent: '#644A99', accent2: '#D98FA8', panel: '#2C2340' },
  { id: 'porcelaine', name: 'Porcelaine', mode: 'light', canvas: '#E9EDF1', card: '#F8FAFC', ink: '#18212D', accent: '#2B5A8A', accent2: '#D49A3A', panel: '#1D2B40' },
  { id: 'ciel', name: "Ciel d'hiver", mode: 'light', canvas: '#E6EEF2', card: '#F6FAFB', ink: '#14232B', accent: '#1F6E86', accent2: '#E2A03F', panel: '#123441' },
  { id: 'papier', name: 'Papier', mode: 'light', canvas: '#ECECE8', card: '#F9F9F7', ink: '#1A1A1A', accent: '#1A1A1A', accent2: '#8C8C88', panel: '#1A1A1A' },
  // Sombres
  { id: 'foret', name: 'Forêt nacrée', mode: 'dark', canvas: '#101C16', card: '#182820', ink: '#ECE5D6', accent: '#3C8C5A', accent2: '#C9A766', panel: '#E8E1D3' },
  { id: 'sapin', name: 'Sapin et houx', mode: 'dark', canvas: '#0F1F19', card: '#173026', ink: '#F5EDE2', accent: '#D44A48', accent2: '#E8C468', panel: '#F5EDE2' },
  { id: 'bordeaux', name: 'Bordeaux', mode: 'dark', canvas: '#1C0D10', card: '#281418', ink: '#F2E5E0', accent: '#C24A45', accent2: '#E6C79C', panel: '#F2E5E0' },
  { id: 'cacao', name: 'Cacao', mode: 'dark', canvas: '#1E1510', card: '#2A1E17', ink: '#F2E7DA', accent: '#D59C61', accent2: '#9BBFD6', panel: '#F2E7DA' },
  { id: 'automne', name: 'Automne profond', mode: 'dark', canvas: '#1C140F', card: '#291D15', ink: '#F3E6D5', accent: '#D8812C', accent2: '#E2B23E', panel: '#F3E6D5' },
  { id: 'prune', name: 'Prune', mode: 'dark', canvas: '#1B0F1F', card: '#27172C', ink: '#F3E7F2', accent: '#C67BB8', accent2: '#F0C3D5', panel: '#F3E7F2' },
  { id: 'minuit', name: 'Soleil de minuit', mode: 'dark', canvas: '#0E1530', card: '#161F41', ink: '#ECEFF8', accent: '#F0BF4C', accent2: '#E2578C', panel: '#ECEFF8' },
  { id: 'encre', name: 'Encre marine', mode: 'dark', canvas: '#0A1922', card: '#112533', ink: '#E6F0F4', accent: '#4AB0C4', accent2: '#EFC56E', panel: '#E6F0F4' },
  { id: 'matcha', name: 'Fraise matcha', mode: 'dark', canvas: '#131A11', card: '#1C2619', ink: '#EDF3E6', accent: '#9AC277', accent2: '#F09AAE', panel: '#EDF3E6' },
  { id: 'ardoise', name: 'Ardoise', mode: 'dark', canvas: '#15171B', card: '#1E2127', ink: '#ECEDEF', accent: '#88B0F2', accent2: '#EE8A80', panel: '#ECEDEF' },
  { id: 'citron', name: 'Citron vert', mode: 'dark', canvas: '#121411', card: '#1B1F1A', ink: '#EFF2E8', accent: '#C4F034', accent2: '#F25AA0', panel: '#EFF2E8' },
  { id: 'ebene', name: 'Ébène', mode: 'dark', canvas: '#0C0C0C', card: '#171717', ink: '#F1F1F1', accent: '#F1F1F1', accent2: '#8E8E8E', panel: '#F1F1F1' },
]

export const getPalette = (id) => PALETTES.find((p) => p.id === id) || PALETTES.find((p) => p.id === DEFAULT_THEME_ID)
