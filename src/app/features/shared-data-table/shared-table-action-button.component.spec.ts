import { describe, expect, it, vi } from 'vitest';

import { setupComponentTest } from '#testing/testbed';
import { SharedTableActionButtonComponent } from '../../features/shared-data-table/shared-table-action-button.component';

describe('SharedTableActionButtonComponent', () => {
  it('renders a labeled action button and emits activation events', async () => {
    const { fixture, nativeElement, component } = await setupComponentTest(SharedTableActionButtonComponent, {
      detectChanges: false
    });
    const activated = vi.fn();

    component.activated.subscribe(activated);

    fixture.componentRef.setInput('icon', 'download');
    fixture.componentRef.setInput('label', 'Excel ISI');
    fixture.componentRef.setInput('ariaLabel', 'Descargar Excel ISI');
    fixture.componentRef.setInput('disabled', false);
    fixture.componentRef.setInput('buttonType', 'button');
    fixture.detectChanges();

    const button = nativeElement.querySelector<HTMLButtonElement>('button');

    expect(button).not.toBeNull();
    expect(nativeElement.textContent).toContain('Excel ISI');

    button?.click();

    expect(activated).toHaveBeenCalledTimes(1);
  });
});
