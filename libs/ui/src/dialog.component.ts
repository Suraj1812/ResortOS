import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  inject,
  input,
  output,
  viewChild,
} from '@angular/core';

@Component({
  selector: 'ro-dialog',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<dialog
    #dialog
    data-lenis-prevent
    [class.fullscreen]="fullscreen()"
    [attr.aria-label]="label()"
    (cancel)="$event.preventDefault(); dismiss.emit()"
    (keydown.tab)="trap($any($event), false)"
    (keydown.shift.tab)="trap($any($event), true)"
    (click)="onBackdrop($event)"
  >
    <ng-content />
  </dialog>`,
  styles: `
    dialog {
      position: fixed;
      inset: 0;
      margin: auto;
      padding: 0;
      border: 0;
      border-radius: 12px;
      max-width: calc(100vw - 32px);
      max-height: 90dvh;
      background: transparent;
      color: var(--ink);
      overflow: auto;
    }
    dialog::backdrop {
      background: #10242cb3;
      backdrop-filter: blur(5px);
    }
    dialog.fullscreen {
      width: 100vw;
      height: 100dvh;
      max-width: none;
      max-height: none;
      border-radius: 0;
      background: #10242c;
    }
  `,
})
export class DialogComponent {
  readonly label = input.required<string>();
  readonly fullscreen = input(false);
  readonly dismiss = output<void>();
  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');
  private readonly destroy = inject(DestroyRef);

  /** Close only on backdrop clicks; returns nothing so inner clicks keep their default action. */
  onBackdrop(event: MouseEvent) {
    if (event.target === this.dialog().nativeElement) this.dismiss.emit();
  }

  trap(event: KeyboardEvent, backwards: boolean) {
    const items = Array.from(
      this.dialog().nativeElement.querySelectorAll<HTMLElement>(
        'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
      ),
    ).filter((el) => el.offsetParent !== null || el === document.activeElement);
    if (!items.length) return;
    const first = items[0]!;
    const last = items[items.length - 1]!;
    if (!backwards && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    } else if (backwards && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    }
  }

  constructor() {
    afterNextRender(() => {
      const previous =
        document.activeElement instanceof HTMLElement ? document.activeElement : null;
      this.dialog().nativeElement.showModal();
      this.destroy.onDestroy(() => {
        this.dialog().nativeElement.close();
        if (previous?.isConnected) previous.focus({ preventScroll: true });
      });
    });
  }
}
