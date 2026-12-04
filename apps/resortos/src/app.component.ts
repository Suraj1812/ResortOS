import { FormsModule } from '@angular/forms';
import {
  Component,
  inject,
  signal,
  ChangeDetectionStrategy,
  ElementRef,
  viewChild,
  afterNextRender,
  DestroyRef,
} from '@angular/core';
import {
  Router,
  NavigationStart,
  NavigationEnd,
  NavigationCancel,
  NavigationError,
  RouterLink,
  RouterLinkActive,
  RouterOutlet,
} from '@angular/router';
import { AssistantComponent } from '@resortos/assistant';
import { Icon, RevealDirective } from '@resortos/ui';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ResortStore, PageSeoService } from '@resortos/data-access';
@Component({
  selector: 'ro-root',
  standalone: true,
  imports: [
    FormsModule,
    RouterLink,
    RouterLinkActive,
    RouterOutlet,
    Icon,
    RevealDirective,
    AssistantComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './app.component.html',
})
export class AppComponent {
  constructor() {
    const router = this.router;
    const seo = inject(PageSeoService);
    router.events.pipe(takeUntilDestroyed()).subscribe((event) => {
      if (event instanceof NavigationStart) this.navigating.set(true);
      if (
        event instanceof NavigationEnd ||
        event instanceof NavigationCancel ||
        event instanceof NavigationError
      )
        this.navigating.set(false);
      if (event instanceof NavigationEnd) {
        this.onHome.set(event.urlAfterRedirects.split(/[?#]/)[0] === '/');
        seo.update(event.urlAfterRedirects);
        this.menuOpen.set(false);
      }
    });
    const destroy = inject(DestroyRef);
    afterNextRender(() => {
      const onScroll = () => this.scrolled.set(scrollY > 8);
      onScroll();
      addEventListener('scroll', onScroll, { passive: true });
      destroy.onDestroy(() => removeEventListener('scroll', onScroll));
      liftBootScreen();
      if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      void import('lenis').then(({ default: Lenis }) => {
        if (destroy.destroyed) return;
        const lenis = new Lenis({
          autoRaf: true,
          anchors: true,
          lerp: 0.11,
          wheelMultiplier: 0.95,
        });
        destroy.onDestroy(() => lenis.destroy());
      });
    });
  }
  readonly navigating = signal(false);
  readonly scrolled = signal(false);
  /** Set when the launcher is clicked before the assistant bundle has loaded. */
  readonly assistantRequested = signal(false);
  readonly onHome = signal(true);
  readonly signingIn = signal<'guest' | 'owner' | 'admin' | null>(null);
  async login(role: 'guest' | 'owner' | 'admin') {
    if (this.signingIn()) return;
    this.signingIn.set(role);
    try {
      await this.store.beginSession(role, this.accessCode);
      this.accessCode = '';
      this.closeAuth();
      await this.router.navigateByUrl(
        role === 'guest' ? '/' : role === 'owner' ? '/owner' : '/admin',
      );
    } catch {
      this.store.toast(
        role === 'guest'
          ? 'Sign-in is unavailable right now.'
          : 'That access code wasn’t accepted.',
      );
    } finally {
      this.signingIn.set(null);
    }
  }
  async signOut() {
    try {
      await this.store.endSession();
      this.closeAuth();
      await this.router.navigateByUrl('/');
    } catch {
      this.store.toast('We couldn’t sign you out. Please try again.');
    }
  }
  private readonly router = inject(Router);
  store = inject(ResortStore);
  readonly menuOpen = signal(false);
  readonly authDialog = viewChild.required<ElementRef<HTMLDialogElement>>('authDialog');
  openAuth() {
    this.accessCode = '';
    this.authDialog().nativeElement.showModal();
  }
  onAuthBackdrop(event: MouseEvent) {
    if (event.target === this.authDialog().nativeElement) this.closeAuth();
  }
  closeAuth() {
    this.authDialog().nativeElement.close();
    this.accessCode = '';
  }
  accessCode = '';
}

/**
 * Finish the first-visit loading screen once the hero photo and fonts are ready
 * (1.5s–3.2s after load): its photo grows from where it sits into the hero's exact
 * place, zooming to the hero image's first frame, then the screen fades away.
 */
function liftBootScreen() {
  const boot = document.getElementById('boot');
  const card = boot?.querySelector<HTMLElement>('.boot-window');
  const cardPhoto = card?.querySelector<HTMLElement>('.boot-photo');
  if (!boot || !card || !cardPhoto) return;
  const wait = (ms: number) => new Promise<void>((done) => setTimeout(done, ms));
  const hero = document.querySelector<HTMLImageElement>('.hero-image');
  const photo =
    hero && !hero.complete
      ? new Promise<void>((done) => {
          hero.addEventListener('load', () => done(), { once: true });
          hero.addEventListener('error', () => done(), { once: true });
        })
      : Promise.resolve();
  const frame = (rect: Pick<DOMRect, 'top' | 'left' | 'width' | 'height'>, radius: string) => ({
    top: `${rect.top}px`,
    left: `${rect.left}px`,
    width: `${rect.width}px`,
    height: `${rect.height}px`,
    borderRadius: radius,
  });
  const timing = {
    duration: 900,
    easing: 'cubic-bezier(0.76, 0, 0.24, 1)',
    fill: 'forwards',
  } as const;
  void Promise.race([Promise.all([photo, document.fonts.ready]), wait(3200)])
    .then(() => wait(Math.max(0, 1500 - performance.now())))
    .then(() => {
      const from = card.getBoundingClientRect();
      const target = document.querySelector('.discovery-intro');
      const to = target?.getBoundingClientRect() ?? new DOMRect(0, 0, innerWidth, innerHeight);
      boot.classList.add('is-leaving');
      card.animate(
        [frame(from, '22px'), frame(to, target ? getComputedStyle(target).borderRadius : '0px')],
        timing,
      );
      // 1.16 is the hero image's own first frame, so the hand-over is seamless.
      cardPhoto.animate([{ transform: 'scale(1.04)' }, { transform: 'scale(1.16)' }], timing);
      return wait(timing.duration);
    })
    .then(() => {
      boot.classList.add('is-landed');
      return wait(500);
    })
    .then(() => boot.remove());
}
