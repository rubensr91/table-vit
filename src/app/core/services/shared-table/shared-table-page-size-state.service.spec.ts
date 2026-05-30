import { TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it } from 'vitest';

import { SharedTablePageSizeStateService } from '../../../core/services/shared-table/shared-table-page-size-state.service';
import { buildSharedTablePageSizeStorageKey } from '../../../core/utils/index';

describe('SharedTablePageSizeStateService', () => {
  afterEach(() => {
    window.localStorage.clear();
    TestBed.inject(SharedTablePageSizeStateService).clear();
  });

  it('prefers the in-memory size over storage when available', () => {
    const service = TestBed.inject(SharedTablePageSizeStateService);
    const storageKey = buildSharedTablePageSizeStorageKey('tariffs');
    window.localStorage.setItem(storageKey, '12');

    service.rememberPageSize(storageKey, 15);

    expect(service.resolveInitialPageSize(storageKey, 10)).toBe(15);
  });

  it('falls back to stored size when memory is empty', () => {
    const service = TestBed.inject(SharedTablePageSizeStateService);
    const storageKey = buildSharedTablePageSizeStorageKey('providers');
    window.localStorage.setItem(storageKey, '12');

    expect(service.resolveInitialPageSize(storageKey, 10)).toBe(12);
  });

  it('recomputes when the resolution changes', () => {
    const service = TestBed.inject(SharedTablePageSizeStateService);
    service.rememberPageSize(null, 15);

    const originalInnerWidth = window.innerWidth;
    const originalInnerHeight = window.innerHeight;

    Object.defineProperty(window, 'innerWidth', { configurable: true, value: originalInnerWidth + 1 });
    Object.defineProperty(window, 'innerHeight', { configurable: true, value: originalInnerHeight + 1 });

    try {
      expect(service.resolveInitialPageSize(null, 10)).toBe(10);
    } finally {
      Object.defineProperty(window, 'innerWidth', { configurable: true, value: originalInnerWidth });
      Object.defineProperty(window, 'innerHeight', { configurable: true, value: originalInnerHeight });
    }
  });

  it('measures and caches the visible row count when no compatible size exists yet', () => {
    const service = TestBed.inject(SharedTablePageSizeStateService);
    const storageKey = buildSharedTablePageSizeStorageKey('tariffs');
    const originalInnerHeight = window.innerHeight;
    const tableHost = document.createElement('div');
    const tableWrapper = document.createElement('div');
    const tableHead = document.createElement('thead');

    tableWrapper.className = 'shared-table__wrapper';
    tableWrapper.appendChild(document.createElement('table')).appendChild(tableHead);
    tableHost.appendChild(tableWrapper);
    document.body.appendChild(tableHost);

    Object.defineProperty(window, 'innerHeight', { configurable: true, value: 900 });
    Object.defineProperty(tableWrapper, 'getBoundingClientRect', {
      configurable: true,
      value: () => ({ top: 180, bottom: 180, left: 0, right: 0, width: 100, height: 0, x: 0, y: 180, toJSON: () => ({}) })
    });
    Object.defineProperty(tableHead, 'getBoundingClientRect', {
      configurable: true,
      value: () => ({ top: 0, bottom: 52, left: 0, right: 0, width: 100, height: 52, x: 0, y: 0, toJSON: () => ({}) })
    });

    try {
      expect(service.resolveInitialPageSizeFromTable(storageKey, 10, tableHost)).toBe(14);
      expect(service.resolveInitialPageSize(storageKey, 10)).toBe(14);
    } finally {
      Object.defineProperty(window, 'innerHeight', { configurable: true, value: originalInnerHeight });
      tableHost.remove();
    }
  });

  it('correctly reports if a valid page size is stored for the current resolution', () => {
    const service = TestBed.inject(SharedTablePageSizeStateService);
    const storageKey = buildSharedTablePageSizeStorageKey('tariffs');

    expect(service.hasStoredPageSize(storageKey)).toBe(false);

    service.rememberPageSize(storageKey, 15);
    expect(service.hasStoredPageSize(storageKey)).toBe(true);

    const originalInnerWidth = window.innerWidth;
    const originalInnerHeight = window.innerHeight;

    Object.defineProperty(window, 'innerWidth', { configurable: true, value: originalInnerWidth + 100 });
    Object.defineProperty(window, 'innerHeight', { configurable: true, value: originalInnerHeight + 100 });

    try {
      expect(service.hasStoredPageSize(storageKey)).toBe(false);
    } finally {
      Object.defineProperty(window, 'innerWidth', { configurable: true, value: originalInnerWidth });
      Object.defineProperty(window, 'innerHeight', { configurable: true, value: originalInnerHeight });
    }
  });
});
