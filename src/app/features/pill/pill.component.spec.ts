import { PillComponent } from '../../../features/pill/pill.component';
import { setupComponentTest } from '#testing/testbed';

describe('PillComponent', () => {
    it('renders the provided label', async () => {
        const { fixture, nativeElement } = await setupComponentTest(PillComponent, { detectChanges: false });

        fixture.componentRef.setInput('label', 'En revisión');
        fixture.detectChanges();

        expect(nativeElement.textContent).toContain('En revisión');
    });

    it('applies the selected tone class', async () => {
        const { fixture, nativeElement } = await setupComponentTest(PillComponent, { detectChanges: false });

        fixture.componentRef.setInput('label', 'Crítica 2');
        fixture.componentRef.setInput('tone', 'critical');
        fixture.detectChanges();

        expect(nativeElement.querySelector('.pill')?.classList.contains('pill--critical')).toBe(true);
    });
});
