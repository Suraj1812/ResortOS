import {
  Component,
  inject,
  signal,
  computed,
  ChangeDetectionStrategy,
  afterNextRender,
  DestroyRef,
  effect,
  untracked,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { map } from 'rxjs';
import { CurrencyPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Icon, DialogComponent, RevealDirective } from '@resortos/ui';
import { ResortStore, PropertySeoService, BookingApiService } from '@resortos/data-access';
import { quote } from '@resortos/domain';
import type { Property } from '@resortos/domain';
import { PropertyCardComponent } from '../discovery/property-card.component';
import { PropertyMapComponent } from '../discovery/property-map.component';

const AMENITY_ICONS: Record<string, string> = {
  'Private pool': 'Waves',
  Oceanfront: 'Waves',
  'Chef’s kitchen': 'ChefHat',
  'Free parking': 'Car',
  'Wi-Fi': 'Wifi',
  'Air conditioning': 'Snowflake',
  'Mountain view': 'Mountain',
  Garden: 'Trees',
};
const HIGHLIGHTS: Record<string, { title: string; line: string }> = {
  Oceanfront: { title: 'On the ocean', line: 'The Pacific is right outside.' },
  'Private pool': { title: 'Pool to yourselves', line: 'Private, not shared with other guests.' },
  'Mountain view': { title: 'Mountain views', line: 'Green ridgelines from the house.' },
  Garden: { title: 'Private garden', line: 'Room outside to slow down.' },
  'Chef’s kitchen': { title: 'Chef’s kitchen', line: 'Set up for long dinners in.' },
};
@Component({
  standalone: true,
  imports: [
    DialogComponent,
    RevealDirective,
    RouterLink,
    Icon,
    CurrencyPipe,
    FormsModule,
    PropertyCardComponent,
    PropertyMapComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './property-page.component.html',
  host: { '(document:keydown.escape)': 'onEscape()' },
})
export class PropertyPageComponent {
  readonly store = inject(ResortStore);
  private readonly bookingApi = inject(BookingApiService);
  route = inject(ActivatedRoute);
  private readonly id = toSignal(this.route.paramMap.pipe(map((p) => p.get('id'))), {
    initialValue: this.route.snapshot.paramMap.get('id'),
  });
  readonly current = computed(() => this.store.properties().find((p) => p.id === this.id()));
  get property(): Property | undefined {
    return this.current();
  }
  readonly highlights = computed(() =>
    (this.current()?.amenities ?? [])
      .filter((a) => HIGHLIGHTS[a])
      .slice(0, 3)
      .map((a) => ({ icon: AMENITY_ICONS[a] ?? 'Check', ...HIGHLIGHTS[a] })),
  );
  readonly amenityList = computed(() =>
    (this.current()?.amenities ?? []).map((a) => ({ name: a, icon: AMENITY_ICONS[a] ?? 'Check' })),
  );
  readonly moreHomes = computed(() => {
    const p = this.current();
    if (!p) return [];
    const others = this.store.properties().filter((o) => o.id !== p.id);
    return [
      ...others.filter((o) => o.island === p.island),
      ...others.filter((o) => o.island !== p.island),
    ].slice(0, 3);
  });
  start = signal('');
  end = signal('');
  guestCount = 2;
  get guestOptions() {
    return Array.from({ length: this.current()?.guests || 8 }, (_, i) => i + 1);
  }
  today = new Date().toISOString().slice(0, 10);
  month = signal(new Date(`${new Date().toISOString().slice(0, 7)}-01T00:00:00Z`));
  booked = signal<{ start: string; end: string }[]>([]);
  readonly availabilityLoading = signal(true);
  calendarTitle = computed(() =>
    this.month().toLocaleString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' }),
  );
  calendarDays = computed(() => {
    const m = this.month();
    const first = new Date(Date.UTC(m.getUTCFullYear(), m.getUTCMonth(), 1));
    const count = new Date(Date.UTC(m.getUTCFullYear(), m.getUTCMonth() + 1, 0)).getUTCDate();
    return [
      ...Array.from({ length: first.getUTCDay() }, () => ({ day: 0, date: '', unavailable: true })),
      ...Array.from({ length: count }, (_, i) => {
        const date = new Date(Date.UTC(m.getUTCFullYear(), m.getUTCMonth(), i + 1))
          .toISOString()
          .slice(0, 10);
        return {
          day: i + 1,
          date,
          unavailable:
            date < this.today || this.booked().some((b) => date >= b.start && date < b.end),
        };
      }),
    ];
  });
  immersive = signal(false);
  cleanupImmersive?: () => void;
  destroy = inject(DestroyRef);
  error = signal('');
  gallery = signal(false);
  galleryIndex = signal(0);
  galleryImages = [
    'https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?w=1600&q=85',
    'https://images.unsplash.com/photo-1600607687920-4e2a09cf159d?w=1600&q=85',
  ];
  readonly photos = computed(() => {
    const p = this.current();
    return p ? [p.image, ...this.galleryImages] : [];
  });
  checkout = signal(false);
  confirmation = signal('');
  busy = signal(false);
  name = '';
  email = '';
  estimate = computed(() => {
    try {
      return quote(this.current()?.price || 0, this.start(), this.end());
    } catch {
      return null;
    }
  });
  private readonly seo = inject(PropertySeoService);
  constructor() {
    let browser = false;
    afterNextRender(() => {
      browser = true;
      this.loadAvailability();
    });
    effect(() => {
      const p = this.current();
      untracked(() => {
        if (p) this.seo.update(p);
        this.start.set('');
        this.end.set('');
        this.error.set('');
        this.galleryIndex.set(0);
        if (browser) this.loadAvailability();
      });
    });
    this.destroy.onDestroy(() => this.cleanupImmersive?.());
  }
  private loadAvailability() {
    const p = this.current();
    if (!p) return;
    this.booked.set([]);
    this.availabilityLoading.set(true);
    void this.bookingApi
      .availability(p.id)
      .then((dates) => {
        if (this.current()?.id === p.id) this.booked.set(dates);
      })
      .catch(() =>
        this.error.set('Live availability is unavailable. Please try again before booking.'),
      )
      .finally(() => {
        if (this.current()?.id === p.id) this.availabilityLoading.set(false);
      });
  }
  async share() {
    const p = this.current();
    if (!p) return;
    const url = location.href;
    try {
      if (navigator.share) await navigator.share({ title: p.name, url });
      else {
        await navigator.clipboard.writeText(url);
        this.store.toast('Link copied');
      }
    } catch (e) {
      if ((e as DOMException)?.name !== 'AbortError') this.store.toast('Couldn’t share this link.');
    }
  }
  /** Escape can arrive before a just-requested dialog has finished opening. */
  onEscape() {
    if (this.immersive()) this.closeImmersive();
    else if (this.gallery()) this.gallery.set(false);
    else if (this.checkout()) this.checkout.set(false);
  }
  goToBooking() {
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    document
      .getElementById('booking')
      ?.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'center' });
  }
  openGallery(index: number) {
    this.galleryIndex.set(index);
    this.gallery.set(true);
  }
  shiftMonth(step: number) {
    this.month.update((m) => new Date(Date.UTC(m.getUTCFullYear(), m.getUTCMonth() + step, 1)));
  }
  selectDate(date: string) {
    if (!this.start() || this.end() || date <= this.start()) {
      this.start.set(date);
      this.end.set('');
    } else this.end.set(date);
  }
  async openImmersive() {
    this.gallery.set(false);
    this.immersive.set(true);
    setTimeout(async () => {
      const host = document.getElementById('immersive-stage');
      if (host && this.property) {
        try {
          const { mountImmersive } = await import('@resortos/immersive');
          this.cleanupImmersive = mountImmersive(host, this.property.image);
        } catch {
          this.error.set(
            'Your browser does not support WebGL. The photo gallery is still available.',
          );
          this.immersive.set(false);
        }
      }
    }, 50);
  }
  closeImmersive() {
    this.cleanupImmersive?.();
    this.cleanupImmersive = undefined;
    this.immersive.set(false);
  }
  reserve() {
    this.error.set('');
    if (!this.estimate() || this.start() < this.today) {
      this.error.set('Choose valid future dates for a stay of 1–60 nights.');
      return;
    }
    this.checkout.set(true);
  }
  async confirm() {
    this.busy.set(true);
    this.error.set('');
    try {
      const reservation = await this.bookingApi.reserve({
        propertyId: this.property!.id,
        start: this.start(),
        end: this.end(),
        guests: +this.guestCount,
        name: this.name,
        email: this.email,
      });
      this.confirmation.set(reservation.id);
    } catch (e) {
      this.error.set(e instanceof Error ? e.message : 'Please try again.');
    } finally {
      this.busy.set(false);
    }
  }
}
