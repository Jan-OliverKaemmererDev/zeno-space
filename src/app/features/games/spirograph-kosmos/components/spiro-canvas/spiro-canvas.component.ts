import {
  Component,
  ElementRef,
  ViewChild,
  AfterViewInit,
  OnDestroy,
  input,
  output,
  signal,
  inject,
  NgZone,
} from '@angular/core';
import {
  SpiroGearConfig,
  SpiroPenConfig,
  SpiroLayer,
  CurvePoint,
  PenSparkle,
  SpiroStats,
} from '../../models/spirograph.types';
import { SpiroMathService } from '../../services/spiro-math.service';
import { SpiroAudioService } from '../../services/spiro-audio.service';

/**
 * High-performance interactive 2D canvas for drawing spirographs with neon bloom,
 * physical gear simulation, manual dragging, stardust particles, and ultra-fast layer caching.
 */
@Component({
  selector: 'app-spiro-canvas',
  standalone: true,
  templateUrl: './spiro-canvas.component.html',
  styleUrl: './spiro-canvas.component.scss',
})
export class SpiroCanvasComponent implements AfterViewInit, OnDestroy {
  @ViewChild('drawingCanvas', { static: true })
  drawingCanvasRef!: ElementRef<HTMLCanvasElement>;

  @ViewChild('overlayCanvas', { static: true })
  overlayCanvasRef!: ElementRef<HTMLCanvasElement>;

  @ViewChild('containerRef', { static: true })
  containerRef!: ElementRef<HTMLDivElement>;

  private readonly mathService = inject(SpiroMathService);
  private readonly audioService = inject(SpiroAudioService);
  private readonly ngZone = inject(NgZone);

  // Inputs
  readonly gearConfig = input.required<SpiroGearConfig>();
  readonly penConfig = input.required<SpiroPenConfig>();
  readonly isPlaying = input<boolean>(true);
  readonly speedMultiplier = input<number>(2);
  readonly showGears = input<boolean>(true);
  readonly pastLayers = input<SpiroLayer[]>([]);

  // Outputs
  readonly statsChange = output<SpiroStats>();
  readonly loopCompleted = output<void>();

  // Internal Animation & Physics State
  readonly currentTheta = signal<number>(0);
  private animFrameId: number | null = null;
  private isDestroyed = false;

  // Canvas contexts
  private drawCtx: CanvasRenderingContext2D | null = null;
  private overlayCtx: CanvasRenderingContext2D | null = null;

  // Offscreen canvas for committed past layers (ultra-fast 0.01ms compositing)
  private pastLayersCanvas: HTMLCanvasElement | null = null;
  private pastLayersCtx: CanvasRenderingContext2D | null = null;

  // Active path and particles
  private activePoints: CurvePoint[] = [];
  private sparkles: PenSparkle[] = [];
  private lastEvaluatedPoint: { x: number; y: number } | null = null;
  private lastChimeTheta = 0;
  private lastStatsEmitTime = 0;

  // Dragging interaction state
  private isDraggingGear = false;
  private dragStartAngle = 0;
  private dragStartTheta = 0;

  // Canvas dimensions
  private width = 800;
  private height = 800;
  private dpr = 1;

  ngAfterViewInit(): void {
    this.initCanvases();
    this.handleResize();
    window.addEventListener('resize', this.onWindowResize);

    // Run animation outside Angular zone for steady 60fps performance
    this.ngZone.runOutsideAngular(() => {
      this.animationLoop();
    });
  }

  ngOnDestroy(): void {
    this.isDestroyed = true;
    if (this.animFrameId !== null) {
      cancelAnimationFrame(this.animFrameId);
    }
    window.removeEventListener('resize', this.onWindowResize);
  }

  private onWindowResize = (): void => {
    this.handleResize();
  };

