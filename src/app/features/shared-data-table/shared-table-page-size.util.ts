export interface SharedTablePageSizeMeasurement {
  viewportBottom: number;
  wrapperTop: number;
  headerHeight: number;
  paginationHeight: number;
  wrapperPaddingBottom: number;
  estimatedRowHeight: number;
  totalRows: number;
  totalItems: number;
  isServerPagination: boolean;
}

// Empty tables still need a stable row-height estimate so the first page size
// can be computed before any backend rows are rendered.
export const DEFAULT_SHARED_TABLE_ROW_HEIGHT = 41;

export function calculateAdaptivePageSize(measurement: SharedTablePageSizeMeasurement): number {
  const availableRowsArea = Math.max(
    120,
    measurement.viewportBottom -
      measurement.wrapperTop -
      measurement.paginationHeight -
      24 -
      measurement.wrapperPaddingBottom -
      measurement.headerHeight
  );
  const rowsThatFit = Math.max(1, Math.floor(availableRowsArea / measurement.estimatedRowHeight));

  if (measurement.isServerPagination) {
    const totalAvailable = Math.max(measurement.totalItems, measurement.totalRows);
    return totalAvailable > 0 ? Math.min(rowsThatFit, totalAvailable) : rowsThatFit;
  }

  return measurement.totalRows > 0 ? Math.min(rowsThatFit, measurement.totalRows) : rowsThatFit;
}
