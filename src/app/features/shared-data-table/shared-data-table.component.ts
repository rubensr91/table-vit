import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, DestroyRef, computed, effect, inject, input, output, signal, untracked, viewChild } from '@angular/core';
import type { AfterViewInit } from '@angular/core';
import type { ElementRef } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
import type { MatCheckboxChange } from '@angular/material/checkbox';
import { MatIconModule } from '@angular/material/icon';

import {
  DEFAULT_SHARED_TABLE_CONFIG,
  type SharedTableCellType,
  type SharedTableAction,
  type SharedTableColumn,
  type SharedTableConfig,
  type SharedTablePaginationChange,
  type SharedTablePillItem,
  type SharedTableRow,
  type SharedTableRowAction
} from '../../core/models/shared-table/index';
import { SharedTablePageSizeStateService } from '../../core/services/shared-table/shared-table-page-size-state.service';
import { PillComponent } from '../../features/pill/pill.component';
import { SharedTableActionButtonComponent } from '../../features/shared-data-table/shared-table-action-button.component';
import {
  DEFAULT_SHARED_TABLE_ROW_HEIGHT,
  calculateAdaptivePageSize
} from '../../features/shared-data-table/shared-table-page-size.util';

type SortDirection = 'asc' | 'desc';
interface ActiveSortState {
  columnKey: string;
  sortField: string;
  direction: SortDirection;
}

const LOADING_SKELETON_MINIMUM_MS = 1000;

@Component({
  selector: 'shared-data-table',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, MatButtonModule, MatCheckboxModule, MatIconModule, PillComponent, SharedTableActionButtonComponent],
  templateUrl: './shared-data-table.component.html',
  styleUrl: './shared-data-table.component.css'
})
export class SharedDataTableComponent implements AfterViewInit {
  private readonly destroyRef = inject(DestroyRef);
  private readonly pageSizeState = inject(SharedTablePageSizeStateService);
  private appliedStorageKey: string | null = null;
  private skipNextAdaptiveMeasure = false;
  private loadingSkeletonTimerId: ReturnType<typeof setTimeout> | null = null;
  private loadingSkeletonLockActive = false;
  private readonly loadingSkeletonVisibleState = signal(false);

  readonly rowsInput = input<readonly SharedTableRow[] | null>(null);
  readonly columns = input<readonly SharedTableColumn[]>([]);
  readonly actions = input<readonly SharedTableAction[]>([]);
  readonly preferredFocusRowId = input<string | null>(null);
  readonly loading = input(false);
  readonly config = input<Partial<SharedTableConfig> | null>(null);
  readonly rowClass = input<((row: SharedTableRow) => string) | null>(null);

  readonly rows = signal<SharedTableRow[]>([]);
  readonly pageIndex = signal(0);
  readonly focusedRowId = signal<string | null>(null);
  readonly tableWrapper = viewChild<ElementRef<HTMLDivElement>>('tableWrapper');

  readonly rowAction = output<SharedTableRowAction>();
  readonly bulkDelete = output<string[]>();
  readonly preferredFocusHandled = output<string>();
  readonly paginationChange = output<SharedTablePaginationChange>();
  readonly normalizedColumns = computed<readonly SharedTableColumn[]>(() => this.normalizeColumns(this.columns()));
  readonly selectColumnWidth = computed(() => '3rem');
  readonly actionsColumnWidth = computed(() => this.getActionsColumnWidth());

  readonly resolvedConfig = computed<SharedTableConfig>(() => ({
    ...DEFAULT_SHARED_TABLE_CONFIG,
    ...(this.config() ?? {})
  }));

