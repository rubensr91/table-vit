import { Injectable, computed, signal } from '@angular/core';

import { readSharedTablePageSize, writeSharedTablePageSize } from '../../../core/utils/shared-table-page-size-storage.util';
import {
  DEFAULT_SHARED_TABLE_ROW_HEIGHT,
  calculateAdaptivePageSize
} from '../../../features/shared-data-table/shared-table-page-size.util';

const DEFAULT_TABLE_HEADER_HEIGHT = 52;
const DEFAULT_TABLE_PAGINATION_HEIGHT = 56;

@Injectable({ providedIn: 'root' })
export class SharedTablePageSizeStateService {
  private readonly pageSizeState = signal<{ pageSize: number; resolutionKey: string | null } | null>(null);

  readonly pageSize = computed(() => {
    const snapshot = this.pageSizeState();
    const currentResolutionKey = this.getResolutionKey();

    if (!snapshot || !this.isCompatibleResolution(snapshot.resolutionKey, currentResolutionKey)) {
      return null;
    }

    return snapshot.pageSize;
  });

  resolveInitialPageSize(storageKey: string | null, fallbackPageSize: number): number {
    const currentResolutionKey = this.getResolutionKey();
    const currentPageSize = this.pageSizeState();

    if (currentPageSize && this.isCompatibleResolution(currentPageSize.resolutionKey, currentResolutionKey)) {
      return currentPageSize.pageSize;
    }

    const storedPageSize = readSharedTablePageSize(storageKey);
    if (storedPageSize && this.isCompatibleResolution(storedPageSize.resolutionKey, currentResolutionKey)) {
      this.pageSizeState.set(storedPageSize);
      return storedPageSize.pageSize;
    }

    return Math.max(1, fallbackPageSize);
  }

  resolveInitialPageSizeFromTable(
    storageKey: string | null,
    fallbackPageSize: number,
    tableHostElement: HTMLElement | null
  ): number {
    const cachedPageSize = this.resolveInitialPageSize(storageKey, fallbackPageSize);

    if (cachedPageSize !== Math.max(1, fallbackPageSize) || this.hasStoredPageSize(storageKey)) {
      return cachedPageSize;
    }

    if (!tableHostElement) {
      return cachedPageSize;
    }

    const tableWrapper = tableHostElement.querySelector<HTMLElement>('.shared-table__wrapper');
    if (!tableWrapper) {
      return cachedPageSize;
    }

    const wrapperRect = tableWrapper.getBoundingClientRect();
    const headerHeight =
      tableWrapper.querySelector('thead')?.getBoundingClientRect().height ?? DEFAULT_TABLE_HEADER_HEIGHT;
    const wrapperStyles = window.getComputedStyle(tableWrapper);
    const wrapperPaddingBottom = Number.parseFloat(wrapperStyles.paddingBottom || '0') || 0;
    const measuredPageSize = calculateAdaptivePageSize({
      viewportBottom: this.getViewportBottom(tableWrapper),
      wrapperTop: wrapperRect.top,
      headerHeight,
      paginationHeight: DEFAULT_TABLE_PAGINATION_HEIGHT,
      wrapperPaddingBottom,
      estimatedRowHeight: DEFAULT_SHARED_TABLE_ROW_HEIGHT,
      totalRows: 0,
      totalItems: 0,
      isServerPagination: true
    });

    this.rememberPageSize(storageKey, measuredPageSize);

    return measuredPageSize;
  }

  hasStoredPageSize(storageKey: string | null): boolean {
    const currentResolutionKey = this.getResolutionKey();
    const currentPageSize = this.pageSizeState();

    if (currentPageSize && this.isCompatibleResolution(currentPageSize.resolutionKey, currentResolutionKey)) {
      return true;
    }

    const storedPageSize = readSharedTablePageSize(storageKey);
    if (storedPageSize && this.isCompatibleResolution(storedPageSize.resolutionKey, currentResolutionKey)) {
      return true;
    }

    return false;
  }

  rememberPageSize(storageKey: string | null, pageSize: number): void {
    const normalizedPageSize = Math.max(1, pageSize);
    const resolutionKey = this.getResolutionKey();
    const snapshot = { pageSize: normalizedPageSize, resolutionKey };

    this.pageSizeState.set(snapshot);
    writeSharedTablePageSize(storageKey, snapshot);
  }

  clear(): void {
    this.pageSizeState.set(null);
  }

  private getResolutionKey(): string | null {
    if (typeof window === 'undefined') {
      return null;
    }

    return window.innerWidth + 'x' + window.innerHeight;
  }

  private isCompatibleResolution(storedResolutionKey: string | null, currentResolutionKey: string | null): boolean {
    return storedResolutionKey === null || storedResolutionKey === currentResolutionKey;
  }

  private getViewportBottom(wrapperElement: HTMLElement): number {
    const scrollContainer = this.findScrollContainer(wrapperElement);
    const docScrolling = typeof document !== 'undefined' ? document.scrollingElement : null;

    if (
      scrollContainer &&
      scrollContainer !== docScrolling &&
      scrollContainer !== document.documentElement &&
      scrollContainer !== document.body
    ) {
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
}
