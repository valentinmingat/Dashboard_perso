// Format de l'interface à partir de la taille de la fenêtre et du type d'écran.
//   phone   : téléphone, ou fenêtre étroite
//   tablet  : écran tactile plus grand (iPad), ou fenêtre moyenne
//   desktop : grand écran avec souris ou pavé tactile (Mac)
// L'iPad se présente comme un Mac (« MacIntel ») mais annonce plusieurs points de contact ;
// avec un trackpad, son pointeur principal peut être « fin » : on le reconnaît quand même.
export function classify({ width, height, coarse = false, touchPoints = 0, platform = '' }) {
  const iPad = touchPoints > 1 && /^(MacIntel|iPad)/.test(platform)
  const touch = coarse || iPad
  let form = 'desktop'
  if (width < 700 || (touch && Math.min(width, height) < 500)) form = 'phone'
  else if (touch || width < 1100) form = 'tablet'
  return { form, orient: width >= height ? 'landscape' : 'portrait' }
}
