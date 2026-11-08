import { Injectable } from '@angular/core';
import { SpiroGearConfig, SpiroPenConfig, SpiroStats } from '../models/spirograph.types';
import { SPIRO_PALETTES } from '../data/spiro-presets.data';

/**
 * Service that encapsulates the mathematical parametric equations and harmonic geometry of spirographs.
 */
@Injectable({
  providedIn: 'root',
})
export class SpiroMathService {
  /**
   * Calculates the Greatest Common Divisor (GCD) using the Euclidean algorithm.
   */
  gcd(a: number, b: number): number {
    let x = Math.round(Math.abs(a));
    let y = Math.round(Math.abs(b));
    while (y) {
      const t = y;
      y = x % y;
      x = t;
    }
    return x || 1;
  }

  /**
   * Computes the mathematical statistics of a given gear configuration.
   */
  computeStats(config: SpiroGearConfig, currentTheta = 0): SpiroStats {
    const R = Math.round(config.fixedRadius);
    const r = Math.round(config.wheelRadius);
    const divisor = this.gcd(R, r);

    const numerator = R / divisor;
    const denominator = r / divisor; // Number of revolutions around the center for the curve to close

    // For hypotrochoids & epitrochoids, numerator is the primary petal count
    const petals = numerator;
    const totalTheta = 2 * Math.PI * denominator;
    const progress = Math.min(1.0, currentTheta / totalTheta);
    const isLoopClosed = currentTheta >= totalTheta;

    return {
      numerator,
      denominator,
      petals,
      totalTheta,
      progress,
      isLoopClosed,
    };
  }

  /**
   * Evaluates the point (x, y) on the curve at parameter angle theta (in radians).
   */
  evaluatePoint(
    theta: number,
    config: SpiroGearConfig,
  ): { x: number; y: number } {
    const R = config.fixedRadius;
    const r = config.wheelRadius;
    const d = config.holeDistance;

    if (config.mode === 'hypotrochoid') {
      const diff = R - r;
      const ratio = diff / r;
      const x = diff * Math.cos(theta) + d * Math.cos(ratio * theta);
      const y = diff * Math.sin(theta) - d * Math.sin(ratio * theta);
      return { x, y };
    } else {
      // Epitrochoid
      const sum = R + r;
      const ratio = sum / r;
      const x = sum * Math.cos(theta) - d * Math.cos(ratio * theta);
      const y = sum * Math.sin(theta) - d * Math.sin(ratio * theta);
      return { x, y };
    }
  }

  /**
   * Evaluates the center position of the moving rotor wheel at angle theta.
   */
  evaluateWheelCenter(
    theta: number,
    config: SpiroGearConfig,
  ): { x: number; y: number } {
    const R = config.fixedRadius;
    const r = config.wheelRadius;

    if (config.mode === 'hypotrochoid') {
      const diff = R - r;
      return {
        x: diff * Math.cos(theta),
        y: diff * Math.sin(theta),
      };
    } else {
      const sum = R + r;
      return {
        x: sum * Math.cos(theta),
        y: sum * Math.sin(theta),
      };
    }
  }

  /**
   * Computes the intrinsic rotation angle of the moving rotor wheel at angle theta.
   */
  evaluateWheelRotation(theta: number, config: SpiroGearConfig): number {
    const R = config.fixedRadius;
    const r = config.wheelRadius;

    if (config.mode === 'hypotrochoid') {
      return -((R - r) / r) * theta;
    } else {
      return ((R + r) / r) * theta;
    }
  }

  /**
   * Calculates the stroke color for the pen at parameter angle theta.
   */
  evaluateColor(theta: number, penConfig: SpiroPenConfig, totalTheta: number): string {
    if (penConfig.colorMode === 'single') {
      return penConfig.singleColor;
    }

    if (penConfig.colorMode === 'rainbow-flow') {
      // Smooth 360 degree hue cycle over the course of theta
      const hue = Math.round(((theta * 180) / Math.PI * 0.35) % 360);
      return `hsl(${hue}, 95%, 65%)`;
    }

    // Palette mode: interpolate between palette colors based on progress or theta
    const palette = SPIRO_PALETTES.find((p) => p.id === penConfig.paletteId) ?? SPIRO_PALETTES[0];
    const colors = palette.colors;
    if (colors.length === 0) return '#38bdf8';

    // Normalize parameter between 0 and 1 along loops
    const normalized = (theta / (2 * Math.PI)) % 1;
    const scaled = normalized * colors.length;
    const index = Math.floor(scaled) % colors.length;
    return colors[index];
  }

  /**
   * Detects if the current theta crosses a symmetry petal cusp (outermost apex).
   */
  isPetalApex(theta: number, prevTheta: number, stats: SpiroStats): boolean {
    if (stats.petals <= 0) return false;
    const petalSpan = (2 * Math.PI * stats.denominator) / stats.petals;
    const currentLobe = Math.floor(theta / petalSpan);
    const prevLobe = Math.floor(prevTheta / petalSpan);
    return currentLobe > prevLobe;
  }
}

