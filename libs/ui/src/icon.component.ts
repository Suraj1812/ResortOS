import { Component, Input, ChangeDetectionStrategy } from '@angular/core';
import { LucideAngularModule, ArrowRight } from 'lucide-angular';
import { ICONS } from './icons';
@Component({
  selector: 'ro-icon',
  standalone: true,
  imports: [LucideAngularModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<lucide-angular
    [img]="icons[name] || icons['ArrowRight']"
    [size]="size"
    [strokeWidth]="1.6"
  />`,
  styles: [
    `
      :host {
        display: inline-flex;
        vertical-align: middle;
        align-items: center;
      }
    `,
  ],
})
export class Icon {
  @Input() name = 'ArrowRight';
  @Input() size = 20;
  icons: Record<string, typeof ArrowRight> = ICONS;
}