  readonly selectable = computed(() => this.resolvedConfig().selectable);
  readonly sortable = computed(() => this.resolvedConfig().sortable);
  readonly bulkDeleteEnabled = computed(() => this.resolvedConfig().bulkDeleteEnabled && this.selectable());
  readonly paginationEnabled = computed(() => this.resolvedConfig().paginationEnabled);
  readonly isServerPagination = computed(() => this.resolvedConfig().paginationMode === 'server');
  readonly pageSize = computed(() => Math.max(1, this.resolvedConfig().pageSize));
  readonly autoPageSizeEnabled = computed(() => this.resolvedConfig().autoPageSizeEnabled);
  readonly paginationStorageKey = computed(() => this.resolvedConfig().paginationStorageKey);
  readonly showFirstLastButtons = computed(() => this.resolvedConfig().showFirstLastButtons);
  readonly totalItems = computed(() => {
    if (!this.paginationEnabled()) {
      return this.rows().length;
    }

    if (!this.isServerPagination()) {
      return this.rows().length;
    }

    return Math.max(this.rows().length, this.resolvedConfig().totalItems);
  });

  /** -1 = usar el pageSize del config; 0 = mostrar todos; >0 = tamaño elegido por el usuario */
  readonly activePageSize = signal<number>(-1);
  readonly adaptivePageSize = signal<number | null>(null);

  /** Tamaño de página efectivo: 0 significa "mostrar todos" */
  readonly effectivePageSize = computed(() => {
    const active = this.activePageSize();
    if (active !== -1) {
      return active;
    }

    if (!this.autoPageSizeEnabled()) {
      return this.pageSize();
    }

    return this.adaptivePageSize() ?? this.pageSizeState.pageSize() ?? this.pageSize();
  });

  // Render skeleton rows on the first load so the table can measure a real row
  // height before backend data arrives.
  readonly loadingSkeletonRows = computed(() =>
    Array.from({ length: Math.max(1, this.resolveSkeletonPageSize()) }, (_, index) => index)
  );
  readonly showLoadingSkeletonRows = computed(() => this.loadingSkeletonVisibleState());

  readonly totalPages = computed(() => {
    const pageSize = this.effectivePageSize();
    if (pageSize === 0) return 1;
    return Math.max(1, Math.ceil(this.totalItems() / pageSize));
  });

  readonly paginationStart = computed(() => {
    if (this.totalItems() === 0) return 0;
    const pageSize = this.effectivePageSize();
    if (pageSize === 0) return 1;
    return this.pageIndex() * pageSize + 1;
  });

  readonly paginationEnd = computed(() => {
    const pageSize = this.effectivePageSize();
    if (pageSize === 0) return this.totalItems();
    return Math.min((this.pageIndex() + 1) * pageSize, this.totalItems());
  });

  readonly visiblePageNumbers = computed(() => {
    const total = this.totalPages();
    const current = this.pageIndex();
    const windowSize = 5;

    if (total <= windowSize) {
      return Array.from({ length: total }, (_, i) => i);
    }

    const half = Math.floor(windowSize / 2);
    const start = Math.max(0, Math.min(current - half, total - windowSize));

    return Array.from({ length: windowSize }, (_, i) => start + i);
  });

  readonly paginatedRows = computed(() => {
    const currentRows = this.rows();

    if (!this.paginationEnabled()) {
      return currentRows;
    }

    if (this.isServerPagination()) {
      return currentRows;
    }

    const pageSize = this.effectivePageSize();
    if (pageSize === 0) {
      return currentRows;
    }

    const startIndex = this.pageIndex() * pageSize;
    return currentRows.slice(startIndex, startIndex + pageSize);
  });

  readonly hasActions = computed(() => this.actions().length > 0);

  private activeSort: ActiveSortState | null = null;
  private focusFirstRowAfterSort = false;

