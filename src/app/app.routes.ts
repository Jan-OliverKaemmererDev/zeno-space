import { Routes } from '@angular/router';

/**
 * Defines the application routing configuration.
 * Routes map URL paths to their respective lazily-loaded standalone components.
 */
export const routes: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./features/landing/landing.component').then((m) => m.LandingComponent),
  },
  {
    path: 'game/cosmic-sculptor',
    loadComponent: () =>
      import('./features/games/cosmic-sculptor/cosmic-sculptor.component').then(
        (m) => m.CosmicSculptorComponent,
      ),
  },
  {
    path: 'game/bubble-harmony',
    loadComponent: () =>
      import('./features/games/bubble-harmony/bubble-harmony.component').then(
        (m) => m.BubbleHarmonyComponent,
      ),
  },
  {
    path: 'game/pi-spiral',
    loadComponent: () =>
      import('./features/games/pi-spiral/pi-spiral.component').then((m) => m.PiSpiralComponent),
  },
  {
    path: 'game/goldener-schnitt',
    loadComponent: () =>
      import('./features/games/goldener-schnitt/goldener-schnitt.component').then(
        (m) => m.GoldenerSchnittComponent,
      ),
  },
  {
    path: 'game/soundscape-mixer',
    loadComponent: () =>
      import('./features/games/soundscape-mixer/soundscape-mixer.component').then(
        (m) => m.SoundscapeMixerComponent,
      ),
  },
  {
    path: 'game/mandelbrot-fraktal',
    loadComponent: () =>
      import('./features/games/mandelbrot-fraktal/mandelbrot-fraktal.component').then(
        (m) => m.MandelbrotFraktalComponent,
      ),
  },
  {
    path: 'game/glueckskarte',
    loadComponent: () =>
      import('./features/games/glueckskarte/glueckskarte.component').then(
        (m) => m.GlueckskarteComponent,
      ),
  },
  {
    path: 'game/gras-harmonie',
    loadComponent: () =>
      import('./features/games/gras-harmonie/gras-harmonie.component').then(
        (m) => m.GrasHarmonieComponent,
      ),
  },
  {
    path: 'game/origami',
    loadComponent: () =>
      import('./features/games/origami/origami.component').then((m) => m.OrigamiComponent),
  },
  {
    path: 'game/kosmos-der-elemente',
    loadComponent: () =>
      import('./features/games/kosmos-der-elemente/kosmos-der-elemente.component').then(
        (m) => m.KosmosDerElementeComponent,
      ),
  },
  {
    path: 'game/spirograph-kosmos',
    loadComponent: () =>
      import('./features/games/spirograph-kosmos/spirograph-kosmos.component').then(
        (m) => m.SpirographKosmosComponent,
      ),
  },
  {
    path: '**',
    redirectTo: '',
  },
];
