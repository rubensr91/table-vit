import type { SharedTableRow } from '../../../core/models/shared-table/shared-table-row.model';

export interface SharedTableAction {
  key: string;
  icon: string;
  className?: string;
  label?: string;
  ariaLabel: (row: SharedTableRow) => string;
  disabled?: (row: SharedTableRow) => boolean;
}
