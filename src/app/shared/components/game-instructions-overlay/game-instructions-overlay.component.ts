import {
  Component,
  Input,
  output,
  signal,
  inject,
  HostListener,
  ElementRef,
  ViewChild,
  OnInit,
  AfterViewInit,
  OnDestroy,
} from '@angular/core';
import { Minigame } from '../../../core/models/minigame.model';
import { AudioService } from '../../../core/services/audio.service';
import { SmoothScrollService } from '../../../core/services/smooth-scroll.service';

import { GameInstructionsHeaderComponent } from './components/game-instructions-header/game-instructions-header.component';
import { GameInstructionsIntroComponent } from './components/game-instructions-intro/game-instructions-intro.component';
import { GameInstructionsKeyboardComponent } from './components/game-instructions-keyboard/game-instructions-keyboard.component';
import { GameInstructionsMouseComponent } from './components/game-instructions-mouse/game-instructions-mouse.component';
import { GameInstructionsFooterComponent } from './components/game-instructions-footer/game-instructions-footer.component';

/**
 * Modal overlay presenting minigame controls (animated keyboard keys & mouse inputs),
 * concise overview, and the "Spiel starten" launch trigger.
 * Rendered in root viewport layer with full background scroll lock and custom orb cursor support.
 */
@Component({
  selector: 'app-game-instructions-overlay',
  standalone: true,
  imports: [
    GameInstructionsHeaderComponent,
    GameInstructionsIntroComponent,
    GameInstructionsKeyboardComponent,
    GameInstructionsMouseComponent,
    GameInstructionsFooterComponent,
  ],
  templateUrl: './game-instructions-overlay.component.html',
  styleUrl: './game-instructions-overlay.component.scss',
})
export class GameInstructionsOverlayComponent implements OnInit, AfterViewInit, OnDestroy {
  /** The minigame whose instructions and launch controls are shown. */
  @Input({ required: true }) game!: Minigame;

  /** Emitted when the user dismisses the overlay without starting. */
  readonly close = output<void>();

  /** Emitted when the user confirms and clicks "Spiel starten". */
  readonly startGame = output<Minigame>();

  readonly audioService = inject(AudioService);
  private readonly smoothScroll = inject(SmoothScrollService, { optional: true });
  private readonly el = inject(ElementRef);

  @ViewChild('cardRef') cardRef?: ElementRef<HTMLElement>;
  @ViewChild('scrollViewportRef') scrollViewportRef?: ElementRef<HTMLElement>;

  /** Whether the modal is currently executing its exit animation. */
  readonly isClosing = signal<boolean>(false);

  /** Floating custom scrollbar state. */
  readonly hasOverflow = signal<boolean>(false);
  readonly scrollbarReady = signal<boolean>(false);
  readonly isScrolling = signal<boolean>(false);
  readonly isDraggingThumb = signal<boolean>(false);
  readonly thumbHeightPercent = signal<number>(35);
  readonly thumbTopPercent = signal<number>(0);

  private resizeObserver?: ResizeObserver;
  private readyTimer?: ReturnType<typeof setTimeout>;
  private scrollFadeTimer?: ReturnType<typeof setTimeout>;
  private dragStartY = 0;
  private dragStartScrollTop = 0;

  private isScrollLocked = false;
  private prevBodyOverflow = '';
  private prevHtmlOverflow = '';
  private prevBodyOverscroll = '';
  private prevHtmlOverscroll = '';

  /**
   * Intercepts wheel events on the backdrop to prevent background page scroll bleed.
   * Scrolling within the card is permitted if its content is taller than the viewport.
   */
  private readonly onBackdropWheel = (event: WheelEvent): void => {
    const target = event.target as HTMLElement | null;
    const viewport =
      this.scrollViewportRef?.nativeElement ??
      this.el.nativeElement.querySelector('.card-scroll-viewport');
    if (!viewport || !target || !viewport.contains(target)) {
      if (event.cancelable) {
        event.preventDefault();
      }
      return;
    }

    if (viewport.scrollHeight <= viewport.clientHeight) {
      if (event.cancelable) {
        event.preventDefault();
      }
    }
  };

