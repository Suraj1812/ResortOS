import { DOCUMENT } from '@angular/common';
import { inject, REQUEST_CONTEXT } from '@angular/core';

interface RenderContext {
  cspNonce?: string;
}

export function applicationCspNonce(): string | null {
  const document = inject(DOCUMENT);
  const context = inject(REQUEST_CONTEXT, { optional: true }) as RenderContext | null;
  const root = document.querySelector('ro-root');
  const nonce = context?.cspNonce ?? root?.getAttribute('ngCspNonce') ?? null;
  if (nonce) {
    root?.setAttribute('ngCspNonce', nonce);
    document.getElementById('ng-event-dispatch-contract')?.setAttribute('nonce', nonce);
  }
  return nonce;
}

export function contentSecurityPolicy(nonce: string): string {
  if (!/^[A-Za-z0-9+/]{24}$/.test(nonce)) throw new Error('Invalid CSP nonce');
  return (
    `default-src 'self'; script-src 'self' 'nonce-${nonce}'; ` +
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; " +
    "font-src 'self' https://fonts.gstatic.com; img-src 'self' data: blob: https:; " +
    "connect-src 'self' https://*.basemaps.cartocdn.com https://basemaps.cartocdn.com; " +
    "worker-src 'self' blob:; frame-src 'self'; frame-ancestors 'self'; " +
    "object-src 'none'; base-uri 'self'; form-action 'self'"
  );
}