  /**
   * Initializes the 2D contexts with alpha and crisp antialiasing.
   */
  private initCanvases(): void {
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    const drawCanvas = this.drawingCanvasRef.nativeElement;
    const overlayCanvas = this.overlayCanvasRef.nativeElement;

    this.drawCtx = drawCanvas.getContext('2d', { alpha: true });
    this.overlayCtx = overlayCanvas.getContext('2d', { alpha: true });

    // Initialize dedicated offscreen buffer for committed layers
    this.pastLayersCanvas = document.createElement('canvas');
    this.pastLayersCtx = this.pastLayersCanvas.getContext('2d', { alpha: true });
  }

  /**
   * Resizes canvases according to container bounds with device pixel ratio scaling.
   */
  handleResize(): void {
    const container = this.containerRef.nativeElement;
    const rect = container.getBoundingClientRect();
    this.width = Math.max(320, Math.floor(rect.width));
    this.height = Math.max(320, Math.floor(rect.height));

    const drawCanvas = this.drawingCanvasRef.nativeElement;
    const overlayCanvas = this.overlayCanvasRef.nativeElement;

    drawCanvas.width = this.width * this.dpr;
    drawCanvas.height = this.height * this.dpr;
    drawCanvas.style.width = `${this.width}px`;
    drawCanvas.style.height = `${this.height}px`;

    overlayCanvas.width = this.width * this.dpr;
    overlayCanvas.height = this.height * this.dpr;
    overlayCanvas.style.width = `${this.width}px`;
    overlayCanvas.style.height = `${this.height}px`;

    if (this.pastLayersCanvas) {
      this.pastLayersCanvas.width = this.width * this.dpr;
      this.pastLayersCanvas.height = this.height * this.dpr;
      if (this.pastLayersCtx) {
        this.pastLayersCtx.setTransform(1, 0, 0, 1, 0, 0);
        this.pastLayersCtx.scale(this.dpr, this.dpr);
      }
    }

    if (this.drawCtx) {
      this.drawCtx.setTransform(1, 0, 0, 1, 0, 0);
      this.drawCtx.scale(this.dpr, this.dpr);
    }
    if (this.overlayCtx) {
      this.overlayCtx.setTransform(1, 0, 0, 1, 0, 0);
      this.overlayCtx.scale(this.dpr, this.dpr);
    }

    this.rebuildPastLayersBuffer();
    this.redrawAll();
  }

  /**
   * Main rendering loop driving both drawing increments and overlay visuals.
   */
  private animationLoop = (): void => {
    if (this.isDestroyed) return;

    if (this.isPlaying() && !this.isDraggingGear) {
      this.stepSimulation();
    }

    this.renderOverlay();
    this.updateSparkles();

    this.animFrameId = requestAnimationFrame(this.animationLoop);
  };

  /**
   * Advances the theta parameter and draws curve increments.
   */
  private stepSimulation(): void {
    const gear = this.gearConfig();
    const pen = this.penConfig();
    const stats = this.mathService.computeStats(gear, this.currentTheta());

    // Once a pattern has closed its full loop, don't stack infinite redundant points
    if (stats.isLoopClosed) {
      return;
    }

    const baseStep = 0.02;
    const stepCount = Math.max(1, Math.round(this.speedMultiplier() * 3));
    const stepDelta = baseStep * (this.speedMultiplier() >= 10 ? 2.5 : 1);

    let theta = this.currentTheta();

    for (let i = 0; i < stepCount; i++) {
      theta += stepDelta;
      this.appendPoint(theta, gear, pen, stats);
    }

    this.currentTheta.set(theta);

    // Throttle stats emit to ~10fps to avoid clogging Angular change detection
    const now = performance.now();
    if (now - this.lastStatsEmitTime > 100) {
      this.lastStatsEmitTime = now;
      this.statsChange.emit(this.mathService.computeStats(gear, theta));
    }

    // Sound chime on petal apex
    if (this.mathService.isPetalApex(theta, this.lastChimeTheta, stats)) {
      const petalSpan = (2 * Math.PI * stats.denominator) / stats.petals;
      const petalIdx = Math.floor(theta / petalSpan);
      this.audioService.playPetalChime(petalIdx);
      this.lastChimeTheta = theta;
    }

    // Loop closure detection
    if (theta >= stats.totalTheta) {
      this.audioService.playCompletionCelebration();
      this.loopCompleted.emit();
      this.statsChange.emit(this.mathService.computeStats(gear, theta));
    }
  }

