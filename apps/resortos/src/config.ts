import { ApplicationConfig, CSP_NONCE, provideZoneChangeDetection } from '@angular/core';
import { provideRouter, withInMemoryScrolling, withViewTransitions } from '@angular/router';
import {
  provideClientHydration,
  withEventReplay,
  withHttpTransferCacheOptions,
} from '@angular/platform-browser';
import { provideHttpClient, withFetch } from '@angular/common/http';
import { applicationCspNonce } from './content-security-policy';
export const config: ApplicationConfig = {
  providers: [
    { provide: CSP_NONCE, useFactory: applicationCspNonce },
    provideZoneChangeDetection({ eventCoalescing: true }),
    provideHttpClient(withFetch()),
    provideClientHydration(
      withEventReplay(),
      withHttpTransferCacheOptions({ filter: (req) => !req.url.includes('/api/private') }),
    ),
    provideRouter(
      [
        {
          path: '',
          loadComponent: () =>
            import('@resortos/guest/discover').then((m) => m.DiscoveryPageComponent),
        },
        {
          path: 'collections',
          loadComponent: () =>
            import('@resortos/guest/discover').then((m) => m.DiscoveryPageComponent),
        },
        {
          path: 'favorites',
          loadComponent: () =>
            import('@resortos/guest/discover').then((m) => m.DiscoveryPageComponent),
        },
        {
          path: 'property/:id',
          loadComponent: () =>
            import('@resortos/guest/detail').then((m) => m.PropertyPageComponent),
        },
        {
          path: 'owner',
          loadComponent: () => import('@resortos/owner').then((m) => m.OwnerDashboardComponent),
        },
        {
          path: 'admin',
          loadComponent: () => import('@resortos/admin').then((m) => m.AdminConsoleComponent),
        },
        {
          path: 'lab',
          loadComponent: () => import('@resortos/lab').then((m) => m.EngineeringLabComponent),
        },
        { path: '**', redirectTo: '' },
      ],
      withInMemoryScrolling({ scrollPositionRestoration: 'enabled' }),
      withViewTransitions({ skipInitialTransition: true }),
    ),
  ],
};