  constructor() {
    this.destroyRef.onDestroy(() => this.clearLoadingSkeletonTimer());

    effect(() => {
      const preferredFocusRowId = this.preferredFocusRowId();
      const previousSelectionById = untracked(() =>
        new Map(this.rows().map(row => [row.id, Boolean(row.selected)]))
      );

      const nextRows = (this.rowsInput() ?? []).map(row => {
        const selectedFromPreviousState = previousSelectionById.get(row.id);

        return {
          ...row,
          selected: selectedFromPreviousState ?? Boolean(row.selected)
        };
      });
      const activeSort = this.activeSort;
      const shouldApplyLocalSort = activeSort && !this.isServerPagination();
      const sortedRows = shouldApplyLocalSort
        ? this.sortRows(nextRows, activeSort.columnKey, activeSort.direction)
        : nextRows;

      this.rows.set(sortedRows);

      const configuredSortField = this.resolvedConfig().sortField;
      if (this.resolvedConfig().sortStateControlled) {
        if (configuredSortField) {
          const matchingColumn = this.normalizedColumns().find(column => this.getColumnSortField(column) === configuredSortField);

          if (matchingColumn) {
            this.activeSort = {
              columnKey: matchingColumn.key,
              sortField: this.getColumnSortField(matchingColumn),
              direction: this.resolvedConfig().sortDirection ?? 'asc'
            };
          } else {
            this.activeSort = null;
          }
        } else {
          this.activeSort = null;
        }
      }

      if (this.paginationEnabled()) {
        if (this.isServerPagination()) {
          this.pageIndex.set(Math.max(0, this.resolvedConfig().pageIndex));
        } else {
          const effectivePageSize = this.effectivePageSize();
          const preferredFocusIndex = preferredFocusRowId
            ? sortedRows.findIndex(row => row.id === preferredFocusRowId)
            : -1;

          if (preferredFocusIndex >= 0) {
            this.pageIndex.set(effectivePageSize === 0 ? 0 : Math.floor(preferredFocusIndex / effectivePageSize));
          } else {
            const maxPageIndex =
              effectivePageSize === 0
                ? 0
                : Math.max(Math.ceil(sortedRows.length / effectivePageSize) - 1, 0);
            this.pageIndex.update(currentPageIndex => Math.min(currentPageIndex, maxPageIndex));
          }
        }
      } else if (this.pageIndex() !== 0) {
        this.pageIndex.set(0);
      }

      if (this.focusFirstRowAfterSort) {
        this.focusFirstRowAfterSort = false;
        this.focusedRowId.set(sortedRows[0]?.id ?? null);

        if (sortedRows.length > 0) {
          queueMicrotask(() => {
            this.focusTableWrapperWithoutScroll();
          });
        }

        return;
      }

      if (preferredFocusRowId && sortedRows.some(row => row.id === preferredFocusRowId)) {
        this.focusedRowId.set(preferredFocusRowId);

        queueMicrotask(() => {
          this.focusTableWrapperWithoutScroll();
          this.preferredFocusHandled.emit(preferredFocusRowId);
        });

        return;
      }

      if (!sortedRows.some(row => row.id === this.focusedRowId())) {
        this.focusedRowId.set(sortedRows[0]?.id ?? null);
      }

      if (sortedRows.length > 0) {
        queueMicrotask(() => {
          this.focusTableWrapperWithoutScroll();
        });
      }
    });

    effect(() => {
      this.syncLoadingSkeletonState();

      const shouldAutoFit =
        this.paginationEnabled() &&
        this.autoPageSizeEnabled() &&
        this.activePageSize() === -1 &&
        (this.loading() || this.rows().length > 0 || this.showLoadingSkeletonRows());

      const tableWrapper = this.tableWrapper();

      if (!shouldAutoFit) {
        if (this.adaptivePageSize() !== null) {
          this.adaptivePageSize.set(null);
        }
        return;
      }

      if (!tableWrapper) {
        return;
      }

      this.applyStoredPageSizeIfAvailable();

      // IMPORTANT: keep the cached adaptive size stable across view changes.
      // Only a viewport change may invalidate it and force a new measurement.
      if (this.hasCompatibleStoredPageSize()) {
        return;
      }

      queueMicrotask(() => {
        this.updateAdaptivePageSize();
      });
    });

    if (typeof window !== 'undefined') {
      const handleResize = () => {
        this.updateAdaptivePageSize();
      };

      window.addEventListener('resize', handleResize, { passive: true });
      window.visualViewport?.addEventListener('resize', handleResize, { passive: true });

      this.destroyRef.onDestroy(() => {
        window.removeEventListener('resize', handleResize);
        window.visualViewport?.removeEventListener('resize', handleResize);
      });
    }
  }