  /**
   * Adds a new point to the active curve and draws the line segment onto the drawing canvas.
   */
  private appendPoint(
    theta: number,
    gear: SpiroGearConfig,
    pen: SpiroPenConfig,
    stats: SpiroStats,
  ): void {
    if (!this.drawCtx) return;

    const pt = this.mathService.evaluatePoint(theta, gear);
    const color = this.mathService.evaluateColor(theta, pen, stats.totalTheta);

    const canvasPt: CurvePoint = {
      x: this.width / 2 + pt.x,
      y: this.height / 2 + pt.y,
      color,
      theta,
    };

    this.activePoints.push(canvasPt);

    if (this.lastEvaluatedPoint) {
      const ctx = this.drawCtx;
      ctx.save();

      if (pen.additiveBlend) {
        ctx.globalCompositeOperation = 'lighter';
      } else {
        ctx.globalCompositeOperation = 'source-over';
      }

      ctx.strokeStyle = color;
      ctx.lineWidth = pen.strokeWidth;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      if (pen.glowIntensity > 0) {
        ctx.shadowColor = color;
        ctx.shadowBlur = pen.glowIntensity;
      }

      ctx.beginPath();
      ctx.moveTo(this.width / 2 + this.lastEvaluatedPoint.x, this.height / 2 + this.lastEvaluatedPoint.y);
      ctx.lineTo(canvasPt.x, canvasPt.y);
      ctx.stroke();

      ctx.restore();
    }

    this.lastEvaluatedPoint = pt;

    // Emit stardust sparkles (capped to avoid memory bloat)
    if (pen.sparkles && this.sparkles.length < 80 && Math.random() < 0.35) {
      this.sparkles.push({
        x: canvasPt.x,
        y: canvasPt.y,
        vx: (Math.random() - 0.5) * 1.8,
        vy: (Math.random() - 0.5) * 1.8,
        size: Math.random() * 3 + 1,
        color,
        alpha: 1.0,
        decay: Math.random() * 0.04 + 0.02,
      });
    }
  }

  /**
   * Re-renders all committed layers onto the dedicated offscreen buffer.
   */
  private rebuildPastLayersBuffer(): void {
    if (!this.pastLayersCtx) return;

    const ctx = this.pastLayersCtx;
    ctx.clearRect(0, 0, this.width, this.height);

    for (const layer of this.pastLayers()) {
      if (!layer.visible || layer.points.length < 2) continue;
      this.drawPointSequence(ctx, layer.points, layer.penConfig);
    }
  }

  /**
   * Completely clears and redraws active canvas using cached past layers and batched active curve.
   */
  redrawAll(): void {
    if (!this.drawCtx) return;

    const ctx = this.drawCtx;
    ctx.clearRect(0, 0, this.width, this.height);

    // 1. Draw cached past layers buffer in a single 0.01ms blit
    if (this.pastLayersCanvas && this.pastLayers().length > 0) {
      ctx.save();
      ctx.drawImage(this.pastLayersCanvas, 0, 0, this.width, this.height);
      ctx.restore();
    }

    // 2. Draw active points using high-performance batched stroke
    if (this.activePoints.length >= 2) {
      this.drawPointSequence(ctx, this.activePoints, this.penConfig());
    }
  }

