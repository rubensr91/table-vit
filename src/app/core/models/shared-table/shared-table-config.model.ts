export interface SharedTableConfig {
  selectable: boolean;
  sortable: boolean;
  bulkDeleteEnabled: boolean;
  emptyMessage: string;
  ariaLabel: string;
  paginationEnabled: boolean;
  paginationMode: 'client' | 'server';
  paginationAriaLabel: string;
  pageSize: number;
  pageIndex: number;
  totalItems: number;
  sortStateControlled: boolean;
  sortField?: string;
  sortDirection?: 'asc' | 'desc';
  autoPageSizeEnabled: boolean;
  loading: boolean;
  paginationStorageKey: string | null;
  showFirstLastButtons: boolean;
}

export const DEFAULT_SHARED_TABLE_CONFIG: SharedTableConfig = {
  selectable: true,
  sortable: true,
  bulkDeleteEnabled: true,
  emptyMessage: 'No hay datos disponibles.',
  ariaLabel: 'Tabla de datos con navegacion por teclado',
  paginationEnabled: true,
  paginationMode: 'client',
  paginationAriaLabel: 'Paginacion de tabla',
  pageSize: 10,
  pageIndex: 0,
  totalItems: 0,
  sortStateControlled: false,
  autoPageSizeEnabled: true,
  loading: false,
  paginationStorageKey: null,
  showFirstLastButtons: true
};