  ngAfterViewInit(): void {
    queueMicrotask(() => {
      this.focusTableWrapperWithoutScroll();
    });
  }

  isColumnSortable(column: SharedTableColumn): boolean {
    return Boolean(column.sortable) && this.sortable();
  }

  toggleSort(column: SharedTableColumn): void {
    if (!this.isColumnSortable(column)) {
      return;
    }

    const sortField = this.getColumnSortField(column);
    const direction: SortDirection =
      this.activeSort?.columnKey === column.key && this.activeSort.direction === 'asc' ? 'desc' : 'asc';

    this.activeSort = { columnKey: column.key, sortField, direction };
    this.focusFirstRowAfterSort = true;

    if (this.isServerPagination()) {
      this.pageIndex.set(0);
      this.emitPaginationChange(0);
      return;
    }

    this.pageIndex.set(0);
    this.rows.update(currentRows => this.sortRows(currentRows, column.key, direction));
  }

  getSortDirection(column: SharedTableColumn): SortDirection | null {
    return this.activeSort?.columnKey === column.key ? this.activeSort.direction : null;
  }

  getSortIndicator(column: SharedTableColumn): string {
    const direction = this.getSortDirection(column);

    if (direction === 'asc') {
      return '↑';
    }

    if (direction === 'desc') {
      return '↓';
    }

    return '⇅';
  }

  getAriaSort(column: SharedTableColumn): 'ascending' | 'descending' | 'none' {
    const direction = this.getSortDirection(column);

    if (direction === 'asc') {
      return 'ascending';
    }

    if (direction === 'desc') {
      return 'descending';
    }

    return 'none';
  }

  handleTableFocus(): void {
    if (!this.focusedRowId() && this.paginatedRows().length > 0) {
      this.focusedRowId.set(this.paginatedRows()[0]?.id ?? null);
    }
  }

  handleTableKeydown(event: KeyboardEvent): void {
    const currentRows = this.paginatedRows();

    if (currentRows.length === 0) {
      return;
    }

    const currentFocusedId = this.focusedRowId() ?? currentRows[0]?.id ?? null;
    const currentIndex = currentRows.findIndex(row => row.id === currentFocusedId);

    if (!event.ctrlKey && !event.metaKey && !event.altKey && /^[1-9]$/.test(event.key)) {
      if (!this.paginationEnabled() || this.effectivePageSize() === 0) {
        return;
      }

      const targetPageIndex = Number.parseInt(event.key, 10) - 1;
      this.goToPage(targetPageIndex);
      return;
    }

    if (!event.ctrlKey && !event.metaKey && !event.altKey && event.key === 'Enter' && currentIndex >= 0) {
      const targetRow = currentRows[currentIndex];
      const primaryAction = targetRow ? this.resolvePrimaryRowAction(targetRow) : null;

      if (targetRow && primaryAction) {
        event.preventDefault();
        this.emitAction(primaryAction, targetRow);
      }

      return;
    }

    switch (event.key) {
      case 'Tab':
        event.preventDefault();
        this.focusRowByIndex(
          event.shiftKey
            ? Math.max(currentIndex - 1, 0)
            : Math.min(currentIndex + 1, currentRows.length - 1)
        );
        return;
      case 'ArrowDown':
        event.preventDefault();
        this.focusRowByIndex(Math.min(currentIndex + 1, currentRows.length - 1));
        return;
      case 'ArrowUp':
        event.preventDefault();
        this.focusRowByIndex(Math.max(currentIndex - 1, 0));
        return;
      case 'Home':
        event.preventDefault();
        this.focusRowByIndex(0);
        return;
      case 'End':
        event.preventDefault();
        this.focusRowByIndex(currentRows.length - 1);
        return;
      case ' ': {
        if (!this.selectable()) {
          return;
        }

        const targetRow = currentIndex >= 0 ? currentRows[currentIndex] : undefined;

        if (targetRow) {
          event.preventDefault();
          this.toggleRow(targetRow.id);
        }

        return;
      }
      default:
        return;
    }
  }

