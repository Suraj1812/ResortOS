import { inject, Injectable } from '@angular/core';
import { DOCUMENT } from '@angular/common';
import { SocialMetaService } from './social-meta.service';

const PAGES: Record<string, { title: string; description: string; noindex?: boolean }> = {
  '/': {
    title: 'ResortOS — Somewhere extraordinary.',
    description:
      'Find your kind of escape in Hawaiʻi. Explore a hand-picked collection of oceanfront villas, private pools and thoughtfully selected island homes.',
  },
  '/collections': {
    title: 'Hawaiʻi Vacation Home Collections | ResortOS',
    description:
      'Oceanfront escapes, private pools and room for everyone. Browse the ResortOS collection and find a Hawaiian home for your kind of getaway.',
  },
  '/favorites': {
    title: 'Your Saved Stays | ResortOS',
    description:
      'Keep your favorite Hawaiian homes together. Revisit your saved stays, compare the details and plan your next island escape with ResortOS.',
    noindex: true,
  },
  '/owner': {
    title: 'Owner Portal | ResortOS',
    description:
      'A clearer view of your vacation rental portfolio. See property performance, reservations and hospitality insights.',
    noindex: true,
  },
  '/admin': {
    title: 'Operations Console | ResortOS',
    description:
      'Bring hospitality operations into one place. Manage reservations, property oversight and team workflows.',
    noindex: true,
  },
  '/lab': {
    title: 'Engineering Lab | ResortOS',
    description:
      'Explore the technology behind ResortOS, including rendering diagnostics, accessibility, structured data and measured browser performance.',
    noindex: true,
  },
};

@Injectable({ providedIn: 'root' })
export class PageSeoService {
  private readonly document = inject(DOCUMENT);
  private readonly social = inject(SocialMetaService);

  update(path: string): void {
    const pathname = new URL(path, this.social.origin).pathname;
    if (pathname.startsWith('/property/')) return;
    const page = PAGES[pathname] || PAGES['/'];
    this.social.update({ ...page, path: pathname });
    this.document.head.querySelector('script[type="application/ld+json"]')?.remove();
    if (page.noindex) return;
    const script = this.document.createElement('script');
    script.type = 'application/ld+json';
    script.textContent = JSON.stringify({
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'Organization',
          '@id': this.social.origin + '/#organization',
          name: 'ResortOS',
          url: this.social.origin + '/',
          logo: this.social.origin + '/icon-512.png',
        },
        {
          '@type': 'WebSite',
          '@id': this.social.origin + '/#website',
          name: 'ResortOS',
          url: this.social.origin + '/',
          description: PAGES['/'].description,
          publisher: { '@id': this.social.origin + '/#organization' },
          inLanguage: 'en-US',
        },
      ],
    });
    this.document.head.appendChild(script);
  }
}
