import { describe, expect, it } from 'vitest';

import {
  buildSharedTableNavigationState,
  buildSharedTablePaginationQueryParams,
  readSharedTableNavigationState,
  stripSharedTablePaginationQueryParams
} from '../../core/utils/index';

describe('shared-table pagination utils', () => {
  it('strips shared table query params while keeping custom params', () => {
    expect(
      stripSharedTablePaginationQueryParams({
        pagina: 3,
        items_por_pagina: 25,
        ordenamiento: 'nombre',
        sentido: 'ASC',
        focused_row_id: 'row-1',
        editProviderId: 'prov-1',
        extra: 'keep-me'
      })
    ).toEqual({
      editProviderId: 'prov-1',
      extra: 'keep-me'
    });
  });

  it('returns undefined when only shared table params are present', () => {
    expect(
      stripSharedTablePaginationQueryParams({
        pagina: 3,
        items_por_pagina: 25,
        ordenamiento: 'nombre',
        sentido: 'ASC'
      })
    ).toBeUndefined();
  });

  it('round-trips the shared table navigation state', () => {
    const state = buildSharedTableNavigationState({
      pagina: 2,
      items_por_pagina: 50
    });

    expect(readSharedTableNavigationState(state)).toEqual({
      pagina: 2,
      items_por_pagina: 50
    });
    expect(readSharedTableNavigationState({})).toBeUndefined();
  });

  it('serializes the first page explicitly', () => {
    expect(
      buildSharedTablePaginationQueryParams({
        pageIndex: 0,
        pageSize: 10
      })
    ).toMatchObject({
      pagina: 1
    });
  });
});
