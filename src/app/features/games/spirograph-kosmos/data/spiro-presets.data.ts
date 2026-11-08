import { ColorPalette, SpiroPreset } from '../models/spirograph.types';

/**
 * Curated luminous color palettes with harmonious neon and cosmic glow.
 */
export const SPIRO_PALETTES: ColorPalette[] = [
  {
    id: 'aurora',
    name: 'Aurora Borealis',
    icon: '✨',
    colors: ['#38bdf8', '#34d399', '#a7f3d0', '#818cf8', '#c084fc'],
    glowColor: 'rgba(56, 189, 248, 0.45)',
  },
  {
    id: 'solaris',
    name: 'Solaris Eruption',
    icon: '🔥',
    colors: ['#fde047', '#fb923c', '#f87171', '#ef4444', '#fbbf24'],
    glowColor: 'rgba(251, 146, 60, 0.5)',
  },
  {
    id: 'deep-space',
    name: 'Tiefraum & Sterne',
    icon: '🌌',
    colors: ['#818cf8', '#c084fc', '#f472b6', '#38bdf8', '#e0e7ff'],
    glowColor: 'rgba(192, 132, 252, 0.45)',
  },
  {
    id: 'cyberpunk',
    name: 'Cyberpunk Neon',
    icon: '⚡',
    colors: ['#f43f5e', '#ec4899', '#06b6d4', '#10b981', '#fbbf24'],
    glowColor: 'rgba(236, 72, 153, 0.55)',
  },
  {
    id: 'pastel-zen',
    name: 'Pastell-Zen',
    icon: '🌸',
    colors: ['#fbcfe8', '#e9d5ff', '#bae6fd', '#bbf7d0', '#fef08a'],
    glowColor: 'rgba(244, 114, 182, 0.35)',
  },
  {
    id: 'golden-silk',
    name: 'Gold & Seide',
    icon: '👑',
    colors: ['#fef08a', '#facc15', '#eab308', '#ca8a04', '#fffbeb'],
    glowColor: 'rgba(250, 204, 21, 0.5)',
  },
];

/**
 * Curated preset masterpieces demonstrating the artistic depth of hypotrochoids and epitrochoids.
 */
