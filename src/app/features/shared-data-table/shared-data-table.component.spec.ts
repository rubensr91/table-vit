import { vi } from 'vitest';
import { TestBed } from '@angular/core/testing';

import { setupComponentTest } from '#testing/testbed';

import { TARIFFS_TABLE_PAGE_SIZE_STORAGE_KEY } from '../../core/models/index';
import { SharedTablePageSizeStateService } from '../../core/services/shared-table/shared-table-page-size-state.service';
import { SharedDataTableComponent } from '../../features/shared-data-table/shared-data-table.component';
import type { SharedTableAction, SharedTablePaginationChange, SharedTableRowAction } from '../../core/models/index';

describe('SharedDataTableComponent', () => {
  it('honors configured server sort state on initial render', async () => {
    const { fixture, nativeElement } = await setupComponentTest(SharedDataTableComponent, { detectChanges: false });

    fixture.componentRef.setInput('rowsInput', [
      {
        id: 'row-1',
        name: 'Fila Uno'
      }
    ]);
    fixture.componentRef.setInput('columns', [
      { key: 'name', header: 'Nombre', sortable: true, sortField: 'nombre' }
    ]);
    fixture.componentRef.setInput('config', {
      paginationMode: 'server',
      sortStateControlled: true,
      sortField: 'nombre',
      sortDirection: 'desc'
    });
    fixture.detectChanges();

    const sortHeader = nativeElement.querySelector('th[aria-sort]');

    expect(sortHeader?.getAttribute('aria-sort')).toBe('descending');
  });

  it('focuses the table wrapper when the view is initialized', async () => {
    const { fixture, nativeElement } = await setupComponentTest(SharedDataTableComponent, { detectChanges: false });

    fixture.componentRef.setInput('rowsInput', [
      {
        id: 'row-1',
        name: 'Fila Uno'
      }
    ]);
    fixture.componentRef.setInput('columns', [
      { key: 'name', header: 'Nombre', sortable: true }
    ]);
    fixture.detectChanges();

    await Promise.resolve();
    fixture.detectChanges();

    const wrapper = nativeElement.querySelector('.shared-table__wrapper');

    expect(document.activeElement).toBe(wrapper);
  });

  it('moves focus to the first row after client sorting', async () => {
    const { fixture, component, nativeElement } = await setupComponentTest(SharedDataTableComponent, { detectChanges: false });

    fixture.componentRef.setInput('rowsInput', [
      { id: 'row-1', name: 'Zulu' },
      { id: 'row-2', name: 'Alpha' },
      { id: 'row-3', name: 'Bravo' },
      { id: 'row-4', name: 'Charlie' },
      { id: 'row-5', name: 'Delta' },
      { id: 'row-6', name: 'Echo' },
      { id: 'row-7', name: 'Foxtrot' },
      { id: 'row-8', name: 'Golf' },
      { id: 'row-9', name: 'Hotel' },
      { id: 'row-10', name: 'India' },
      { id: 'row-11', name: 'Juliet' }
    ]);
    fixture.componentRef.setInput('columns', [
      { key: 'name', header: 'Nombre', sortable: true }
    ]);
    fixture.componentRef.setInput('config', {
      pageSize: 5
    });
    fixture.detectChanges();

    component.goToPage(1);

    const sortButton = nativeElement.querySelector<HTMLButtonElement>('.shared-table__sort-btn');
    sortButton?.click();
    fixture.detectChanges();

    expect(component.pageIndex()).toBe(0);
    expect(component.focusedRowId()).toBe('row-2');
  });

  it('moves focus to the first row after server sorting refreshes the rows', async () => {
    const { fixture, component, nativeElement } = await setupComponentTest(SharedDataTableComponent, { detectChanges: false });
    const emittedChanges: SharedTablePaginationChange[] = [];

    component.paginationChange.subscribe(change => emittedChanges.push(change));

    fixture.componentRef.setInput('rowsInput', [
      { id: 'row-1', name: 'Zulu' },
      { id: 'row-2', name: 'Alpha' }
    ]);
    fixture.componentRef.setInput('columns', [
      { key: 'name', header: 'Nombre', sortable: true }
    ]);
    fixture.componentRef.setInput('config', {
      paginationMode: 'server',
      pageIndex: 1,
      totalItems: 11
    });
    fixture.detectChanges();

    const sortButton = nativeElement.querySelector<HTMLButtonElement>('.shared-table__sort-btn');
    sortButton?.click();
    fixture.detectChanges();

    fixture.componentRef.setInput('config', {
      paginationMode: 'server',
      pageIndex: 0,
      totalItems: 11
    });
    fixture.componentRef.setInput('rowsInput', [
      { id: 'row-2', name: 'Alpha' },
      { id: 'row-1', name: 'Zulu' }
    ]);
    fixture.detectChanges();

    expect(component.pageIndex()).toBe(0);
    expect(component.focusedRowId()).toBe('row-2');
    expect(emittedChanges.at(-1)).toMatchObject({
      pageIndex: 0,
      sortField: 'name',
      sortDirection: 'asc'
    });
  });

  it('ignores Ctrl+E and activates the primary row action with Enter', async () => {
    const { fixture, component } = await setupComponentTest(SharedDataTableComponent);
    const emittedActions: SharedTableRowAction[] = [];

    fixture.componentRef.setInput('rowsInput', [
      { id: 'row-1', name: 'Fila Uno' }
    ]);
    fixture.componentRef.setInput('columns', [
      { key: 'name', header: 'Nombre', sortable: true }
    ]);
    fixture.componentRef.setInput('actions', [
      { key: 'edit', icon: 'edit', ariaLabel: () => 'Editar fila' },
      { key: 'view', icon: 'visibility', label: 'Ver detalle', ariaLabel: () => 'Ver detalle de fila' }
    ]);
    fixture.detectChanges();

    component.rowAction.subscribe(action => emittedActions.push(action));

    component.handleTableFocus();
    component.handleTableKeydown(new KeyboardEvent('keydown', { key: 'e', ctrlKey: true }));
    component.handleTableKeydown(new KeyboardEvent('keydown', { key: 'Enter' }));

    expect(emittedActions).toHaveLength(1);
    expect(emittedActions[0]).toMatchObject({
      actionKey: 'view',
      rowId: 'row-1'
    });
  });

  it('renders concrete column widths in the colgroup', async () => {
    const { fixture, nativeElement } = await setupComponentTest(SharedDataTableComponent, { detectChanges: false });

    const actions: SharedTableAction[] = [
      {
        key: 'edit',
        icon: 'edit',
        ariaLabel: () => 'Editar fila'
      },
      {
        key: 'view',
        icon: 'visibility',
        label: 'Ver detalle',
        ariaLabel: () => 'Ver detalle de fila'
      }
    ];

    fixture.componentRef.setInput('rowsInput', [
      {
        id: 'row-1',
        name: 'Fila Uno',
        status: 'Activo'
      }
    ]);
    fixture.componentRef.setInput('columns', [
      { key: 'name', header: 'Nombre', sortable: true, width: '18rem' },
      { key: 'status', header: 'Estado', sortable: true }
    ]);
    fixture.componentRef.setInput('actions', actions);
    fixture.detectChanges();

    const widths = Array.from(nativeElement.querySelectorAll<HTMLTableColElement>('col')).map(col => col.style.width);

    expect(widths).toEqual(['3rem', '18rem', '10rem', '9rem']);
  });

  it('uses the loading skeleton to measure the initial adaptive page size', async () => {
    const { fixture, nativeElement } = await setupComponentTest(SharedDataTableComponent, { detectChanges: false });
    const originalInnerHeight = window.innerHeight;

    try {
      vi.useFakeTimers();
      TestBed.inject(SharedTablePageSizeStateService).clear();
      window.localStorage.removeItem(TARIFFS_TABLE_PAGE_SIZE_STORAGE_KEY);

      fixture.componentRef.setInput('rowsInput', []);
      fixture.componentRef.setInput('columns', [
        { key: 'name', header: 'Nombre', sortable: true }
      ]);
      fixture.componentRef.setInput('actions', [
        {
          key: 'view',
          icon: 'visibility',
          ariaLabel: () => 'Ver fila'
        }
      ]);
      fixture.componentRef.setInput('loading', true);
      fixture.componentRef.setInput('config', {
        selectable: true,
        paginationMode: 'server',
        paginationStorageKey: TARIFFS_TABLE_PAGE_SIZE_STORAGE_KEY,
        totalItems: 100
      });
      fixture.detectChanges();

      const wrapper = nativeElement.querySelector('.shared-table__wrapper')!;
      const header = nativeElement.querySelector('thead')!;
      const pagination = nativeElement.querySelector('.shared-table__pagination')!;

      Object.defineProperty(window, 'innerHeight', { configurable: true, value: 900 });
      Object.defineProperty(wrapper, 'getBoundingClientRect', {
        configurable: true,
        value: () => ({ top: 180, bottom: 230, left: 0, right: 0, width: 100, height: 50, x: 0, y: 180, toJSON: () => ({}) })
      });
      Object.defineProperty(header, 'getBoundingClientRect', {
        configurable: true,
        value: () => ({ top: 0, bottom: 52, left: 0, right: 0, width: 100, height: 52, x: 0, y: 0, toJSON: () => ({}) })
      });
      Object.defineProperty(pagination, 'getBoundingClientRect', {
        configurable: true,
        value: () => ({ top: 0, bottom: 56, left: 0, right: 0, width: 100, height: 56, x: 0, y: 0, toJSON: () => ({}) })
      });

      await Promise.resolve();
      fixture.detectChanges();
      await Promise.resolve();
      fixture.detectChanges();

      expect(nativeElement.querySelectorAll('tbody tr')).toHaveLength(8);

      fixture.componentRef.setInput('loading', false);
      fixture.detectChanges();

      await vi.advanceTimersByTimeAsync(1999);
      fixture.detectChanges();

      await vi.advanceTimersByTimeAsync(1);
      fixture.detectChanges();
      expect(nativeElement.textContent).toContain('No hay datos disponibles.');
    } finally {
      vi.useRealTimers();
      Object.defineProperty(window, 'innerHeight', { configurable: true, value: originalInnerHeight });
    }
  });

  it('recomputes adaptive page size when the viewport changes', async () => {
    const originalResizeObserver = globalThis.ResizeObserver;
    const originalVisualViewport = window.visualViewport;
    class ResizeObserverMock {
      observe(): void { return void 0; }
      disconnect(): void { return void 0; }
      unobserve(): void { return void 0; }
    }

    Object.defineProperty(globalThis, 'ResizeObserver', {
      configurable: true,
      value: ResizeObserverMock
    });
    Object.defineProperty(window, 'visualViewport', {
      configurable: true,
      writable: true,
      value: {
        height: 724,
        offsetTop: 0,
        addEventListener: (name: string, callback: EventListenerOrEventListenerObject) => window.addEventListener(name, callback),
        removeEventListener: (name: string, callback: EventListenerOrEventListenerObject) => window.removeEventListener(name, callback)
      }
    });

    const { fixture, nativeElement, component } = await setupComponentTest(SharedDataTableComponent, { detectChanges: false });
    const emittedChanges: Array<{ pageIndex: number; pageSize: number }> = [];
    const originalInnerHeight = window.innerHeight;

    component.paginationChange.subscribe(change => emittedChanges.push(change));

    fixture.componentRef.setInput('rowsInput', [
      {
        id: 'row-1',
        name: 'Fila Uno'
      }
    ]);
    fixture.componentRef.setInput('columns', [
      { key: 'name', header: 'Nombre', sortable: true }
    ]);
    fixture.componentRef.setInput('config', {
      paginationMode: 'server',
      totalItems: 100
    });
    fixture.detectChanges();

    const wrapper = nativeElement.querySelector('.shared-table__wrapper')!;
    const header = nativeElement.querySelector('thead')!;
    const pagination = nativeElement.querySelector('.shared-table__pagination')!;
    const firstRow = nativeElement.querySelector('tbody tr')!;

    Object.defineProperty(wrapper, 'getBoundingClientRect', {
      configurable: true,
      value: () => ({ top: 100, bottom: 150, left: 0, right: 0, width: 100, height: 50, x: 0, y: 100, toJSON: () => ({}) })
    });
    Object.defineProperty(header, 'getBoundingClientRect', {
      configurable: true,
      value: () => ({ top: 0, bottom: 50, left: 0, right: 0, width: 100, height: 50, x: 0, y: 0, toJSON: () => ({}) })
    });
    Object.defineProperty(pagination, 'getBoundingClientRect', {
      configurable: true,
      value: () => ({ top: 0, bottom: 50, left: 0, right: 0, width: 100, height: 50, x: 0, y: 0, toJSON: () => ({}) })
    });
    Object.defineProperty(firstRow, 'getBoundingClientRect', {
      configurable: true,
      value: () => ({ top: 0, bottom: 50, left: 0, right: 0, width: 100, height: 50, x: 0, y: 0, toJSON: () => ({}) })
    });

    try {
      await Promise.resolve();
      await Promise.resolve();

      Object.defineProperty(window, 'visualViewport', {
        configurable: true,
        value: {
          height: 1024,
          offsetTop: 0,
          addEventListener: (name: string, callback: EventListenerOrEventListenerObject) => window.addEventListener(name, callback),
          removeEventListener: (name: string, callback: EventListenerOrEventListenerObject) => window.removeEventListener(name, callback)
        }
      });

      await Promise.resolve();
      await Promise.resolve();
      await Promise.resolve();

      window.dispatchEvent(new Event('resize'));

      await Promise.resolve();
      await Promise.resolve();

      expect(emittedChanges).toHaveLength(1);
      expect(emittedChanges[0]).toEqual({
        pageIndex: 0,
        pageSize: 16
      });
    } finally {
      Object.defineProperty(window, 'innerHeight', { configurable: true, value: originalInnerHeight });
      Object.defineProperty(globalThis, 'ResizeObserver', { configurable: true, value: originalResizeObserver });
      Object.defineProperty(window, 'visualViewport', { configurable: true, value: originalVisualViewport });
    }
  });
});
