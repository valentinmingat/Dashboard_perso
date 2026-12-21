// Petits outils de couleur (sRGB) : mélange, luminance et contraste WCAG.

export function hexToRgb(hex) {
  let h = hex.replace('#', '')
  if (h.length === 3) h = h.split('').map((c) => c + c).join('')
  const n = parseInt(h, 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}

export function rgbToHex(rgb) {
  return (
    '#' +
    rgb
      .map((v) => Math.round(Math.min(255, Math.max(0, v))).toString(16).padStart(2, '0'))
      .join('')
      .toUpperCase()
  )
}

// Mélange `a` et `b` ; `weight` est la part de `a` (0 à 1).
export function mix(a, b, weight) {
  const A = hexToRgb(a)
  const B = hexToRgb(b)
  return rgbToHex(A.map((v, i) => v * weight + B[i] * (1 - weight)))
}

export function luminance(hex) {
  const [r, g, b] = hexToRgb(hex).map((v) => {
    const c = v / 255
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

export function contrast(a, b) {
  const la = luminance(a)
  const lb = luminance(b)
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05)
}

// Rapproche `color` de `toward` par petits pas jusqu'à atteindre `ratio` contre chaque fond.
export function ensureContrast(color, backgrounds, ratio, toward) {
  for (let step = 0; step <= 50; step++) {
    const candidate = step === 0 ? color : mix(toward, color, step / 50)
    if (backgrounds.every((bg) => contrast(candidate, bg) >= ratio)) return candidate
  }
  return toward
}