export const SPIRO_PRESETS: SpiroPreset[] = [
  {
    id: 'kosmischer-lotus',
    title: 'Kosmischer Lotus',
    subtitle: '12-blättrige Blüten-Symmetrie',
    description: 'Eine majestätische 12-blättrige Blume mit 7 Umlauf-Zyklen in sanft leuchtenden Aurora-Farben.',
    category: 'blumen',
    badge: 'Zen Favorit',
    previewGradient: 'linear-gradient(135deg, #38bdf8 0%, #34d399 50%, #c084fc 100%)',
    layers: [
      {
        gearConfig: {
          fixedRadius: 180,
          wheelRadius: 105,
          holeFactor: 0.8,
          holeDistance: 84,
          mode: 'hypotrochoid',
        },
        penConfig: {
          colorMode: 'palette',
          paletteId: 'aurora',
          singleColor: '#38bdf8',
          strokeWidth: 2.2,
          glowIntensity: 18,
          opacity: 0.9,
          sparkles: true,
          additiveBlend: true,
        },
      },
    ],
  },
  {
    id: 'stern-von-antares',
    title: 'Stern von Antares',
    subtitle: 'Klassischer 5-zackiger Stern',
    description: 'Ein messerscharfer, feuriger 5-Stern mit hoher Liniendichte und feurigem Sonnen-Glanz.',
    category: 'sterne',
    badge: 'Klassiker',
    previewGradient: 'linear-gradient(135deg, #fde047 0%, #fb923c 50%, #ef4444 100%)',
    layers: [
      {
        gearConfig: {
          fixedRadius: 200,
          wheelRadius: 80,
          holeFactor: 0.9,
          holeDistance: 72,
          mode: 'hypotrochoid',
        },
        penConfig: {
          colorMode: 'palette',
          paletteId: 'solaris',
          singleColor: '#fb923c',
          strokeWidth: 2.0,
          glowIntensity: 20,
          opacity: 0.95,
          sparkles: true,
          additiveBlend: true,
        },
      },
    ],
  },
  {
    id: 'sonneneruption',
    title: 'Sonneneruption',
    subtitle: 'Extravagante Epitrochoide',
    description: 'Das Rad rollt außen am Ring ab – es entsteht eine spektakuläre Sonnenblüte mit 12 Strahlen.',
    category: 'kosmos',
    badge: 'Epitrochoide',
    previewGradient: 'linear-gradient(135deg, #facc15 0%, #fb923c 60%, #f43f5e 100%)',
    layers: [
      {
        gearConfig: {
          fixedRadius: 120,
          wheelRadius: 70,
          holeFactor: 0.85,
          holeDistance: 59.5,
          mode: 'epitrochoid',
        },
        penConfig: {
          colorMode: 'palette',
          paletteId: 'golden-silk',
          singleColor: '#facc15',
          strokeWidth: 2.4,
          glowIntensity: 22,
          opacity: 0.9,
          sparkles: true,
          additiveBlend: true,
        },
      },
    ],
  },
  {
    id: 'nautilus-seide',
    title: 'Nautilus & Seide',
    subtitle: '15-fache feine Schleier-Symmetrie',
    description: 'Extrem feine Schleierlinien wie Seidenfäden im Wind in zartem Kirschblüten-Pastell.',
    category: 'blumen',
    badge: 'Feingewebe',
    previewGradient: 'linear-gradient(135deg, #fbcfe8 0%, #e9d5ff 50%, #bae6fd 100%)',
    layers: [
      {
        gearConfig: {
          fixedRadius: 240,
          wheelRadius: 64,
          holeFactor: 0.82,
          holeDistance: 52.5,
          mode: 'hypotrochoid',
        },
        penConfig: {
          colorMode: 'palette',
          paletteId: 'pastel-zen',
          singleColor: '#fbcfe8',
          strokeWidth: 1.6,
          glowIntensity: 14,
          opacity: 0.85,
          sparkles: false,
          additiveBlend: true,
        },
      },
    ],
  },
  {
    id: 'cyberpunk-mandala',
    title: 'Cyberpunk Meisterwerk',
    subtitle: 'Doppel-Schicht Moiré-Mandala',
    description: 'Zwei überlagerte Frequenz-Ebenen in leuchtendem Neon-Pink und Cyan erzeugen ein pulsierendes Moiré-Gitter.',
    category: 'mandala',
    badge: 'Multi-Layer',
    previewGradient: 'linear-gradient(135deg, #f43f5e 0%, #06b6d4 100%)',
    layers: [
      {
        gearConfig: {
          fixedRadius: 210,
          wheelRadius: 90,
          holeFactor: 0.85,
          holeDistance: 76.5,
          mode: 'hypotrochoid',
        },
        penConfig: {
          colorMode: 'single',
          paletteId: 'cyberpunk',
          singleColor: '#f43f5e',
          strokeWidth: 2.0,
          glowIntensity: 20,
          opacity: 0.85,
          sparkles: true,
          additiveBlend: true,
        },
      },
      {
        gearConfig: {
          fixedRadius: 210,
          wheelRadius: 90,
          holeFactor: 0.5,
          holeDistance: 45,
          mode: 'hypotrochoid',
        },
        penConfig: {
          colorMode: 'single',
          paletteId: 'cyberpunk',
          singleColor: '#06b6d4',
          strokeWidth: 1.8,
          glowIntensity: 20,
          opacity: 0.9,
          sparkles: true,
          additiveBlend: true,
        },
      },
    ],
  },
  {
    id: 'regenbogen-wirbel',
    title: 'Kosmischer Regenbogen',
    subtitle: 'Spektraler Farbfluss (360° Hue)',
    description: 'Ein fließender Regenbogen, der sich um sich selbst windet und das gesamte Farbspektrum des Lichts entfaltet.',
    category: 'kosmos',
    badge: 'Spektral',
    previewGradient: 'linear-gradient(135deg, #f43f5e 0%, #eab308 30%, #10b981 60%, #3b82f6 100%)',
    layers: [
      {
        gearConfig: {
          fixedRadius: 216,
          wheelRadius: 96,
          holeFactor: 0.75,
          holeDistance: 72,
          mode: 'hypotrochoid',
        },
        penConfig: {
          colorMode: 'rainbow-flow',
          paletteId: 'aurora',
          singleColor: '#38bdf8',
          strokeWidth: 2.5,
          glowIntensity: 22,
          opacity: 0.95,
          sparkles: true,
          additiveBlend: true,
        },
      },
    ],
  },
];

