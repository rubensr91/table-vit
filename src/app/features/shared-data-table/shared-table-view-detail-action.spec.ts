import { describe, expect, it, vi } from 'vitest';

import { createSharedTableAction, createViewDetailAction } from '../../features/shared-data-table/shared-table-view-detail-action';

describe('shared-table action helpers', () => {
  it('creates generic shared table actions', () => {
    const action = createSharedTableAction({
      key: 'custom',
      icon: 'info',
      label: 'Abrir',
      className: 'shared-table__action-btn--edit',
      ariaLabel: () => 'Abrir detalle',
    });

    expect(action.key).toBe('custom');
    expect(action.icon).toBe('info');
    expect(action.label).toBe('Abrir');
    expect(action.className).toBe('shared-table__action-btn--edit');
  });

  it('creates the reusable detail action', () => {
    const ariaLabel = vi.fn(() => 'Ver detalle');
    const action = createViewDetailAction(ariaLabel);

    expect(action.key).toBe('view');
    expect(action.label).toBe('Ver detalle');
    expect(action.className).toBeUndefined();
    expect(action.ariaLabel({} as never)).toBe('Ver detalle');
  });
});