  isFocusedRow(id: string): boolean {
    return this.focusedRowId() === id;
  }

  getRowClass(row: SharedTableRow): string {
    return this.rowClass()?.(row) ?? '';
  }

  setFocusedRow(id: string): void {
    this.focusedRowId.set(id);
  }

  toggleRow(id: string): void {
    if (!this.selectable()) {
      return;
    }

    this.rows.update(currentRows =>
      currentRows.map(row => row.id === id ? { ...row, selected: !row.selected } : row)
    );
  }

  toggleAll(event: MatCheckboxChange): void {
    if (!this.selectable()) {
      return;
    }

    const checked = event.checked;
    this.rows.update(currentRows => currentRows.map(row => ({ ...row, selected: checked })));
  }

  goToPage(targetPageIndex: number): void {
    const clamped = Math.max(0, Math.min(targetPageIndex, this.totalPages() - 1));

    if (this.isServerPagination()) {
      this.pageIndex.set(clamped);
      this.emitPaginationChange(clamped);
      return;
    }

    this.pageIndex.set(clamped);

    const firstRowInPage = this.paginatedRows()[0];
    if (firstRowInPage) {
      this.focusedRowId.set(firstRowInPage.id);
    }
  }

  changePageSize(size: number): void {
    this.activePageSize.set(size);
    this.pageIndex.set(0);

    if (this.isServerPagination()) {
      this.emitPaginationChange(0);
      return;
    }

    const firstRowInPage = this.paginatedRows()[0];
    if (firstRowInPage) {
      this.focusedRowId.set(firstRowInPage.id);
    }
  }

  pageSizeLabel(size: number): string {
    return size === 0 ? 'Todos' : String(size);
  }

  isActiveSizeOption(size: number): boolean {
    return this.effectivePageSize() === size || (size === this.pageSize() && this.activePageSize() === -1);
  }

  allSelected(): boolean {
    return this.selectable() && this.rows().length > 0 && this.rows().every(currentRow => Boolean(currentRow.selected));
  }

  hasSelectedRows(): boolean {
    return this.selectable() && this.rows().some(currentRow => Boolean(currentRow.selected));
  }

  deleteSelected(): void {
    if (!this.bulkDeleteEnabled()) {
      return;
    }

    const selectedIds = this.rows()
      .filter(currentRow => Boolean(currentRow.selected))
      .map(currentRow => currentRow.id);

    this.bulkDelete.emit(selectedIds);
  }

  getCellTextValue(row: SharedTableRow, column: SharedTableColumn): string {
    if (column.value) {
      return String(column.value(row));
    }

    return this.toDisplayText(row[column.key]);
  }

  getCellPillLabel(row: SharedTableRow, column: SharedTableColumn): string {
    return this.getCellTextValue(row, column);
  }

  getCellPillTone(row: SharedTableRow, column: SharedTableColumn): 'neutral' | 'brand' | 'warning' | 'critical' | 'success' | 'info' {
    return column.tone?.(row) ?? 'neutral';
  }

  getCellPills(row: SharedTableRow, column: SharedTableColumn): readonly SharedTablePillItem[] {
    return column.pills?.(row) ?? [];
  }

  emitAction(action: SharedTableAction, row: SharedTableRow): void {
    if (this.isActionDisabled(action, row)) {
      return;
    }

    this.rowAction.emit({
      actionKey: action.key,
      rowId: row.id,
      row
    });
  }

  isActionDisabled(action: SharedTableAction, row: SharedTableRow): boolean {
    return Boolean(action.disabled?.(row));
  }

  getColspan(): number {
    return this.normalizedColumns().length + (this.selectable() ? 1 : 0) + (this.hasActions() ? 1 : 0);
  }

  getColumnWidth(column: SharedTableColumn): string {
    return column.width ?? this.getDefaultColumnWidth(column.cellType);
  }

