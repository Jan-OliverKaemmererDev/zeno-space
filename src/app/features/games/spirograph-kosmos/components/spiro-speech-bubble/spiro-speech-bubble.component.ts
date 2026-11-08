import { Component, input, output } from '@angular/core';
import { SpiroStats, SpiroGearConfig } from '../../models/spirograph.types';

/**
 * Educational & meditative speech bubble explaining the mathematics,
 * geometry, and artistic harmony of spirographs.
 */
@Component({
  selector: 'app-spiro-speech-bubble',
  standalone: true,
  templateUrl: './spiro-speech-bubble.component.html',
  styleUrl: './spiro-speech-bubble.component.scss',
})
export class SpiroSpeechBubbleComponent {
  readonly stats = input.required<SpiroStats>();
  readonly gearConfig = input.required<SpiroGearConfig>();
  readonly isClosing = input<boolean>(false);

  readonly close = output<void>();

  onCloseClick(event: MouseEvent): void {
    event.stopPropagation();
    this.close.emit();
  }
}