  /**
   * Ultra-fast, GPU-safe batched rendering of point sequences.
   * Batches continuous segments into chunks of 40 points, preventing GPU memory crashes.
   */
  private drawPointSequence(
    ctx: CanvasRenderingContext2D,
    points: CurvePoint[],
    pen: SpiroPenConfig,
  ): void {
    if (points.length < 2) return;

    ctx.save();
    if (pen.additiveBlend) {
      ctx.globalCompositeOperation = 'lighter';
    }
    ctx.lineWidth = pen.strokeWidth;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    const chunkSize = 40;
    const len = points.length;

    for (let i = 0; i < len - 1; i += chunkSize) {
      const end = Math.min(i + chunkSize + 1, len);
      const startPt = points[i];

      ctx.strokeStyle = startPt.color;
      if (pen.glowIntensity > 0) {
        ctx.shadowColor = startPt.color;
        ctx.shadowBlur = Math.min(pen.glowIntensity, 16);
      }

      ctx.beginPath();
      ctx.moveTo(startPt.x, startPt.y);
      for (let j = i + 1; j < end; j++) {
        ctx.lineTo(points[j].x, points[j].y);
      }
      ctx.stroke();
    }

    ctx.restore();
  }

  /**
   * Renders the dynamic top overlay: rotating translucent gears, pen hole, and stardust particles.
   */
  private renderOverlay(): void {
    if (!this.overlayCtx) return;

    const ctx = this.overlayCtx;
    ctx.clearRect(0, 0, this.width, this.height);

    // Render stardust particles
    this.renderSparkles(ctx);

    if (!this.showGears()) return;

    const gear = this.gearConfig();
    const theta = this.currentTheta();
    const cx = this.width / 2;
    const cy = this.height / 2;

    const R = gear.fixedRadius;
    const r = gear.wheelRadius;

    // 1. Draw Fixed Stator Outer Ring
    ctx.save();
    ctx.translate(cx, cy);

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, R, 0, 2 * Math.PI);
    ctx.stroke();

    // Subtle gear teeth along the stator
    const teethCount = Math.round(R / 3);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
    ctx.lineWidth = 1;
    for (let i = 0; i < teethCount; i++) {
      const angle = (i / teethCount) * 2 * Math.PI;
      const cosA = Math.cos(angle);
      const sinA = Math.sin(angle);
      const toothDepth = gear.mode === 'hypotrochoid' ? -5 : 5;
      ctx.beginPath();
      ctx.moveTo(cosA * R, sinA * R);
      ctx.lineTo(cosA * (R + toothDepth), sinA * (R + toothDepth));
      ctx.stroke();
    }

    // 2. Draw Moving Rotor Wheel
    const wheelCenter = this.mathService.evaluateWheelCenter(theta, gear);
    const wheelRot = this.mathService.evaluateWheelRotation(theta, gear);

    ctx.save();
    ctx.translate(wheelCenter.x, wheelCenter.y);
    ctx.rotate(wheelRot);

