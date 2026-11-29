import { Component, ElementRef, HostListener, inject, input, output, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  SpiroGearConfig,
  SpiroPenConfig,
  SpiroLayer,
  ColorPalette,
  SpiroPreset,
} from '../../models/spirograph.types';
import { SPIRO_PALETTES, SPIRO_PRESETS } from '../../data/spiro-presets.data';

/**
 * Modern glassmorphic floating control dock for Spirograph-Kosmos.
 * Allows adjusting gears, pen aesthetics, playback speed, layering, and preset selection.
 */
@Component({
  selector: 'app-spiro-controls',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './spiro-controls.component.html',
  styleUrl: './spiro-controls.component.scss',
})
export class SpiroControlsComponent {
  // Inputs
  readonly gearConfig = input.required<SpiroGearConfig>();
  readonly penConfig = input.required<SpiroPenConfig>();
  readonly isPlaying = input<boolean>(true);
  readonly speedMultiplier = input<number>(2);
  readonly layers = input<SpiroLayer[]>([]);

  // Outputs
  readonly gearConfigChange = output<SpiroGearConfig>();
  readonly penConfigChange = output<SpiroPenConfig>();
  readonly togglePlay = output<void>();
  readonly speedChange = output<number>();
  readonly resetCurrent = output<void>();
  readonly clearAllLayers = output<void>();
  readonly commitLayer = output<void>();
  readonly selectPreset = output<SpiroPreset>();

  // Available Data
  readonly palettes: ColorPalette[] = SPIRO_PALETTES;
  readonly presets: SpiroPreset[] = SPIRO_PRESETS;

  // Discrete gear size choices for delightful harmonic ratios
  readonly ringSizes = [120, 144, 180, 200, 210, 240];
  readonly wheelSizes = [36, 42, 60, 64, 70, 80, 90, 105];
  readonly holeOptions = [
    { label: 'Loch 1 (Kern)', factor: 0.3 },
    { label: 'Loch 2 (Mitte)', factor: 0.55 },
    { label: 'Loch 3 (Weit)', factor: 0.78 },
    { label: 'Loch 4 (Rand)', factor: 0.92 },
  ];

  private readonly el = inject(ElementRef);

  // Active control panel tab
  readonly activeTab = signal<'gears' | 'colors' | 'presets'>('gears');
  readonly isCollapsed = signal<boolean>(true);

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    if (this.isCollapsed()) return;
    const target = event.target as Node | null;
    if (target && target.isConnected && !this.el.nativeElement.contains(target)) {
      this.isCollapsed.set(true);
    }
  }

  setTab(tab: 'gears' | 'colors' | 'presets'): void {
    this.activeTab.set(tab);
    this.isCollapsed.set(false);
  }

  toggleCollapse(): void {
    this.isCollapsed.update((v) => !v);
  }

  // Gear updates
  onFixedRadiusChange(radius: number): void {
    const current = this.gearConfig();
    this.gearConfigChange.emit({
      ...current,
      fixedRadius: radius,
    });
  }

  onWheelRadiusChange(radius: number): void {
    const current = this.gearConfig();
    this.gearConfigChange.emit({
      ...current,
      wheelRadius: radius,
      holeDistance: radius * current.holeFactor,
    });
  }

  onHoleChange(factor: number): void {
    const current = this.gearConfig();
    this.gearConfigChange.emit({
      ...current,
      holeFactor: factor,
      holeDistance: current.wheelRadius * factor,
    });
  }

  onModeToggle(mode: 'hypotrochoid' | 'epitrochoid'): void {
    const current = this.gearConfig();
    this.gearConfigChange.emit({
      ...current,
      mode,
    });
  }

  // Pen updates
  setColorMode(mode: 'rainbow-flow' | 'palette' | 'single'): void {
    this.penConfigChange.emit({
      ...this.penConfig(),
      colorMode: mode,
    });
  }

  setPalette(paletteId: string): void {
    this.penConfigChange.emit({
      ...this.penConfig(),
      paletteId,
      colorMode: 'palette',
    });
  }

  setSingleColor(color: string): void {
    this.penConfigChange.emit({
      ...this.penConfig(),
      singleColor: color,
      colorMode: 'single',
    });
  }

  setStrokeWidth(width: number): void {
    this.penConfigChange.emit({
      ...this.penConfig(),
      strokeWidth: width,
    });
  }

  setGlowIntensity(glow: number): void {
    this.penConfigChange.emit({
      ...this.penConfig(),
      glowIntensity: glow,
    });
  }

  toggleSparkles(): void {
    this.penConfigChange.emit({
      ...this.penConfig(),
      sparkles: !this.penConfig().sparkles,
    });
  }

  toggleAdditiveBlend(): void {
    this.penConfigChange.emit({
      ...this.penConfig(),
      additiveBlend: !this.penConfig().additiveBlend,
    });
  }
}

