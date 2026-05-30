# Shared UI Components - Angular

Este proyecto es una biblioteca de componentes de UI reutilizables y de alto rendimiento para aplicaciones Angular modernas. Está diseñado bajo los principios de modularidad, accesibilidad y reactividad avanzada utilizando las últimas características de Angular.

## 🚀 Tecnologías

El proyecto utiliza un stack moderno y eficiente:

- **Angular 21+**: Uso de **Standalone Components** y **Signals** para una reactividad granular y eficiente, evitando la complejidad de los flujos asíncronos tradicionales.
- **Angular Material & CDK**: Base para componentes accesibles y consistentes.
- **Vitest**: Suite de pruebas unitarias rápida y moderna.
- **TypeScript**: Tipado estricto para mayor seguridad en el desarrollo.
- **Prettier**: Formateo de código consistente.

## 🏗️ Arquitectura

El proyecto sigue una arquitectura organizada por capas y características (**Feature-driven Architecture**):

- **`src/app/core`**: Contiene la lógica transversal, modelos globales, servicios de estado y utilidades compartidas.
- **`src/app/features`**: Alberga los componentes de UI complejos. Cada característica es independiente y exporta sus propios componentes standalone.
- **`src/app/utils`**: Funciones auxiliares puras y herramientas de cálculo.

### Patrones Clave
- **Signals**: Se utilizan para la gestión del estado local y la comunicación entre componentes (inputs/outputs de tipo Signal).
- **OnPush Change Detection**: Optimización de rendimiento asegurando que los componentes solo se rendericen cuando sea estrictamente necesario.
- **Service-based State**: Los servicios en `core` gestionan estados globales o persistentes (como el tamaño de página preferido por el usuario).

## 📦 Componentes Principales

### Shared Data Table (`shared-data-table`)
Un componente de tabla altamente configurable que soporta:
- **Selección múltiple**: Con acciones en lote.
- **Ordenación (Sorting)**: Tanto en cliente como en servidor.
- **Paginación Adaptativa**: Capacidad de ajustar el tamaño de página automáticamente según el espacio disponible.
- **Estados de Carga**: Integración con skeletons y loaders.
- **Personalización**: Columnas dinámicas, celdas tipo "Pill", botones de acción, etc.

### Pill Component (`pill`)
Componente visual para mostrar etiquetas, estados o categorías con estilos consistentes.

## 🛠️ Comandos Disponibles

| Comando | Descripción |
|---------|-------------|
| `npm start` | Inicia el servidor de desarrollo en `http://localhost:4200/`. |
| `npm run build` | Compila el proyecto para producción en la carpeta `dist/`. |
| `npm test` | Ejecuta las pruebas unitarias con Vitest. |
| `npm run lint` | (Si está configurado) Ejecuta el análisis estático de código. |

## 📖 Estructura de Carpetas

```text
src/
├── app/
│   ├── core/           # Modelos, servicios y utilidades globales
│   │   ├── models/     # Interfaces y tipos de datos
│   │   └── services/   # Servicios de estado e infraestructura
│   ├── features/       # Componentes de UI (Table, Pill, etc.)
│   └── app.ts          # Componente raíz y configuración
├── assets/             # Recursos estáticos
└── styles.css          # Estilos globales
```

---

Desarrollado con ❤️ para maximizar la productividad y consistencia en interfaces Angular.
