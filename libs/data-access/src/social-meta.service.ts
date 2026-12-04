import { DOCUMENT } from '@angular/common';
import { inject, Injectable, REQUEST } from '@angular/core';
import { Meta, Title } from '@angular/platform-browser';

interface SocialPage {
  title: string;
  description: string;
  path: string;
  image?: string;
  imageAlt?: string;
  noindex?: boolean;
}

@Injectable({ providedIn: 'root' })
export class SocialMetaService {
  private readonly document = inject(DOCUMENT);
  private readonly request = inject(REQUEST, { optional: true });
  private readonly title = inject(Title);
  private readonly meta = inject(Meta);
  readonly origin = new URL(this.request?.url || this.document.baseURI).origin;

  update(page: SocialPage): void {
    const url = this.origin + new URL(page.path, this.origin).pathname;
    const image = new URL(page.image || '/assets/brand/share-resortos-v4.jpg', this.origin).href;
    const imageAlt =
      page.imageAlt ||
      'ResortOS — Great stays. Beautifully simple. Illustrated Hawaiian coastal retreat.';
    this.title.setTitle(page.title);
    for (const [name, content] of Object.entries({
      description: page.description,
      robots: page.noindex ? 'noindex, nofollow' : 'index, follow, max-image-preview:large',
      'twitter:card': 'summary_large_image',
      'twitter:title': page.title,
      'twitter:description': page.description,
      'twitter:image': image,
      'twitter:image:alt': imageAlt,
    })) {
      this.meta.updateTag({ name, content });
    }
    for (const [property, content] of Object.entries({
      'og:type': 'website',
      'og:site_name': 'ResortOS',
      'og:locale': 'en_US',
      'og:title': page.title,
      'og:description': page.description,
      'og:url': url,
      'og:image': image,
      'og:image:alt': imageAlt,
    })) {
      this.meta.updateTag({ property, content });
    }
    for (const key of [
      'og:image:width',
      'og:image:height',
      'og:image:type',
      'og:image:secure_url',
    ]) {
      this.meta.removeTag(`property="${key}"`);
    }
    if (!page.image) {
      this.meta.updateTag({ property: 'og:image:width', content: '1200' });
      this.meta.updateTag({ property: 'og:image:height', content: '630' });
      this.meta.updateTag({ property: 'og:image:type', content: 'image/jpeg' });
    }
    if (image.startsWith('https://')) {
      this.meta.updateTag({ property: 'og:image:secure_url', content: image });
    }
    let canonical = this.document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!canonical) {
      canonical = this.document.createElement('link');
      canonical.rel = 'canonical';
      this.document.head.appendChild(canonical);
    }
    canonical.href = url;
  }
}