  private normalizeColumns(columns: readonly SharedTableColumn[]): readonly SharedTableColumn[] {
    if (columns.length === 0) {
      return columns;
    }

    const normalized = columns.map(column => {
      if (column.key !== 'status') {
        return column;
      }

      const normalizedStatusColumn: SharedTableColumn = {
        ...column,
        sortable: false,
        cellType: 'pill'
      };

      return normalizedStatusColumn;
    });

    const nonStatusColumns = normalized.filter(column => column.key !== 'status');
    const statusColumns = normalized.filter(column => column.key === 'status');

    return [...nonStatusColumns, ...statusColumns];
  }

  private getDefaultColumnWidth(cellType: SharedTableCellType | undefined): string {
    if (cellType === 'number') {
      return '8rem';
    }

    if (cellType === 'date') {
      return '11rem';
    }

    if (cellType === 'pill') {
      return '10rem';
    }

    if (cellType === 'pill-list') {
      return '12rem';
    }

    return '14rem';
  }

  private getActionsColumnWidth(): string {
    const labeledActions = this.actions().filter(action => Boolean(action.label)).length;

    if (labeledActions === 0) {
      return '4rem';
    }

    if (labeledActions === 1) {
      return '9rem';
    }

    if (labeledActions === 2) {
      return '15rem';
    }

    return '22rem';
  }

  private getColumnSortField(column: SharedTableColumn): string {
    return column.sortField ?? column.key;
  }

  private focusRowByIndex(index: number): void {
    const targetRow = this.rows()[index];

    if (targetRow) {
      this.focusedRowId.set(targetRow.id);
    }
  }

  private focusTableWrapperWithoutScroll(): void {
    const element = this.tableWrapper()?.nativeElement;
    if (!element) {
      return;
    }

    element.focus({ preventScroll: true });
  }

  private updateAdaptivePageSize(): void {
    if (this.skipNextAdaptiveMeasure) {
      this.skipNextAdaptiveMeasure = false;
      return;
    }

    if (!this.paginationEnabled() || !this.autoPageSizeEnabled() || this.activePageSize() !== -1) {
      return;
    }

    if (!this.loading() && this.rows().length === 0) {
      return;
    }

    if (this.hasCompatibleStoredPageSize()) {
      const storageKey = this.getPageSizeStorageKey();
      if (storageKey) {
        const storedPageSize = this.pageSizeState.resolveInitialPageSize(storageKey, this.pageSize());
        if (this.adaptivePageSize() !== storedPageSize) {
          this.adaptivePageSize.set(storedPageSize);
        }
      }

      return;
    }

    if (typeof window === 'undefined') {
      return;
    }

    const wrapperElement = this.tableWrapper()?.nativeElement;
    if (!wrapperElement) {
      return;
    }

    const sharedTableElement = wrapperElement.closest('.shared-table');
    if (!sharedTableElement) {
      return;
    }

    const wrapperRect = wrapperElement.getBoundingClientRect();
    const viewportBottom = this.getViewportBottom(wrapperElement);
    const headerHeight =
      wrapperElement.querySelector('thead')?.getBoundingClientRect().height ?? 0;
    const paginationHeight =
      sharedTableElement.querySelector('.shared-table__pagination')?.getBoundingClientRect().height ?? 0;
    const wrapperStyles = window.getComputedStyle(wrapperElement);
    const wrapperPaddingBottom = Number.parseFloat(wrapperStyles.paddingBottom || '0') || 0;

    const firstDataRow = wrapperElement.querySelector('tbody tr');
    const estimatedRowHeight =
      firstDataRow?.getBoundingClientRect().height && firstDataRow.getBoundingClientRect().height > 0
        ? firstDataRow.getBoundingClientRect().height
        : this.getEstimatedRowHeight();

    const nextPageSize = calculateAdaptivePageSize({
      viewportBottom,
      wrapperTop: wrapperRect.top,
      headerHeight,
      paginationHeight,
      wrapperPaddingBottom,
      estimatedRowHeight,
      totalRows: this.rows().length,
      totalItems: this.resolvedConfig().totalItems,
      isServerPagination: this.isServerPagination()
    });

    if (this.effectivePageSize() === nextPageSize) {
      this.adaptivePageSize.set(nextPageSize);
      this.persistAdaptivePageSize(nextPageSize);
      return;
    }

    if (this.adaptivePageSize() !== nextPageSize) {
      this.adaptivePageSize.set(nextPageSize);
      this.persistAdaptivePageSize(nextPageSize);

      if (this.isServerPagination()) {
        this.pageIndex.set(0);
        this.emitPaginationChange(0);
        return;
      }

      const maxPageIndex = Math.max(Math.ceil(this.rows().length / nextPageSize) - 1, 0);
      this.pageIndex.update(currentPageIndex => Math.min(currentPageIndex, maxPageIndex));
    }
  }

