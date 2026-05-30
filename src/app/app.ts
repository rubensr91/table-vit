import { Component, signal } from '@angular/core';
import { SharedDataTableComponent } from './features/shared-data-table/shared-data-table.component';
import { SharedTableRow, SharedTableColumn, SharedTableAction } from './core/models/shared-table/index';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [SharedDataTableComponent],
  template: `
    <div style='padding: 2rem;'>
      <h1>Componente Shared Table (Showcase Expandido)</h1>
      <shared-data-table
        [rowsInput]='rows()'
        [columns]='columns'
        [actions]='actions'
        [config]='{ paginationEnabled: true, pageSize: 10, sortable: true, selectable: true }'
        (rowAction)='onAction($event)'
      ></shared-data-table>
    </div>
  `,
  styles: [`
    :host { display: block; font-family: sans-serif; }
  `]
})
export class App {
  rows = signal<SharedTableRow[]>(this.generateData(55));
  
  columns: SharedTableColumn[] = [
    { key: 'name', header: 'Nombre', sortable: true },
    { key: 'date', header: 'Fecha', sortable: true, cellType: 'date' },
    { key: 'value', header: 'Valor (€)', sortable: true, cellType: 'number' },
    { 
      key: 'status', 
      header: 'Estado', 
      cellType: 'pill',
      tone: (row) => row['status'] === 'Activo' ? 'success' : (row['status'] === 'Inactivo' ? 'critical' : 'warning')
    }
  ];

  actions: SharedTableAction[] = [
    { 
        key: 'view', 
        label: 'Ver', 
        icon: 'visibility', 
        ariaLabel: (row) => 'Ver detalles de ' + row['name'] 
    },
    { 
        key: 'edit', 
        label: 'Editar', 
        icon: 'edit', 
        ariaLabel: (row) => 'Editar ' + row['name'] 
    }
  ];

  generateData(count: number): SharedTableRow[] {
    const statuses = ['Activo', 'Inactivo', 'Pendiente'];
    return Array.from({ length: count }, (_, i) => ({
      id: String(i + 1),
      name: 'Elemento ' + String.fromCharCode(65 + (i % 26)) + (Math.floor(i / 26) || ''),
      date: '01/01/2026',
      value: (Math.random() * 1000).toFixed(2),
      status: statuses[i % 3]
    }));
  }

  onAction(event: any) {
    alert('Acción: ' + event.actionKey + ' en fila ' + event.rowId);
  }
}
