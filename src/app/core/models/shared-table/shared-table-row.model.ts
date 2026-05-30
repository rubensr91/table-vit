export type SharedTableCellValue = string | number | boolean | null | undefined | object;

export interface SharedTableRow {
    id: string;
    selected?: boolean;
    [key: string]: SharedTableCellValue;
}
