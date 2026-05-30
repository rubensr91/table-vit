import { describe, expect, it } from 'vitest';

import { DEFAULT_SHARED_TABLE_CONFIG } from '../../core/models/shared-table/shared-table-config.model';
import { calculateAdaptivePageSize } from '../../features/shared-data-table/shared-table-page-size.util';
import { buildSharedTablePageSizeStorageKey, resolveSharedTableInitialPageSize } from '../../core/utils/index';

describe('calculateAdaptivePageSize', () => {
  it('shares the same cached size across table keys', () => {
    expect(buildSharedTablePageSizeStorageKey('tariffs')).toBe(buildSharedTablePageSizeStorageKey('providers'));
  });

  it('reads the cached size for any table key', () => {
    const storageKey = buildSharedTablePageSizeStorageKey('tariffs');
    window.localStorage.setItem(storageKey, JSON.stringify({ pageSize: 12, resolutionKey: null }));

    expect(resolveSharedTableInitialPageSize(buildSharedTablePageSizeStorageKey('providers'), 10)).toBe(12);
  });

  it('keeps legacy numeric storage compatible', () => {
    const storageKey = buildSharedTablePageSizeStorageKey('tariffs');
    window.localStorage.setItem(storageKey, '12');

    expect(resolveSharedTableInitialPageSize(buildSharedTablePageSizeStorageKey('providers'), 10)).toBe(12);
  });

  it('ignores cached size when the resolution changes', () => {
    const storageKey = buildSharedTablePageSizeStorageKey('tariffs');
    const originalInnerWidth = window.innerWidth;
    const originalInnerHeight = window.innerHeight;

    window.localStorage.setItem(storageKey, JSON.stringify({
      pageSize: 12,
      resolutionKey: originalInnerWidth + 'x' + originalInnerHeight
    }));

    Object.defineProperty(window, 'innerWidth', { configurable: true, value: originalInnerWidth + 100 });
    Object.defineProperty(window, 'innerHeight', { configurable: true, value: originalInnerHeight + 100 });

    try {
      expect(resolveSharedTableInitialPageSize(buildSharedTablePageSizeStorageKey('providers'), 10)).toBe(10);
    } finally {
      Object.defineProperty(window, 'innerWidth', { configurable: true, value: originalInnerWidth });
      Object.defineProperty(window, 'innerHeight', { configurable: true, value: originalInnerHeight });
    }
  });

  it('uses the available container height to fit more rows', () => {
    const pageSize = calculateAdaptivePageSize({
      viewportBottom: 900,
      wrapperTop: 180,
      headerHeight: 52,
      paginationHeight: 56,
      wrapperPaddingBottom: 0,
      estimatedRowHeight: 48,
      totalRows: 100,
      totalItems: 100,
      isServerPagination: true
    });

    expect(pageSize).toBe(12);
  });

  it('caps the adaptive size to the available total items', () => {
    const pageSize = calculateAdaptivePageSize({
      viewportBottom: 1400,
      wrapperTop: 180,
      headerHeight: 52,
      paginationHeight: 56,
      wrapperPaddingBottom: 0,
      estimatedRowHeight: 48,
      totalRows: 8,
      totalItems: 8,
      isServerPagination: true
    });

    expect(pageSize).toBe(8);
  });

  it('enables adaptive page sizing by default', () => {
    expect(DEFAULT_SHARED_TABLE_CONFIG.autoPageSizeEnabled).toBe(true);
  });
});
