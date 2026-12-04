import {
  Component,
  inject,
  signal,
  computed,
  effect,
  viewChild,
  ElementRef,
  ChangeDetectionStrategy,
  DestroyRef,
} from '@angular/core';
import { CurrencyPipe, DecimalPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Icon, RevealDirective } from '@resortos/ui';
import { ResortStore, BookingApiService } from '@resortos/data-access';
import type { Reservation } from '@resortos/domain';
import { renderRevenueChart } from './revenue-chart';

type LoadState = 'idle' | 'loading' | 'ready' | 'error';

@Component({
  standalone: true,
  imports: [Icon, RevealDirective, CurrencyPipe, DecimalPipe, FormsModule, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './owner-dashboard.component.html',
})
export class OwnerDashboardComponent {
  readonly store = inject(ResortStore);
  private readonly bookingApi = inject(BookingApiService);
  private readonly destroy = inject(DestroyRef);
  private chartCleanup?: () => void;
  readonly chart = viewChild<ElementRef<HTMLElement>>('chart');
  readonly tab = signal<'Overview' | 'Reservations' | 'Homes'>('Overview');
  readonly tabs = [
    { name: 'Overview', icon: 'LayoutDashboard' },
    { name: 'Reservations', icon: 'CalendarDays' },
    { name: 'Homes', icon: 'Building2' },
  ] as const;
  readonly reservations = signal<Reservation[]>([]);
  readonly state = signal<LoadState>('idle');
  readonly signedIn = computed(() => ['owner', 'admin'].includes(this.store.role()));
  accessCode = '';

  readonly revenue = computed(() => this.reservations().reduce((sum, r) => sum + r.total, 0));
  readonly nights = computed(() => this.reservations().reduce((sum, r) => sum + r.nights, 0));
  readonly averageRate = computed(() => (this.nights() ? this.revenue() / this.nights() : 0));
  readonly upcoming = computed(
    () => this.reservations().filter((r) => r.status !== 'Completed').length,
  );
  readonly byHome = computed(() =>
    this.store
      .properties()
      .map((p) => {
        const stays = this.reservations().filter((r) => r.propertyId === p.id);
        return {
          property: p,
          stays: stays.length,
          nights: stays.reduce((sum, r) => sum + r.nights, 0),
          revenue: stays.reduce((sum, r) => sum + r.total, 0),
        };
      })
      .sort((a, b) => b.revenue - a.revenue),
  );
  readonly bookedHomes = computed(() => this.byHome().filter((h) => h.stays > 0).length);
  readonly islandCount = computed(() => new Set(this.store.properties().map((p) => p.island)).size);
  readonly greeting = computed(() => {
    const hour = new Date().getHours();
    return hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
  });
  readonly topRevenue = computed(() => Math.max(1, ...this.byHome().map((h) => h.revenue)));
  readonly monthly = computed(() => {
    const now = new Date();
    const months = Array.from({ length: 6 }, (_, i) => {
      const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 2 + i, 1));
      return {
        key: d.toISOString().slice(0, 7),
        label: d.toLocaleString('en-US', { month: 'short', timeZone: 'UTC' }),
      };
    });
    return months.map((m) => ({
      label: m.label,
      value: this.reservations()
        .filter((r) => r.checkIn.startsWith(m.key))
        .reduce((sum, r) => sum + r.total, 0),
    }));
  });

  readonly chartLabel = computed(
    () =>
      'Revenue by check-in month: ' +
      this.monthly()
        .map((m) => `${m.label} $${m.value.toLocaleString()}`)
        .join(', '),
  );

  constructor() {
    effect(() => {
      if (this.signedIn()) void this.load();
      else this.reservations.set([]);
    });
    effect(() => {
      const element = this.chart()?.nativeElement;
      const data = this.monthly();
      if (!element || this.state() !== 'ready') return;
      void renderRevenueChart(element, data).then((cleanup) => {
        this.chartCleanup?.();
        this.chartCleanup = cleanup;
      });
    });
    this.destroy.onDestroy(() => this.chartCleanup?.());
  }

  async load() {
    this.state.set('loading');
    try {
      this.reservations.set(await this.bookingApi.operations());
      this.state.set('ready');
    } catch {
      this.state.set('error');
    }
  }

  async login() {
    try {
      await this.store.beginSession('owner', this.accessCode);
      this.accessCode = '';
    } catch {
      this.store.toast('That access code wasn’t accepted.');
    }
  }

  async signOut() {
    try {
      await this.store.endSession();
    } catch {
      this.store.toast('We couldn’t sign you out. Please try again.');
    }
  }

  exportReport() {
    const rows = [
      'reservation,home,check_in,check_out,nights,guests,total_usd,status',
      ...this.reservations().map(
        (r) =>
          `${r.id},"${r.property}",${r.checkIn},${r.checkOut},${r.nights},${r.guests},${r.total},${r.status}`,
      ),
    ];
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([rows.join('\n')], { type: 'text/csv' }));
    a.download = 'resortos-reservations.csv';
    a.click();
    URL.revokeObjectURL(a.href);
    this.store.toast('Reservations exported');
  }
}
