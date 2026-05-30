export interface SharedTablePaginationChange {
  pageIndex: number;
  pageSize: number;
  sortField?: string;
  sortDirection?: 'asc' | 'desc';
  focusedRowId?: string;
}