  /**
   * Intercepts touch gestures on smart devices to prevent background pull and scroll bleed.
   */
  private readonly onBackdropTouchMove = (event: TouchEvent): void => {
    const target = event.target as HTMLElement | null;
    const viewport =
      this.scrollViewportRef?.nativeElement ??
      this.el.nativeElement.querySelector('.card-scroll-viewport');
    if (!viewport || !target || !viewport.contains(target)) {
      if (event.cancelable) {
        event.preventDefault();
      }
      return;
    }

    if (viewport.scrollHeight <= viewport.clientHeight) {
      if (event.cancelable) {
        event.preventDefault();
      }
    }
  };

  ngOnInit(): void {
    this.lockScroll();
  }

  ngAfterViewInit(): void {
    const backdrop = this.el.nativeElement.querySelector('.game-instructions-backdrop') as HTMLElement | null;
    if (backdrop) {
      backdrop.addEventListener('wheel', this.onBackdropWheel, { passive: false });
      backdrop.addEventListener('touchmove', this.onBackdropTouchMove, { passive: false });
    }

    const viewport = this.scrollViewportRef?.nativeElement;
    if (viewport && typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(() => this.updateScrollbar());
      this.resizeObserver.observe(viewport);
    }

    this.updateScrollbar();
    // Fade in the floating scrollbar smoothly after the balloon-inflate animation settles
    this.readyTimer = setTimeout(() => {
      this.updateScrollbar();
      this.scrollbarReady.set(true);
    }, 360);

    // Focus the primary start button for accessibility
    setTimeout(() => {
      const startBtn = this.el.nativeElement.querySelector('.btn-start-game') as HTMLButtonElement | null;
      startBtn?.focus();
    }, 100);
  }

  ngOnDestroy(): void {
    const backdrop = this.el.nativeElement.querySelector('.game-instructions-backdrop') as HTMLElement | null;
    if (backdrop) {
      backdrop.removeEventListener('wheel', this.onBackdropWheel);
      backdrop.removeEventListener('touchmove', this.onBackdropTouchMove);
    }
    this.resizeObserver?.disconnect();
    if (this.readyTimer) clearTimeout(this.readyTimer);
    if (this.scrollFadeTimer) clearTimeout(this.scrollFadeTimer);
    this.stopThumbDrag();
    this.unlockScroll();
  }

  /**
   * Updates the custom floating scrollbar position and thumb size on scroll or resize.
   */
  onViewportScroll(): void {
    this.updateScrollbar();
    this.isScrolling.set(true);
    if (this.scrollFadeTimer) clearTimeout(this.scrollFadeTimer);
    this.scrollFadeTimer = setTimeout(() => {
      this.isScrolling.set(false);
    }, 650);
  }

  /**
   * Jumps scroll position when clicking on the floating scrollbar track.
   */
  onScrollbarTrackClick(event: MouseEvent): void {
    if ((event.target as HTMLElement).classList.contains('card-scrollbar-thumb')) {
      return;
    }
    const viewport = this.scrollViewportRef?.nativeElement;
    const track = event.currentTarget as HTMLElement | null;
    if (!viewport || !track) return;

    const rect = track.getBoundingClientRect();
    const clickRatio = Math.max(0, Math.min(1, (event.clientY - rect.top) / rect.height));
    const maxScroll = viewport.scrollHeight - viewport.clientHeight;
    viewport.scrollTo({ top: clickRatio * maxScroll, behavior: 'smooth' });
  }

  /**
   * Starts dragging the custom scrollbar thumb.
   */
  onThumbMouseDown(event: MouseEvent): void {
    event.preventDefault();
    event.stopPropagation();
    const viewport = this.scrollViewportRef?.nativeElement;
    if (!viewport) return;

    this.isDraggingThumb.set(true);
    this.dragStartY = event.clientY;
    this.dragStartScrollTop = viewport.scrollTop;

    window.addEventListener('mousemove', this.onThumbMouseMove);
    window.addEventListener('mouseup', this.stopThumbDrag);
  }

