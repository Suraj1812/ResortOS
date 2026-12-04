import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { Icon } from '@resortos/ui';
import { ResortStore } from '@resortos/data-access';
import type { Property } from '@resortos/domain';
@Component({
  selector: 'ro-property-card',
  imports: [CurrencyPipe, RouterLink, Icon],
  templateUrl: './property-card.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PropertyCardComponent {
  readonly property = input.required<Property>();
  readonly store = inject(ResortStore);
}
