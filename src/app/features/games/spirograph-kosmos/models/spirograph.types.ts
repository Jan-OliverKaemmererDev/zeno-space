/**
 * Configuration for the physical gears of the spirograph.
 */
export interface SpiroGearConfig {
  /** Radius / tooth count of the fixed outer ring (Stator). */
  fixedRadius: number;
  /** Radius / tooth count of the moving gear (Rotor). */
  wheelRadius: number;
  /** Distance of the pen hole from the center of the wheel (0.1 to 1.0 normalized factor of wheelRadius). */
  holeFactor: number;
  /** Actual pixel distance d = wheelRadius * holeFactor. */
  holeDistance: number;
  /** Whether the moving wheel rolls inside (hypotrochoid) or outside (epitrochoid). */
  mode: 'hypotrochoid' | 'epitrochoid';
}

/**
 * Color and stroke rendering settings for the drawing pen.
 */
export interface SpiroPenConfig {
  /** Color generation mode. */
  colorMode: 'rainbow-flow' | 'palette' | 'single';
  /** Chosen color palette when colorMode is 'palette'. */
  paletteId: string;
  /** Single hex or HSL color when colorMode is 'single'. */
  singleColor: string;
  /** Stroke width in pixels (1 to 8). */
  strokeWidth: number;
  /** Neon glow intensity in pixels (0 to 35). */
  glowIntensity: number;
  /** Opacity of the stroke (0.2 to 1.0). */
  opacity: number;
  /** Whether stardust particles emit from the pen tip while drawing. */
  sparkles: boolean;
  /** Additive bloom blending mode ('lighter' vs standard 'source-over'). */
  additiveBlend: boolean;
}

/**
 * Predefined color harmony palette with multiple gradient stops.
 */
export interface ColorPalette {
  id: string;
  name: string;
  icon: string;
  colors: string[];
  glowColor: string;
}

/**
 * A recorded point on a drawn curve.
 */
export interface CurvePoint {
  x: number;
  y: number;
  color: string;
  theta: number;
}

/**
 * A persistent drawing layer containing a completed or active spirograph pattern.
 */
export interface SpiroLayer {
  id: string;
  name: string;
  gearConfig: SpiroGearConfig;
  penConfig: SpiroPenConfig;
  points: CurvePoint[];
  completed: boolean;
  visible: boolean;
  createdAt: number;
}

/**
 * Mathematical statistics calculated for a given gear configuration.
 */
export interface SpiroStats {
  /** Simplified numerator p of the reduced ratio R/r. */
  numerator: number;
  /** Simplified denominator q of the reduced ratio R/r (cycles to close). */
  denominator: number;
  /** Number of symmetry lobes/petals. */
  petals: number;
  /** Total angle needed in radians to fully close the curve (2 * PI * q). */
  totalTheta: number;
  /** Current progress from 0.0 to 1.0. */
  progress: number;
  /** Whether the curve has completed at least one full cycle. */
  isLoopClosed: boolean;
}

/**
 * Curated preset pattern that produces an extraordinary geometric flower or star.
 */
export interface SpiroPreset {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  category: 'sterne' | 'blumen' | 'kosmos' | 'mandala';
  badge: string;
  previewGradient: string;
  layers: Array<{
    gearConfig: SpiroGearConfig;
    penConfig: SpiroPenConfig;
  }>;
}

/**
 * Dynamic particle emitted by the pen tip.
 */
export interface PenSparkle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  alpha: number;
  decay: number;
}

