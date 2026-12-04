import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  effect,
  inject,
  input,
  signal,
  viewChild,
} from '@angular/core';
import type { Map as MapLibreMap, Marker } from 'maplibre-gl';
import type { Property } from '@resortos/domain';
@Component({
  selector: 'ro-property-map',
  template:
    '<div #canvas class="property-map" role="region" aria-label="Map of Hawaiian properties"></div>@if(error()){<p role="status">{{error()}}</p>}',
  styleUrl: './property-map.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PropertyMapComponent {
  readonly properties = input.required<Property[]>();
  /** Center on one home instead of the whole island chain. */
  readonly focus = input<Property | null>(null);
  /** Frame every home in view, whatever the map's size (used by the home page banner). */
  readonly fit = input(false);
  readonly error = signal('');
  private readonly canvas = viewChild.required<ElementRef<HTMLElement>>('canvas');
  private readonly destroy = inject(DestroyRef);
  private map?: MapLibreMap;
  private markers: Marker[] = [];
  private createMarker?: typeof import('maplibre-gl').Marker;
  constructor() {
    effect(() => {
      const properties = this.properties();
      if (this.map) this.updateMarkers(properties);
    });
    afterNextRender(async () => {
      try {
        const { default: maplibre } = await import('maplibre-gl');
        if (this.destroy.destroyed) return;
        this.createMarker = maplibre.Marker;
        this.map = new maplibre.Map({
          container: this.canvas().nativeElement,
          style: 'https://basemaps.cartocdn.com/gl/voyager-gl-style/style.json',
          center: this.focus() ? [this.focus()!.lng, this.focus()!.lat] : [-157.1, 21.1],
          zoom: this.focus() ? 10 : 6,
          cooperativeGestures: Boolean(this.focus()),
          // the home page banner prints its own small credit line instead of the control
          attributionControl: this.fit() ? false : undefined,
        });
        if (!this.fit()) this.map.addControl(new maplibre.NavigationControl());
        this.map.on('error', () =>
          this.error.set(
            'Map tiles are unavailable. All properties remain accessible in the list.',
          ),
        );
        this.updateMarkers(this.properties());
        if (this.fit()) {
          const frame = () => this.fitToHomes(maplibre.LngLatBounds);
          frame();
          this.map.on('resize', frame);
        }
      } catch {
        this.error.set(
          'This browser cannot initialize the map. Explore the property list instead.',
        );
      }
    });
    this.destroy.onDestroy(() => {
      this.markers.forEach((marker) => marker.remove());
      this.map?.remove();
    });
  }
  private fitToHomes(Bounds: typeof import('maplibre-gl').LngLatBounds) {
    const homes = this.properties();
    if (!this.map || !homes.length) return;
    const bounds = new Bounds();
    for (const home of homes) bounds.extend([home.lng, home.lat]);
    this.map.fitBounds(bounds, {
      padding: { top: 40, right: 60, bottom: 40, left: 60 },
      duration: 0,
      maxZoom: 9,
    });
    // one step further out, so every price pill fits with room around it
    this.map.setZoom(this.map.getZoom() - 0.15);
    this.separateMarkers();
  }
  /** Nudge price pills apart where nearby homes would draw them on top of each other. */
  private separateMarkers() {
    const map = this.map;
    if (!map) return;
    const placed: { x: number; y: number }[] = [];
    const { clientWidth: w, clientHeight: h } = map.getContainer();
    const inside = (x: number, y: number) => x > 34 && x < w - 34 && y > 18 && y < h - 18;
    const items = this.markers
      .map((marker) => ({ marker, point: map.project(marker.getLngLat()) }))
      .sort((a, b) => a.point.y - b.point.y);
    // try the pill's own spot, then beside it, then above or below
    const spots = [
      [0, 0],
      [68, 0],
      [-68, 0],
      [0, -40],
      [0, 40],
      [68, -40],
      [-68, 40],
    ] as const;
    for (const { marker, point } of items) {
      const free = (dx: number, dy: number) =>
        inside(point.x + dx, point.y + dy) &&
        !placed.some(
          (p) => Math.abs(p.x - (point.x + dx)) < 66 && Math.abs(p.y - (point.y + dy)) < 36,
        );
      const [dx, dy] = spots.find(([x, y]) => free(x, y)) ?? [0, 0];
      marker.setOffset([dx, dy]);
      placed.push({ x: point.x + dx, y: point.y + dy });
    }
  }
  private updateMarkers(properties: Property[]) {
    this.markers.forEach((marker) => marker.remove());
    this.markers = [];
    if (!this.map || !this.createMarker) return;
    for (const property of properties) {
      const link = document.createElement('a');
      link.className = 'map-price';
      link.textContent = '$' + property.price;
      link.href = '/property/' + property.id;
      link.setAttribute('aria-label', property.name);
      this.markers.push(
        new this.createMarker({ element: link })
          .setLngLat([property.lng, property.lat])
          .addTo(this.map),
      );
    }
  }
}