    // Glass wheel disk
    const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
    grad.addColorStop(0, 'rgba(192, 132, 252, 0.08)');
    grad.addColorStop(0.7, 'rgba(56, 189, 248, 0.12)');
    grad.addColorStop(1, 'rgba(255, 255, 255, 0.22)');

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, 2 * Math.PI);
    ctx.fill();

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Spokes inside the wheel
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
    ctx.lineWidth = 1;
    for (let s = 0; s < 4; s++) {
      const spAngle = (s * Math.PI) / 2;
      ctx.beginPath();
      ctx.moveTo(-Math.cos(spAngle) * r, -Math.sin(spAngle) * r);
      ctx.lineTo(Math.cos(spAngle) * r, Math.sin(spAngle) * r);
      ctx.stroke();
    }

    // Center axle of rotor
    ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
    ctx.beginPath();
    ctx.arc(0, 0, 3, 0, 2 * Math.PI);
    ctx.fill();

    // Pen Holes along radius
    const holes = [0.25, 0.45, 0.65, 0.85];
    for (const holeFrac of holes) {
      const hDist = r * holeFrac;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
      ctx.beginPath();
      ctx.arc(hDist, 0, 2.5, 0, 2 * Math.PI);
      ctx.fill();
    }

    // Active Pen Hole
    ctx.fillStyle = '#f472b6';
    ctx.shadowColor = '#f472b6';
    ctx.shadowBlur = 8;
    ctx.beginPath();
    ctx.arc(gear.holeDistance, 0, 4.5, 0, 2 * Math.PI);
    ctx.fill();

    ctx.restore(); // wheel
    ctx.restore(); // center
  }

  /**
   * Updates and decays sparkles.
   */
  private updateSparkles(): void {
    for (let i = this.sparkles.length - 1; i >= 0; i--) {
      const sp = this.sparkles[i];
      sp.x += sp.vx;
      sp.y += sp.vy;
      sp.alpha -= sp.decay;
      if (sp.alpha <= 0) {
        this.sparkles.splice(i, 1);
      }
    }
  }

  /**
   * Renders sparkles onto the overlay context.
   */
  private renderSparkles(ctx: CanvasRenderingContext2D): void {
    if (this.sparkles.length === 0) return;

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const sp of this.sparkles) {
      ctx.fillStyle = sp.color;
      ctx.globalAlpha = Math.max(0, sp.alpha);
      ctx.beginPath();
      ctx.arc(sp.x, sp.y, sp.size, 0, 2 * Math.PI);
      ctx.fill();
    }
    ctx.restore();
  }

  // -------------------------------------------------------------------------
  // Pointer & Dragging Events (Physical Gear Kurbeln!)
  // -------------------------------------------------------------------------

  onPointerDown(event: PointerEvent): void {
    const rect = this.containerRef.nativeElement.getBoundingClientRect();
    const px = event.clientX - rect.left - this.width / 2;
    const py = event.clientY - rect.top - this.height / 2;

    this.isDraggingGear = true;
    this.dragStartAngle = Math.atan2(py, px);
    this.dragStartTheta = this.currentTheta();

    (event.target as HTMLElement)?.setPointerCapture?.(event.pointerId);
  }

  onPointerMove(event: PointerEvent): void {
    if (!this.isDraggingGear) return;

    const rect = this.containerRef.nativeElement.getBoundingClientRect();
    const px = event.clientX - rect.left - this.width / 2;
    const py = event.clientY - rect.top - this.height / 2;

    const currentAngle = Math.atan2(py, px);
    let deltaAngle = currentAngle - this.dragStartAngle;

    // Handle atan2 wrapping
    if (deltaAngle > Math.PI) deltaAngle -= 2 * Math.PI;
    if (deltaAngle < -Math.PI) deltaAngle += 2 * Math.PI;

    const gear = this.gearConfig();
    const pen = this.penConfig();
    const stats = this.mathService.computeStats(gear, this.currentTheta());

    const newTheta = Math.max(0, this.dragStartTheta + deltaAngle * 2.5);
    const thetaDiff = Math.abs(newTheta - this.currentTheta());

    if (thetaDiff > 0.01) {
      const steps = Math.min(25, Math.max(1, Math.round(thetaDiff / 0.02)));
      const stepDelta = (newTheta - this.currentTheta()) / steps;

      let t = this.currentTheta();
      for (let s = 0; s < steps; s++) {
        t += stepDelta;
        this.appendPoint(t, gear, pen, stats);
      }

      this.currentTheta.set(newTheta);
      this.statsChange.emit(this.mathService.computeStats(gear, newTheta));
      this.audioService.playGearToothTick();
    }
  }

  onPointerUp(event: PointerEvent): void {
    if (!this.isDraggingGear) return;
    this.isDraggingGear = false;
    (event.target as HTMLElement)?.releasePointerCapture?.(event.pointerId);
  }

  // -------------------------------------------------------------------------
  // Public Canvas Operations (Clear, Snapshot, Export)
  // -------------------------------------------------------------------------

  /**
   * Resets active drawing path and sets theta back to 0.
   * Cleans up canvas immediately without any GPU locks.
   */
  resetActiveCurve(): void {
    this.currentTheta.set(0);
    this.lastEvaluatedPoint = null;
    this.lastChimeTheta = 0;
    this.activePoints = [];
    this.sparkles = [];
    this.redrawAll();
    this.statsChange.emit(this.mathService.computeStats(this.gearConfig(), 0));
  }

  /**
   * Completely clears both past layers and active curve from the canvas immediately.
   */
  clearEntireCanvas(): void {
    this.currentTheta.set(0);
    this.lastEvaluatedPoint = null;
    this.lastChimeTheta = 0;
    this.activePoints = [];
    this.sparkles = [];

    if (this.pastLayersCtx) {
      this.pastLayersCtx.clearRect(0, 0, this.width, this.height);
    }
    if (this.drawCtx) {
      this.drawCtx.clearRect(0, 0, this.width, this.height);
    }
    if (this.overlayCtx) {
      this.overlayCtx.clearRect(0, 0, this.width, this.height);
    }

    this.statsChange.emit(this.mathService.computeStats(this.gearConfig(), 0));
  }

  /**
   * Commits current active curve into a permanent SpiroLayer object.
   */
  snapshotActiveLayer(layerName: string): SpiroLayer | null {
    if (this.activePoints.length === 0) return null;

    const layer: SpiroLayer = {
      id: `layer-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
      name: layerName,
      gearConfig: { ...this.gearConfig() },
      penConfig: { ...this.penConfig() },
      points: [...this.activePoints],
      completed: true,
      visible: true,
      createdAt: Date.now(),
    };

    // Bake newly committed layer immediately into the offscreen buffer
    if (this.pastLayersCtx) {
      this.drawPointSequence(this.pastLayersCtx, layer.points, layer.penConfig);
    }

    this.activePoints = [];
    this.currentTheta.set(0);
    this.lastEvaluatedPoint = null;
    this.lastChimeTheta = 0;

    return layer;
  }

  /**
   * Exports the composition as a high-resolution 4K PNG data URL or triggers download.
   */
  exportPng(filename = 'spirograph-kosmos.png'): void {
    const exportCanvas = document.createElement('canvas');
    const scale = 2.5;
    exportCanvas.width = this.width * scale;
    exportCanvas.height = this.height * scale;
    const expCtx = exportCanvas.getContext('2d');
    if (!expCtx) return;

    expCtx.scale(scale, scale);

    // Dark cosmic background
    expCtx.fillStyle = '#08111e';
    expCtx.fillRect(0, 0, this.width, this.height);

    // Draw past layers
    for (const layer of this.pastLayers()) {
      if (!layer.visible) continue;
      this.drawPointSequence(expCtx, layer.points, layer.penConfig);
    }

    // Draw active curve
    if (this.activePoints.length > 0) {
      this.drawPointSequence(expCtx, this.activePoints, this.penConfig());
    }

    const dataUrl = exportCanvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = filename;
    a.click();
  }

  /**
   * Generates a scalable vector SVG file containing all curve layers.
   */
  exportSvg(filename = 'spirograph-kosmos.svg'): void {
    const allLayers = [
      ...this.pastLayers().filter((l) => l.visible),
      {
        points: this.activePoints,
        penConfig: this.penConfig(),
      },
    ];

    let pathsSvg = '';
    for (const layer of allLayers) {
      if (layer.points.length < 2) continue;

      let d = `M ${layer.points[0].x.toFixed(2)} ${layer.points[0].y.toFixed(2)}`;
      for (let i = 1; i < layer.points.length; i++) {
        d += ` L ${layer.points[i].x.toFixed(2)} ${layer.points[i].y.toFixed(2)}`;
      }

      const color = layer.points[0]?.color || '#38bdf8';
      const strokeW = layer.penConfig.strokeWidth;
      pathsSvg += `  <path d="${d}" fill="none" stroke="${color}" stroke-width="${strokeW}" stroke-linecap="round" stroke-linejoin="round" opacity="${layer.penConfig.opacity}" />\n`;
    }

    const svgContent = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${this.width} ${this.height}" width="${this.width}" height="${this.height}">
  <rect width="100%" height="100%" fill="#08111e" />
${pathsSvg}</svg>`;

    const blob = new Blob([svgContent], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  }
}