  private readonly onThumbMouseMove = (event: MouseEvent): void => {
    const viewport = this.scrollViewportRef?.nativeElement;
    const track = this.el.nativeElement.querySelector('.card-custom-scrollbar') as HTMLElement | null;
    if (!viewport || !track) return;

    const maxScroll = viewport.scrollHeight - viewport.clientHeight;
    const trackHeight = track.clientHeight;
    const usableTrack = trackHeight * (1 - this.thumbHeightPercent() / 100);
    if (usableTrack <= 0 || maxScroll <= 0) return;

    const deltaY = event.clientY - this.dragStartY;
    viewport.scrollTop = this.dragStartScrollTop + (deltaY / usableTrack) * maxScroll;
  };

  private readonly stopThumbDrag = (): void => {
    this.isDraggingThumb.set(false);
    if (typeof window !== 'undefined') {
      window.removeEventListener('mousemove', this.onThumbMouseMove);
      window.removeEventListener('mouseup', this.stopThumbDrag);
    }
  };

  private updateScrollbar(): void {
    const viewport = this.scrollViewportRef?.nativeElement;
    if (!viewport) return;

    const overflow = viewport.scrollHeight > viewport.clientHeight + 2;
    this.hasOverflow.set(overflow);
    if (!overflow) return;

    const ratio = viewport.clientHeight / viewport.scrollHeight;
    const thumbHeight = Math.max(22, Math.min(72, ratio * 100));
    const maxScroll = viewport.scrollHeight - viewport.clientHeight;
    const progress = maxScroll > 0 ? Math.max(0, Math.min(1, viewport.scrollTop / maxScroll)) : 0;

    this.thumbHeightPercent.set(thumbHeight);
    this.thumbTopPercent.set(progress * (100 - thumbHeight));
  }

  /**
   * Closes the overlay if Escape key is pressed.
   */
  @HostListener('document:keydown.escape')
  onEscape(): void {
    this.handleClose();
  }

  /**
   * Handles user request to close the overlay.
   */
  handleClose(): void {
    if (this.isClosing()) return;
    this.isClosing.set(true);
    this.audioService.playBubbleHover();

    setTimeout(() => {
      this.unlockScroll();
      this.close.emit();
    }, 220);
  }

  /**
   * Handles backdrop click to close the overlay.
   */
  onBackdropClick(event: MouseEvent): void {
    if ((event.target as HTMLElement).classList.contains('game-instructions-backdrop')) {
      this.handleClose();
    }
  }

  /**
   * Handles launch request when user clicks "Spiel starten".
   */
  handleStartGame(): void {
    if (this.isClosing()) return;
    this.isClosing.set(true);
    this.audioService.playBubblePop(1.1);

    setTimeout(() => {
      this.unlockScroll();
      this.startGame.emit(this.game);
    }, 250);
  }

  /**
   * Locks background page scrolling completely on desktop and touch smart devices.
   */
  private lockScroll(): void {
    if (this.isScrollLocked) return;
    this.isScrollLocked = true;

    this.smoothScroll?.setEnabled(false);

    if (typeof document !== 'undefined') {
      this.prevBodyOverflow = document.body.style.overflow;
      this.prevHtmlOverflow = document.documentElement.style.overflow;
      this.prevBodyOverscroll = document.body.style.overscrollBehavior;
      this.prevHtmlOverscroll = document.documentElement.style.overscrollBehavior;

      document.body.style.overflow = 'hidden';
      document.documentElement.style.overflow = 'hidden';
      document.body.style.overscrollBehavior = 'none';
      document.documentElement.style.overscrollBehavior = 'none';
    }
  }

  /**
   * Restores background scrolling and reconnects the smooth scroll engine.
   */
  private unlockScroll(): void {
    if (!this.isScrollLocked) return;
    this.isScrollLocked = false;

    if (typeof document !== 'undefined') {
      document.body.style.overflow = this.prevBodyOverflow;
      document.documentElement.style.overflow = this.prevHtmlOverflow;
      document.body.style.overscrollBehavior = this.prevBodyOverscroll;
      document.documentElement.style.overscrollBehavior = this.prevHtmlOverscroll;
    }

    this.smoothScroll?.setEnabled(true);
    this.smoothScroll?.syncWithCurrentScroll();
  }
}
