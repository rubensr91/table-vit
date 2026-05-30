import type { PillTone } from '../../../features/pill/pill.component';
import type { SharedTablePillItem } from '../../../core/models/shared-table/shared-table-pill-item.model';
import type { SharedTableRow } from '../../../core/models/shared-table/shared-table-row.model';

export type SharedTableCellType = 'text' | 'number' | 'date' | 'pill' | 'pill-list';

export interface SharedTableColumn {
    key: string;
    header: string;
    dataLabel?: string;
    width?: string;
    sortable?: boolean;
    sortField?: string;
    cellType?: SharedTableCellType;
    value?: (row: SharedTableRow) => string | number;
    tone?: (row: SharedTableRow) => PillTone;
    pills?: (row: SharedTableRow) => readonly SharedTablePillItem[];
}
