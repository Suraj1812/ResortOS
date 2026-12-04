import {
  Component,
  inject,
  signal,
  computed,
  effect,
  ChangeDetectionStrategy,
  OnDestroy,
} from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AgGridAngular } from 'ag-grid-angular';
import {
  AllCommunityModule,
  ModuleRegistry,
  ColDef,
  GridApi,
  GridReadyEvent,
  themeQuartz,
} from 'ag-grid-community';
import { Subject, debounceTime, distinctUntilChanged, Subscription } from 'rxjs';
import { Icon, RevealDirective } from '@resortos/ui';
import { ResortStore, BookingApiService } from '@resortos/data-access';
import type { Reservation } from '@resortos/domain';
ModuleRegistry.registerModules([AllCommunityModule]);
@Component({
  standalone: true,
  imports: [Icon, RevealDirective, CurrencyPipe, FormsModule, AgGridAngular, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './admin-console.component.html',
})
export class AdminConsoleComponent implements OnDestroy {
  store = inject(ResortStore);
  private readonly bookingApi = inject(BookingApiService);
  accessCode = '';
  tab = signal('Reservations');
  tabs = [
    { name: 'Reservations', icon: 'CalendarDays' },
    { name: 'Homes', icon: 'Building2' },
    { name: 'Access', icon: 'ShieldCheck' },
    { name: 'Diagnostics', icon: 'Activity' },
  ];
  all = signal<Reservation[]>([]);
  status = signal('');
  rows = computed(() => this.all().filter((r) => !this.status() || r.status === this.status()));
  revenue = computed(() => this.all().reduce((sum, r) => sum + r.total, 0));
  upcoming = computed(() => this.all().filter((r) => r.status !== 'Completed').length);
  state = signal<'idle' | 'loading' | 'ready' | 'error'>('idle');
  search = new Subject<string>();
  sub: Subscription;
  api?: GridApi<Reservation>;
  health = signal('Not checked yet.');
  theme = themeQuartz.withParams({
    accentColor: '#0e4f5c',
    backgroundColor: '#fffdf9',
    headerBackgroundColor: '#f6f1e8',
    fontFamily: 'Geist',
    fontSize: 14,
    rowHeight: 56,
    borderColor: '#ece6db',
  });
  columns: ColDef<Reservation>[] = [
    { field: 'id', headerName: 'Reservation', minWidth: 200 },
    { field: 'property', headerName: 'Home', minWidth: 200 },
    { field: 'checkIn', headerName: 'Check in', width: 130 },
    { field: 'checkOut', headerName: 'Check out', width: 130 },
    { field: 'nights', width: 100 },
    { field: 'guests', width: 100 },
    { field: 'total', valueFormatter: (p) => '$' + Number(p.value).toLocaleString(), width: 125 },
    { field: 'status', width: 130, cellClass: 'grid-status' },
  ];
  defaultCol = { sortable: true, filter: true, resizable: true };
  getRowId = (p: { data: Reservation }) => p.data.id;
  constructor() {
    effect(() => {
      if (this.store.role() === 'admin') void this.load();
    });
    this.sub = this.search
      .pipe(debounceTime(250), distinctUntilChanged())
      .subscribe((q) => this.api?.setGridOption('quickFilterText', q));
  }
  async load() {
    this.state.set('loading');
    try {
      this.all.set(await this.bookingApi.operations());
      this.state.set('ready');
    } catch {
      this.state.set('error');
    }
  }
  async login() {
    try {
      await this.store.beginSession('admin', this.accessCode);
      this.accessCode = '';
    } catch {
      this.store.toast('That access code wasn’t accepted.');
    }
  }
  async logout() {
    await fetch('/api/session', { method: 'DELETE' });
    this.store.signIn('guest');
  }
  onReady(e: GridReadyEvent<Reservation>) {
    this.api = e.api;
  }
  exportData() {
    this.api?.exportDataAsCsv({ fileName: 'resortos-reservations.csv' });
  }
  async checkHealth() {
    try {
      this.health.set(JSON.stringify(await (await fetch('/api/health')).json(), null, 2));
    } catch {
      this.health.set('The API is not responding.');
    }
  }
  ngOnDestroy() {
    this.sub.unsubscribe();
  }
}