  private emitPaginationChange(pageIndex: number): void {
    this.paginationChange.emit({
      pageIndex,
      pageSize: this.effectivePageSize(),
      sortField: this.activeSort?.sortField,
      sortDirection: this.activeSort?.direction
    });
  }

  private applyStoredPageSizeIfAvailable(): void {
    const storageKey = this.getPageSizeStorageKey();

    if (!storageKey || this.appliedStorageKey === storageKey) {
      return;
    }

    this.appliedStorageKey = storageKey;

    if (!this.pageSizeState.hasStoredPageSize(storageKey)) {
      return;
    }

    const storedPageSize = this.pageSizeState.resolveInitialPageSize(storageKey, this.pageSize());

    this.adaptivePageSize.set(storedPageSize);
    this.skipNextAdaptiveMeasure = true;

    if (this.isServerPagination() && this.pageSize() !== storedPageSize) {
      this.pageIndex.set(0);
      this.emitPaginationChange(0);
    }
  }

  private persistAdaptivePageSize(pageSize: number): void {
    const storageKey = this.getPageSizeStorageKey();
    if (!storageKey) {
      return;
    }

    this.pageSizeState.rememberPageSize(storageKey, pageSize);
  }

  private hasCompatibleStoredPageSize(): boolean {
    const storageKey = this.getPageSizeStorageKey();

    return storageKey ? this.pageSizeState.hasStoredPageSize(storageKey) : false;
  }

  private getPageSizeStorageKey(): string | null {
    const configuredKey = this.paginationStorageKey();
    if (!configuredKey) {
      return null;
    }

    return 'shared-table.pagesize.' + configuredKey;
  }

  private syncLoadingSkeletonState(): void {
    if (this.loading() && this.rows().length === 0) {
      if (!this.hasMeasuredPageSize()) {
        this.loadingSkeletonVisibleState.set(false);
        return;
      }

      if (!this.loadingSkeletonVisibleState()) {
        this.loadingSkeletonVisibleState.set(true);
      }

      this.loadingSkeletonLockActive = true;
      this.ensureLoadingSkeletonTimer();

      return;
    }

    if (!this.loadingSkeletonLockActive && this.loadingSkeletonVisibleState()) {
      this.loadingSkeletonVisibleState.set(false);
    }
  }

  private ensureLoadingSkeletonTimer(): void {
    if (this.loadingSkeletonTimerId !== null) {
      return;
    }

    this.loadingSkeletonTimerId = setTimeout(() => {
      this.loadingSkeletonTimerId = null;
      this.loadingSkeletonLockActive = false;

      if (!this.loading()) {
        this.loadingSkeletonVisibleState.set(false);
      }
    }, LOADING_SKELETON_MINIMUM_MS);
  }

  private clearLoadingSkeletonTimer(): void {
    if (this.loadingSkeletonTimerId === null) {
      return;
    }

    clearTimeout(this.loadingSkeletonTimerId);
    this.loadingSkeletonTimerId = null;
    this.loadingSkeletonLockActive = false;
  }

  private resolveSkeletonPageSize(): number {
    const measuredPageSize = this.adaptivePageSize() ?? this.pageSizeState.pageSize();
    const fallbackPageSize = this.activePageSize() !== -1 ? this.activePageSize() : null;
    const pageSize = measuredPageSize ?? fallbackPageSize;

    return pageSize ? Math.max(1, pageSize) : 0;
  }

