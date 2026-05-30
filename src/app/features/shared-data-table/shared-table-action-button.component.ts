import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';

@Component({
  selector: 'shared-table-action-button',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, MatButtonModule, MatIconModule],
  templateUrl: './shared-table-action-button.component.html',
  styleUrl: './shared-table-action-button.component.css'
})
export class SharedTableActionButtonComponent {
  readonly icon = input.required<string>();
  readonly label = input<string | null>(null);
  readonly className = input<string | null>(null);
  readonly ariaLabel = input.required<string>();
  readonly disabled = input(false);
  readonly buttonType = input<'button' | 'submit' | 'reset'>('button');

  readonly hasLabel = computed(() => Boolean(this.label()));

  readonly activated = output<void>();
}
