import {
  Component,
  ViewChild,
  signal,
  inject,
  HostListener,
} from '@angular/core';
import { Router } from '@angular/router';
import { AudioService } from '../../../core/services/audio.service';
import {
  SpiroGearConfig,
  SpiroPenConfig,
  SpiroLayer,
  SpiroStats,
  SpiroPreset,
} from './models/spirograph.types';
import { SpiroCanvasComponent } from './components/spiro-canvas/spiro-canvas.component';
import { SpiroHeaderComponent } from './components/spiro-header/spiro-header.component';
import { SpiroControlsComponent } from './components/spiro-controls/spiro-controls.component';
import { SpiroMathService } from './services/spiro-math.service';
import { SPIRO_PRESETS } from './data/spiro-presets.data';

/**
 * Root game component for "Spirograph-Kosmos: Geometrie des Lichts".
 * Manages game state, active layers, playback controls, keyboard shortcuts, and sound.
 */
@Component({
  selector: 'app-spirograph-kosmos',
  standalone: true,
  imports: [SpiroCanvasComponent, SpiroHeaderComponent, SpiroControlsComponent],
  templateUrl: './spirograph-kosmos.component.html',
  styleUrl: './spirograph-kosmos.component.scss',
})
export class SpirographKosmosComponent {
  @ViewChild('spiroCanvas')
  spiroCanvas?: SpiroCanvasComponent;

  readonly audioService = inject(AudioService);
  private readonly mathService = inject(SpiroMathService);
  private readonly router = inject(Router);

  // Active Gear Configuration (Default: 12-petaled Kosmischer Lotus)
  readonly gearConfig = signal<SpiroGearConfig>({
    fixedRadius: 180,
    wheelRadius: 105,
    holeFactor: 0.8,
    holeDistance: 84,
    mode: 'hypotrochoid',
  });

  // Active Pen Configuration
  readonly penConfig = signal<SpiroPenConfig>({
    colorMode: 'rainbow-flow',
    paletteId: 'aurora',
    singleColor: '#38bdf8',
    strokeWidth: 2.2,
    glowIntensity: 18,
    opacity: 0.95,
    sparkles: true,
    additiveBlend: true,
  });

  // State Signals
  readonly isPlaying = signal<boolean>(true);
  readonly speedMultiplier = signal<number>(2);
  readonly showGears = signal<boolean>(true);
  readonly pastLayers = signal<SpiroLayer[]>([]);

  readonly stats = signal<SpiroStats>(
    this.mathService.computeStats(this.gearConfig(), 0),
  );

  // -------------------------------------------------------------------------
  // Keyboard Shortcuts
  // -------------------------------------------------------------------------
  @HostListener('window:keydown', ['$event'])
  handleKeyDown(event: KeyboardEvent): void {
    if (['input', 'textarea'].includes((event.target as HTMLElement)?.tagName?.toLowerCase())) {
      return;
    }

    switch (event.code) {
      case 'Space':
        event.preventDefault();
        this.togglePlay();
        break;
      case 'KeyG':
        this.toggleGears();
        break;
      case 'KeyL':
        this.commitActiveLayer();
        break;
      case 'KeyC':
        event.preventDefault();
        this.resetCurrentCurve();
        break;
      case 'Escape':
        this.router.navigate(['/'], { fragment: 'bubble-hub' });
        break;
    }
  }

  // -------------------------------------------------------------------------
  // Playback & Controls
  // -------------------------------------------------------------------------

  togglePlay(): void {
    this.isPlaying.update((v) => !v);
  }

  setSpeed(speed: number): void {
    this.speedMultiplier.set(speed);
  }

  toggleGears(): void {
    this.showGears.update((v) => !v);
  }

  toggleMute(): void {
    this.audioService.isMuted.update((v) => !v);
  }

  onStatsChange(newStats: SpiroStats): void {
    this.stats.set(newStats);
  }

  onLoopCompleted(): void {
    // Keep playing or let it gracefully cycle
  }

  // -------------------------------------------------------------------------
  // Layer Management
  // -------------------------------------------------------------------------

  commitActiveLayer(): void {
    if (!this.spiroCanvas) return;

    const layerName = `Schicht ${this.pastLayers().length + 1} (${this.gearConfig().fixedRadius}/${this.gearConfig().wheelRadius})`;
    const committed = this.spiroCanvas.snapshotActiveLayer(layerName);

    if (committed) {
      this.pastLayers.update((layers) => [...layers, committed]);
      // Slightly alter hole distance or palette for instant artistic synergy
      const current = this.gearConfig();
      const newFactor = current.holeFactor === 0.8 ? 0.5 : 0.8;
      this.gearConfig.set({
        ...current,
        holeFactor: newFactor,
        holeDistance: current.wheelRadius * newFactor,
      });
    }
  }

  resetCurrentCurve(): void {
    this.spiroCanvas?.resetActiveCurve();
  }

  clearAllLayers(): void {
    this.pastLayers.set([]);
    this.spiroCanvas?.clearEntireCanvas();
  }

  // -------------------------------------------------------------------------
  // Preset Selection
  // -------------------------------------------------------------------------

  applyPreset(preset: SpiroPreset): void {
    this.clearAllLayers();

    if (preset.layers.length > 0) {
      const first = preset.layers[0];
      this.gearConfig.set({ ...first.gearConfig });
      this.penConfig.set({ ...first.penConfig });
      this.stats.set(this.mathService.computeStats(first.gearConfig, 0));
    }

    this.isPlaying.set(true);
  }

  openPresetsModal(): void {
    // Pick next inspiring preset or apply a random one
    const randomPreset = SPIRO_PRESETS[Math.floor(Math.random() * SPIRO_PRESETS.length)];
    this.applyPreset(randomPreset);
  }

  // -------------------------------------------------------------------------
  // Export Handlers
  // -------------------------------------------------------------------------

  exportPng(): void {
    this.spiroCanvas?.exportPng(`spirograph-kosmos-${Date.now()}.png`);
  }

  exportSvg(): void {
    this.spiroCanvas?.exportSvg(`spirograph-kosmos-${Date.now()}.svg`);
  }
}

