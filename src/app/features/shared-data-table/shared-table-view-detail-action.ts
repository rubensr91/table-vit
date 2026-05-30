import type { SharedTableAction } from '../../core/models/shared-table/index';
import type { SharedTableRow } from '../../core/models/shared-table/shared-table-row.model';

export interface SharedTableActionConfig {
  key: string;
  icon: string;
  ariaLabel: (row: SharedTableRow) => string;
  className?: string;
  label?: string;
  disabled?: (row: SharedTableRow) => boolean;
}

export function createSharedTableAction(config: SharedTableActionConfig): SharedTableAction {
  return config;
}

export function createViewDetailAction(ariaLabel: (row: SharedTableRow) => string): SharedTableAction {
  return createSharedTableAction({
    key: 'view',
    icon: 'visibility',
    label: 'Ver detalle',
    ariaLabel,
  });
}
