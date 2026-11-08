import { describe, it, expect, beforeEach } from 'vitest';
import { SpiroMathService } from './spiro-math.service';
import { SpiroGearConfig, SpiroPenConfig } from '../models/spirograph.types';

describe('SpiroMathService', () => {
  let service: SpiroMathService;

  beforeEach(() => {
    service = new SpiroMathService();
  });

  it('should compute greatest common divisor (GCD) accurately', () => {
    expect(service.gcd(180, 105)).toBe(15);
    expect(service.gcd(200, 80)).toBe(40);
    expect(service.gcd(210, 90)).toBe(30);
    expect(service.gcd(240, 64)).toBe(16);
  });

  it('should compute stats for 180 / 105 gear pair', () => {
    const config: SpiroGearConfig = {
      fixedRadius: 180,
      wheelRadius: 105,
      holeFactor: 0.8,
      holeDistance: 84,
      mode: 'hypotrochoid',
    };
    const stats = service.computeStats(config, 0);
    expect(stats.numerator).toBe(12);
    expect(stats.denominator).toBe(7);
    expect(stats.petals).toBe(12);
    expect(stats.totalTheta).toBeCloseTo(2 * Math.PI * 7, 4);
    expect(stats.progress).toBe(0);
    expect(stats.isLoopClosed).toBe(false);
  });

  it('should evaluate hypotrochoid points correctly at theta = 0', () => {
    const config: SpiroGearConfig = {
      fixedRadius: 100,
      wheelRadius: 40,
      holeFactor: 0.5,
      holeDistance: 20,
      mode: 'hypotrochoid',
    };
    // x(0) = (100 - 40)*cos(0) + 20*cos(0) = 60 + 20 = 80
    // y(0) = (100 - 40)*sin(0) - 20*sin(0) = 0
    const point = service.evaluatePoint(0, config);
    expect(point.x).toBeCloseTo(80, 4);
    expect(point.y).toBeCloseTo(0, 4);
  });

  it('should evaluate epitrochoid points correctly at theta = 0', () => {
    const config: SpiroGearConfig = {
      fixedRadius: 100,
      wheelRadius: 40,
      holeFactor: 0.5,
      holeDistance: 20,
      mode: 'epitrochoid',
    };
    // x(0) = (100 + 40)*cos(0) - 20*cos(0) = 140 - 20 = 120
    // y(0) = 0
    const point = service.evaluatePoint(0, config);
    expect(point.x).toBeCloseTo(120, 4);
    expect(point.y).toBeCloseTo(0, 4);
  });

  it('should evaluate rainbow flow colors without throwing', () => {
    const penConfig: SpiroPenConfig = {
      colorMode: 'rainbow-flow',
      paletteId: 'aurora',
      singleColor: '#fff',
      strokeWidth: 2,
      glowIntensity: 10,
      opacity: 1,
      sparkles: true,
      additiveBlend: true,
    };
    const color = service.evaluateColor(Math.PI, penConfig, 2 * Math.PI);
    expect(color).toContain('hsl(');
  });

  it('should detect petal apex crossings', () => {
    const config: SpiroGearConfig = {
      fixedRadius: 100,
      wheelRadius: 50,
      holeFactor: 0.5,
      holeDistance: 25,
      mode: 'hypotrochoid',
    };
    const stats = service.computeStats(config);
    // petals = 2, denominator = 1. petalSpan = 2*PI*1 / 2 = PI.
    expect(service.isPetalApex(Math.PI + 0.1, Math.PI - 0.1, stats)).toBe(true);
    expect(service.isPetalApex(0.2, 0.1, stats)).toBe(false);
  });
});