  private hasMeasuredPageSize(): boolean {
    return this.adaptivePageSize() !== null || this.pageSizeState.pageSize() !== null;
  }

  private getEstimatedRowHeight(): number {
    const hasSelectableColumn = this.selectable();
    const hasActionColumn = this.hasActions();
    const hasPillColumns = this.normalizedColumns().some(column =>
      column.cellType === 'pill' || column.cellType === 'pill-list'
    );

    if (hasSelectableColumn || hasActionColumn) {
      const hasCompactActions = this.actions().some(action => !action.label);
      return hasCompactActions ? 68 : 50;
    }

    if (hasPillColumns) {
      return 46;
    }

    return DEFAULT_SHARED_TABLE_ROW_HEIGHT;
  }

  private getViewportBottom(wrapperElement: HTMLElement): number {
    const scrollContainer = this.findScrollContainer(wrapperElement);
    const docScrolling = typeof document !== 'undefined' ? document.scrollingElement : null;

    if (scrollContainer && scrollContainer !== docScrolling && scrollContainer !== document.documentElement && scrollContainer !== document.body) {
      return scrollContainer.getBoundingClientRect().bottom;
    }

    if (typeof window !== 'undefined' && window.visualViewport) {
      return (window.visualViewport.offsetTop ?? 0) + (window.visualViewport.height ?? window.innerHeight);
    }

    if (typeof window !== 'undefined') {
      return window.innerHeight;
    }

    return 768;
  }

  private findScrollContainer(startElement: HTMLElement): HTMLElement | null {
    if (typeof window === 'undefined') {
      return null;
    }

    let currentElement: HTMLElement | null = startElement.parentElement;

    while (currentElement) {
      const overflowY = window.getComputedStyle(currentElement).overflowY;
      if ((overflowY === 'auto' || overflowY === 'scroll' || overflowY === 'overlay') && currentElement.clientHeight > 0) {
        return currentElement;
      }

      currentElement = currentElement.parentElement;
    }

    return document.scrollingElement instanceof HTMLElement ? document.scrollingElement : null;
  }

  private resolvePrimaryRowAction(row: SharedTableRow): SharedTableAction | null {
    const availableActions = this.actions();
    const enabledActions = availableActions.filter(action => !this.isActionDisabled(action, row));

    if (enabledActions.length === 0) {
      return null;
    }

    const preferredActionKeys = ['view', 'open', 'details', 'edit'];

    for (const preferredActionKey of preferredActionKeys) {
      const preferredAction = enabledActions.find(action => action.key === preferredActionKey);
      if (preferredAction) {
        return preferredAction;
      }
    }

    return enabledActions[0] ?? null;
  }

  private sortRows(rows: SharedTableRow[], columnKey: string, direction: SortDirection): SharedTableRow[] {
    return [...rows].sort((leftRow, rightRow) => {
      const leftValue = this.getSortableValue(leftRow[columnKey]);
      const rightValue = this.getSortableValue(rightRow[columnKey]);

      const comparison =
        typeof leftValue === 'number' && typeof rightValue === 'number'
          ? leftValue - rightValue
          : String(leftValue).localeCompare(String(rightValue), 'es', {
            numeric: true,
            sensitivity: 'base'
          });

      return direction === 'asc' ? comparison : -comparison;
    });
  }

  private getSortableValue(value: unknown): string | number {
    if (typeof value === 'number') {
      return value;
    }

    if (typeof value !== 'string') {
      return this.toDisplayText(value);
    }

    if (value.includes('/')) {
      const [day, month, year] = value.split('/');

      if (day && month && year) {
        return Date.parse(year + '-' + month.padStart(2, '0') + '-' + day.padStart(2, '0'));
      }
    }

    const parsedDate = Date.parse(value);
    if (!Number.isNaN(parsedDate)) {
      return parsedDate;
    }

    return value;
  }

  private toDisplayText(value: unknown): string {
    if (typeof value === 'string') {
      return value;
    }

    if (typeof value === 'number' || typeof value === 'boolean') {
      return String(value);
    }

    return '';
  }
}
