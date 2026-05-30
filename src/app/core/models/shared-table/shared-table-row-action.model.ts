import type { SharedTableRow } from '../../../core/models/shared-table/shared-table-row.model';

export interface SharedTableRowAction {
    actionKey: string;
    rowId: string;
    row: SharedTableRow;
}
