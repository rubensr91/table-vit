import type { ParamMap } from '@angular/router';
import type { Params } from '@angular/router';

import { DEFAULT_SHARED_TABLE_CONFIG, type SharedTablePaginationChange } from '../../core/models/shared-table/index';

const SORT_FIELD_PARAM = 'ordenamiento';
const SORT_DIRECTION_PARAM = 'sentido';
const LEGACY_SORT_FIELD_PARAM = 'ordenamiento[0][campo]';
const LEGACY_SORT_DIRECTION_PARAM = 'ordenamiento[0][sentido]';
const SHARED_TABLE_NAVIGATION_STATE_KEY = 'sharedTableQueryParams';
const SHARED_TABLE_QUERY_PARAM_KEYS = new Set([
  'pagina',
  'items_por_pagina',
  SORT_FIELD_PARAM,
  SORT_DIRECTION_PARAM,
  LEGACY_SORT_FIELD_PARAM,
  LEGACY_SORT_DIRECTION_PARAM,
  'focused_row_id'
]);

export function buildSharedTablePaginationQueryParams(
  pagination: SharedTablePaginationChange
): Record<string, string | number | boolean | null> {
  const normalizedPageIndex = Math.max(0, pagination.pageIndex);
  const normalizedPageSize = Math.max(1, pagination.pageSize);
  const queryParams: Record<string, string | number | boolean | null> = {};

  queryParams['pagina'] = normalizedPageIndex + 1;

  if (normalizedPageIndex > 0 || normalizedPageSize !== DEFAULT_SHARED_TABLE_CONFIG.pageSize) {
    queryParams['items_por_pagina'] = normalizedPageSize;
  }

  if (pagination.sortField) {
    queryParams[SORT_FIELD_PARAM] = pagination.sortField;
    queryParams[SORT_DIRECTION_PARAM] = pagination.sortDirection === 'desc' ? 'DESC' : 'ASC';
  }

  return queryParams;
}

export function buildBackendSharedTablePaginationQueryParams(
  pagination: SharedTablePaginationChange
): Record<string, string | number | boolean | null> {
  const normalizedPageIndex = Math.max(0, pagination.pageIndex);
  const normalizedPageSize = Math.max(1, pagination.pageSize);
  const queryParams: Record<string, string | number | boolean | null> = {
    pagina: normalizedPageIndex + 1,
    items_por_pagina: normalizedPageSize
  };

  if (pagination.sortField) {
    queryParams[LEGACY_SORT_FIELD_PARAM] = pagination.sortField;
    queryParams[LEGACY_SORT_DIRECTION_PARAM] = pagination.sortDirection === 'desc' ? 'DESC' : 'ASC';
  }

  return queryParams;
}

export function stripSharedTablePaginationQueryParams(queryParams: Params): Params | undefined {
  const cleanedQueryParams: Record<string, unknown> = {};
  const sourceQueryParams = queryParams as Record<string, unknown>;

  for (const [key, value] of Object.entries(sourceQueryParams)) {
    if (!SHARED_TABLE_QUERY_PARAM_KEYS.has(key)) {
      cleanedQueryParams[key] = value;
    }
  }

  return Object.keys(cleanedQueryParams).length > 0 ? (cleanedQueryParams as Params) : undefined;
}

export function buildSharedTableNavigationState(queryParams: Params): Record<string, Params> {
  return {
    [SHARED_TABLE_NAVIGATION_STATE_KEY]: { ...queryParams }
  };
}

export function readSharedTableNavigationState(state: unknown): Params | undefined {
  if (!state || typeof state !== 'object') {
    return undefined;
  }

  const queryParams = (state as Record<string, unknown>)[SHARED_TABLE_NAVIGATION_STATE_KEY];
  if (!queryParams || typeof queryParams !== 'object') {
    return undefined;
  }

  return queryParams as Params;
}

export function readSharedTablePaginationQueryParams(
  queryParamMap: ParamMap,
  fallback: SharedTablePaginationChange
): SharedTablePaginationChange {
  const parsedPageNumber = Number.parseInt(queryParamMap.get('pagina') ?? '', 10);
  const parsedPageSize = Number.parseInt(queryParamMap.get('items_por_pagina') ?? '', 10);
  const sortField = queryParamMap.get(SORT_FIELD_PARAM) ?? queryParamMap.get(LEGACY_SORT_FIELD_PARAM) ?? undefined;
  const rawSortDirection = queryParamMap.get(SORT_DIRECTION_PARAM)
    ?? queryParamMap.get(LEGACY_SORT_DIRECTION_PARAM);
  const normalizedSortDirection = rawSortDirection?.toUpperCase();
  const sortDirection = normalizedSortDirection === 'DESC'
    ? 'desc'
    : normalizedSortDirection === 'ASC'
      ? 'asc'
      : undefined;

  return {
    pageIndex: Number.isFinite(parsedPageNumber) && parsedPageNumber > 0 ? parsedPageNumber - 1 : fallback.pageIndex,
    pageSize: Number.isFinite(parsedPageSize) && parsedPageSize > 0 ? parsedPageSize : fallback.pageSize,
    sortField,
    sortDirection: sortField ? (sortDirection ?? 'asc') : undefined
  };
}

export function hasSharedTablePaginationQueryParams(queryParamMap: ParamMap): boolean {
  const parsedPageNumber = Number.parseInt(queryParamMap.get('pagina') ?? '', 10);
  const parsedPageSize = Number.parseInt(queryParamMap.get('items_por_pagina') ?? '', 10);
  const hasSort = queryParamMap.has(SORT_FIELD_PARAM)
    || queryParamMap.has(SORT_DIRECTION_PARAM)
    || queryParamMap.has(LEGACY_SORT_FIELD_PARAM)
    || queryParamMap.has(LEGACY_SORT_DIRECTION_PARAM);
  const hasMeaningfulPagination =
    (Number.isFinite(parsedPageNumber) && parsedPageNumber > 1)
    || (Number.isFinite(parsedPageSize) && parsedPageSize > 0 && parsedPageSize !== DEFAULT_SHARED_TABLE_CONFIG.pageSize);

  return hasSort || hasMeaningfulPagination;
}
