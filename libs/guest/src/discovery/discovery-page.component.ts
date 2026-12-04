import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { PropertyMapComponent } from './property-map.component';
import { PropertyCardComponent } from './property-card.component';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { Icon, DialogComponent, RevealDirective } from '@resortos/ui';
import { ResortStore } from '@resortos/data-access';
import type { Property } from '@resortos/domain';

function inCategory(p: Property, category: string) {
  switch (category) {
    case 'Oceanfront':
      return p.amenities.some((a) => a.includes('Ocean'));
    case 'Private pools':
      return p.amenities.includes('Private pool');
    case 'Family escapes':
      return p.guests >= 8;
    case 'Hidden gems':
      return p.price < 900;
    default:
      return true;
  }
}
@Component({
  standalone: true,
  imports: [
    Icon,
    DialogComponent,
    RevealDirective,
    FormsModule,
    RouterLink,
    PropertyCardComponent,
    PropertyMapComponent,
    CurrencyPipe,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './discovery-page.component.html',
  host: { '(document:keydown.escape)': 'filtersOpen.set(false)' },
})
export class DiscoveryPageComponent {
  store = inject(ResortStore);
  router = inject(Router);
  isSaved = this.router.url === '/favorites';
  isCollections = this.router.url === '/collections';
  isHome = !this.isSaved && !this.isCollections;
  explorationOpen = signal(this.isSaved || this.isCollections);
  island = signal('');
  guests = signal(0);
  category = signal('All stays');
  maxPrice = signal(2000);
  bedrooms = signal(0);
  pool = signal(false);
  mapView = signal(false);
  filtersOpen = signal(false);
  searchMessage = signal('');
  today = new Date().toISOString().slice(0, 10);
  start = '';
  end = '';
  tabs = [
    { name: 'All stays', icon: 'Grid2X2' },
    { name: 'Oceanfront', icon: 'Waves' },
    { name: 'Private pools', icon: 'Sparkles' },
    { name: 'Family escapes', icon: 'Users' },
    { name: 'Hidden gems', icon: 'MapPin' },
  ];
  filtered = computed(() =>
    this.store
      .properties()
      .filter(
        (p) =>
          (!this.isSaved || this.store.favorites().includes(p.id)) &&
          (!this.island() || p.island === this.island()) &&
          p.guests >= this.guests() &&
          p.price <= this.maxPrice() &&
          p.bedrooms >= this.bedrooms() &&
          (!this.pool() || p.amenities.includes('Private pool')) &&
          inCategory(p, this.category()),
      ),
  );
  /** One honest line per mood, matching the rule that picks its homes. */
  readonly moodNotes: Record<string, string> = {
    Oceanfront: 'Wake up to the water',
    'Private pools': 'A pool that is only yours',
    'Family escapes': 'Room for eight or more',
    'Hidden gems': 'Under $900 a night',
  };
  collections = computed(() => {
    const used = new Set<string>();
    return this.tabs
      .filter((t) => t.name !== 'All stays')
      .map((t) => {
        const homes = this.store.properties().filter((p) => inCategory(p, t.name));
        const cover = homes.find((p) => !used.has(p.id)) ?? homes[0];
        if (cover) used.add(cover.id);
        return { name: t.name, count: homes.length, image: cover?.image };
      });
  });
  islands = computed(() => {
    const labels: Record<string, string> = { Hawaiʻi: 'Big Island' };
    const groups = new Map<string, Property[]>();
    for (const p of this.store.properties())
      groups.set(p.island, [...(groups.get(p.island) ?? []), p]);
    return [...groups].map(([name, homes]) => ({
      name,
      label: labels[name] ?? name,
      count: homes.length,
      from: Math.min(...homes.map((h) => h.price)),
      image: [...homes].sort((a, b) => b.price - a.price)[0]!.image,
    }));
  });
  chooseIsland(name: string) {
    const next = this.island() === name ? '' : name;
    this.island.set(next);
    this.searchMessage.set(
      next
        ? `${this.filtered().length} homes on ${next === 'Hawaiʻi' ? 'the Big Island' : next}.`
        : '',
    );
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (next)
      document.getElementById('stays')?.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' });
  }

  search() {
    if (
      (this.start && !this.end) ||
      (!this.start && this.end) ||
      (this.start && this.end <= this.start)
    ) {
      this.searchMessage.set('Please choose a check-out date after check-in.');
      return;
    }
    this.searchMessage.set(
      `${this.filtered().length} homes found${this.start ? ' · ' + this.start + ' to ' + this.end : ''}.`,
    );
    this.explorationOpen.set(true);
    document.getElementById('stays')?.scrollIntoView({ behavior: 'smooth' });
  }
  reset() {
    this.island.set('');
    this.guests.set(0);
    this.maxPrice.set(2000);
    this.bedrooms.set(0);
    this.pool.set(false);
    this.category.set('All stays');
    this.searchMessage.set('');
    if (this.isSaved) void this.router.navigateByUrl('/');
  }
  /** Filter the homes to one mood and bring the list into view. */
  chooseMood(name: string) {
    this.island.set('');
    this.category.set(name);
    this.mapView.set(false);
    this.explorationOpen.set(true);
    this.searchMessage.set(`${this.filtered().length} homes · ${name}.`);
    this.scrollToStays();
  }
  /** Open the map view of every home. */
  openMap() {
    this.island.set('');
    this.category.set('All stays');
    this.explorationOpen.set(true);
    this.showMap();
    this.searchMessage.set(`All ${this.filtered().length} homes, shown on the map.`);
    this.scrollToStays();
  }
  private scrollToStays() {
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    document.getElementById('stays')?.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' });
  }
  showMap() {
    this.mapView.set(true);
  }
  /** Filter to one island and open the map on it. */
  showIslandOnMap(name: string) {
    this.island.set(name);
    this.category.set('All stays');
    this.explorationOpen.set(true);
    this.showMap();
    this.searchMessage.set(
      `${this.filtered().length} homes on ${name === 'Hawaiʻi' ? 'the Big Island' : name}, shown on the map.`,
    );
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    document.getElementById('stays')?.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' });
  }
}
