import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { signal } from '@angular/core';
import { SpirographKosmosComponent } from './spirograph-kosmos.component';
import { AudioService } from '../../../core/services/audio.service';
import { SpiroMathService } from './services/spiro-math.service';
import { SpiroPreset } from './models/spirograph.types';

describe('SpirographKosmosComponent', () => {
  let component: SpirographKosmosComponent;
  let fixture: ComponentFixture<SpirographKosmosComponent>;

  beforeEach(async () => {
    const mockAudioService = {
      isMuted: signal<boolean>(false),
      playChime: vi.fn(),
    };

    // Mock HTMLCanvasElement context
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
      scale: vi.fn(),
      setTransform: vi.fn(),
      clearRect: vi.fn(),
      drawImage: vi.fn(),
      beginPath: vi.fn(),
      arc: vi.fn(),
      stroke: vi.fn(),
      fill: vi.fn(),
      moveTo: vi.fn(),
      lineTo: vi.fn(),
      save: vi.fn(),
      restore: vi.fn(),
      translate: vi.fn(),
      rotate: vi.fn(),
      createRadialGradient: vi.fn().mockReturnValue({
        addColorStop: vi.fn(),
      }),
    } as any);

    await TestBed.configureTestingModule({
      imports: [SpirographKosmosComponent],
      providers: [
        provideRouter([]),
        SpiroMathService,
        { provide: AudioService, useValue: mockAudioService },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(SpirographKosmosComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('should initialize with default 12-petaled gear configuration', () => {
    expect(component.gearConfig().fixedRadius).toBe(180);
    expect(component.gearConfig().wheelRadius).toBe(105);
    expect(component.gearConfig().mode).toBe('hypotrochoid');
    expect(component.isPlaying()).toBe(true);
  });

  it('should toggle play state', () => {
    expect(component.isPlaying()).toBe(true);
    component.togglePlay();
    expect(component.isPlaying()).toBe(false);
  });

  it('should toggle gear visibility', () => {
    expect(component.showGears()).toBe(true);
    component.toggleGears();
    expect(component.showGears()).toBe(false);
  });

  it('should update speed multiplier', () => {
    component.setSpeed(5);
    expect(component.speedMultiplier()).toBe(5);
  });

  it('should apply a preset and update gear configuration', () => {
    const testPreset: SpiroPreset = {
      id: 'test-preset',
      title: 'Test Stern',
      subtitle: 'Test',
      description: 'Test Preset',
      category: 'sterne',
      badge: 'Test',
      previewGradient: 'none',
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
            colorMode: 'single',
            paletteId: 'solaris',
            singleColor: '#fff',
            strokeWidth: 2,
            glowIntensity: 10,
            opacity: 1,
            sparkles: false,
            additiveBlend: true,
          },
        },
      ],
    };

    component.applyPreset(testPreset);
    expect(component.gearConfig().fixedRadius).toBe(200);
    expect(component.gearConfig().wheelRadius).toBe(80);
    expect(component.stats().petals).toBe(5);
  });

  it('should handle space key to toggle play', () => {
    const event = new KeyboardEvent('keydown', { code: 'Space' });
    const spy = vi.spyOn(event, 'preventDefault');
    component.handleKeyDown(event);
    expect(spy).toHaveBeenCalled();
    expect(component.isPlaying()).toBe(false);
  });

  it('should reset current curve without throwing', () => {
    expect(() => component.resetCurrentCurve()).not.toThrow();
  });

  it('should clear all layers without throwing', () => {
    expect(() => component.clearAllLayers()).not.toThrow();
    expect(component.pastLayers()).toEqual([]);
  });
});
