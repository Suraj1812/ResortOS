import { Injectable, inject } from '@angular/core';
import { DOCUMENT } from '@angular/common';
import { SocialMetaService } from './social-meta.service';
import type { Property } from '@resortos/domain';
@Injectable({ providedIn: 'root' })
export class PropertySeoService {
  private readonly document = inject(DOCUMENT);
  private readonly social = inject(SocialMetaService);
  update(p: Property): void {
    const origin = this.social.origin;
    this.social.update({
      title: p.name + ' in ' + p.location + ' | ResortOS',
      description:
        p.bedrooms +
        ' bedrooms, space for ' +
        p.guests +
        ' guests. Explore photos, amenities and nightly rates for ' +
        p.name +
        ' on ResortOS.',
      path: '/property/' + p.id,
      image: p.image,
      imageAlt: 'Photo of ' + p.name + ' in ' + p.location,
    });
    const doc = this.document;
    const canonicalUrl = origin + '/property/' + p.id;
    const script = doc.createElement('script');
    script.type = 'application/ld+json';
    script.textContent = JSON.stringify({
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'VacationRental',
          '@id': canonicalUrl,
          name: p.name,
          identifier: p.id,
          description: p.description,
          image: [p.image.startsWith('/') ? origin + p.image : p.image],
          latitude: p.lat,
          longitude: p.lng,
          address: {
            '@type': 'PostalAddress',
            addressLocality: p.location,
            addressRegion: 'HI',
            addressCountry: 'US',
          },
          containsPlace: {
            '@type': 'Accommodation',
            occupancy: { '@type': 'QuantitativeValue', value: p.guests },
            numberOfBedrooms: p.bedrooms,
          },
          offers: {
            '@type': 'Offer',
            price: p.price,
            priceCurrency: 'USD',
            url: canonicalUrl,
            description: 'Nightly rate; dates and taxes confirmed at checkout.',
          },
        },
        {
          '@type': 'BreadcrumbList',
          itemListElement: [
            {
              '@type': 'ListItem',
              position: 1,
              name: 'Discover stays',
              item: origin + '/',
            },
            { '@type': 'ListItem', position: 2, name: p.name, item: canonicalUrl },
          ],
        },
      ],
    });
    doc.head.querySelector('script[type="application/ld+json"]')?.remove();
    doc.head.appendChild(script);
  }
}
