import { Component, input } from '@angular/core';

export type PillTone = 'neutral' | 'warning' | 'critical' | 'info' | 'success' | 'brand';

@Component({
    selector: 'pill',
    standalone: true,
    templateUrl: './pill.component.html',
    styleUrl: './pill.component.css'
})
export class PillComponent {
    readonly label = input.required<string>();
    readonly tone = input<PillTone>('neutral');
}
