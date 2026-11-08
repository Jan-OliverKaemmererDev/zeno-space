import { Component, input, output, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { SpiroStats, SpiroGearConfig } from '../../models/spirograph.types';
import { SpiroSpeechBubbleComponent } from '../spiro-speech-bubble/spiro-speech-bubble.component';

/**
 * Top Glass HUD Header for Spirograph-Kosmos with live harmonic stats,
 * speech bubble toggle, gear visibility toggle, snapshot action, and export triggers.
 */
@Component({
  selector: 'app-spiro-header',
  standalone: true,
  imports: [RouterLink, SpiroSpeechBubbleComponent],
  templateUrl: './spiro-header.component.html',
  styleUrl: './spiro-header.component.scss',
})
export class SpiroHeaderComponent {
  readonly stats = input.required<SpiroStats>();
  readonly gearConfig = input.required<SpiroGearConfig>();
  readonly showGears = input<boolean>(true);
  readonly isMuted = input<boolean>(false);
  readonly layerCount = input<number>(0);

  readonly toggleGears = output<void>();
  readonly toggleMute = output<void>();
  readonly exportPng = output<void>();
  readonly exportSvg = output<void>();
  readonly newLayer = output<void>();
  readonly clearAll = output<void>();
  readonly openPresets = output<void>();

  readonly showBubble = signal<boolean>(false);
  readonly isClosingBubble = signal<boolean>(false);

  toggleSpeechBubble(event: MouseEvent): void {
    event.stopPropagation();
    if (this.showBubble()) {
      this.closeSpeechBubble();
    } else {
      this.showBubble.set(true);
    }
  }

  closeSpeechBubble(): void {
    this.isClosingBubble.set(true);
    setTimeout(() => {
      this.showBubble.set(false);
      this.isClosingBubble.set(false);
    }, 200);
  }
}

