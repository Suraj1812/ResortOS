import {
  Injectable,
  signal,
  computed,
  inject,
  PLATFORM_ID,
  afterNextRender,
  TransferState,
  makeStateKey,
} from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { isPlatformBrowser } from '@angular/common';
import { PROPERTIES, Property } from '@resortos/domain';
@Injectable({ providedIn: 'root' })
export class ResortStore {
  private readonly http = inject(HttpClient);
  async beginSession(role: 'guest' | 'owner' | 'admin', accessCode = '') {
    await firstValueFrom(this.http.post('/api/session', { role, accessCode }));
    this.signIn(role);
  }
  async endSession() {
    await firstValueFrom(this.http.delete('/api/session'));
    this.role.set('guest');
    if (this.browser) localStorage.removeItem('resortos-role');
    this.toast('Signed out');
  }
  readonly properties = signal(PROPERTIES);
  readonly favorites = signal<string[]>([]);
  readonly role = signal<'guest' | 'owner' | 'admin'>('guest');
  readonly notice = signal('');
  readonly favoritesCount = computed(() => this.favorites().length);
  private browser = isPlatformBrowser(inject(PLATFORM_ID));
  constructor() {
    const transfer = inject(TransferState);
    const key = makeStateKey<Property[]>('resortos-public-properties');
    if (this.browser) {
      this.properties.set(transfer.get(key, PROPERTIES));
      transfer.remove(key);
    } else transfer.set(key, this.properties());
    afterNextRender(() => {
      if (this.browser) {
        try {
          const favorites: unknown = JSON.parse(localStorage.getItem('resortos-favorites') || '[]');
          this.favorites.set(
            Array.isArray(favorites)
              ? favorites.filter(
                  (id): id is string =>
                    typeof id === 'string' && PROPERTIES.some((p) => p.id === id),
                )
              : [],
          );
          const role = localStorage.getItem('resortos-role');
          this.role.set(role === 'owner' || role === 'admin' ? role : 'guest');
        } catch {
          this.favorites.set([]);
          this.role.set('guest');
        }
      }
    });
  }
  toggleFavorite(id: string) {
    this.favorites.update((v) => (v.includes(id) ? v.filter((x) => x !== id) : [...v, id]));
    if (this.browser) localStorage.setItem('resortos-favorites', JSON.stringify(this.favorites()));
  }
  signIn(role: 'guest' | 'owner' | 'admin') {
    this.role.set(role);
    if (this.browser) localStorage.setItem('resortos-role', role);
    this.toast(
      role === 'guest'
        ? 'Aloha — happy browsing'
        : `Signed in to the ${role} ${role === 'owner' ? 'portal' : 'console'}`,
    );
  }
  toast(message: string) {
    this.notice.set(message);
    if (this.browser) setTimeout(() => this.notice.set(''), 4500);
  }
}
