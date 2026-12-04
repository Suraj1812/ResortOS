import { afterNextRender, DestroyRef, Directive, ElementRef, inject, input } from '@angular/core';

export type RevealEffect = 'up' | 'fade' | 'zoom' | 'left' | 'right';

let observer: IntersectionObserver | undefined;

function sharedObserver() {
  observer ??= new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add('is-revealed');
        observer?.unobserve(entry.target);
      }
    },
    { rootMargin: '0px 0px -8% 0px', threshold: 0.12 },
  );
  return observer;
}

/**
 * Scroll-triggered entrance animation (AOS-style). Content is never hidden in
 * server HTML: the hidden start state is applied only in the browser, right
 * before observing, and is skipped entirely for reduced-motion users.
 */
@Directive({ selector: '[roReveal]' })
export class RevealDirective {
  readonly roReveal = input<RevealEffect | ''>('up');
  readonly revealDelay = input(0);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  constructor() {
    const destroy = inject(DestroyRef);
    afterNextRender(() => {
      const element = this.host.nativeElement;
      if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      element.style.setProperty('--reveal-delay', `${this.revealDelay()}ms`);
      const effect = `reveal-${this.roReveal() || 'up'}`;
      element.classList.add('reveal', effect);
      const settle = (event: TransitionEvent) => {
        if (event.target !== element || event.propertyName !== 'opacity') return;
        element.classList.remove('reveal', effect, 'is-revealed');
        element.style.removeProperty('--reveal-delay');
        element.removeEventListener('transitionend', settle);
      };
      element.addEventListener('transitionend', settle);
      const io = sharedObserver();
      io.observe(element);
      destroy.onDestroy(() => io.unobserve(element));
    });
  }
}
