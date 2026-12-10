# Lista de tareas multiparadigma (Trabajo final · Paradigmas de Programación)

La lista de tareas del curso, reescrita para que **cada paradigma trabaje donde mejor se aplica**:

| Paradigma | Dónde vive | Qué resuelve |
|---|---|---|
| **Estructurada** | `src/cli/` (menús, parsers, formatters, prompts) | Interacción paso a paso, validación de entradas, funciones chicas, JSDoc |
| **Orientada a objetos** | `src/domain/`, `src/infra/`, `src/application/` | Entidad `Task`, estados y dificultades polimórficos, repositorio, servicio |
| **Funcional** | `src/functional/` | Filtrar, ordenar, estadísticas: funciones puras, inmutabilidad, sin bucles |
| **Lógica** (LogicJS) | `src/logic/` | Inferencias: prioridad alta, tareas relacionadas (directas e indirectas) |

## Cómo ejecutarlo

```bash
npm install
npm start                 # usa data/tasks.json
npm start -- ruta/mis-tareas.json   # o un archivo propio (si no existe, se crea al guardar)
npm test                  # 64 pruebas automáticas
npm run build && npm run start:build
```

Requiere Node 20 o superior.

## Funcionalidades

- Menú principal con validación de entradas: ver, buscar, agregar, estadísticas, consultas.
- Cada tarea tiene **id único** (UUID v4).
- **Eliminación lógica** (soft delete): la tarea se marca con `eliminadaEn` y deja de verse, pero sigue en el archivo.
- **Persistencia (extra) en JSON** (`data/tasks.json`): se lee al iniciar y se escribe tras cada cambio (escritura atómica: archivo temporal + renombrado).
- **Orden** por título, vencimiento, creación o dificultad.
- **Estadísticas**: total, cantidad y porcentaje por estado y por dificultad.
- **Consultas**: prioridad alta, vencidas, relacionadas a una tarea (directas o hasta 3 saltos).
- Bonus del TP1 como funcionalidad estándar: orden, estrellas ★★☆, vencimiento, creación y última edición.

### Definición de "prioridad alta"
La consigna no la define, así que se decidió: una tarea es de prioridad alta si está **activa**
(pendiente o en curso) **y** (está vencida, **o** vence en 3 días o menos, **o** su dificultad es Difícil).
Está en una sola regla (`prioridadAlta` en `src/logic/taskKnowledgeBase.ts`), fácil de cambiar.

## Estructura

```
src/
  domain/        Task (inmutable), TaskStatus y Difficulty (polimorfismo), TaskFactory, errores, puertos
  functional/    combinators (pipe/compose/curry), taskQueries, taskStats
  logic/         taskKnowledgeBase (hechos, reglas y consultas con LogicJS)
  application/   TaskService (orquesta; único lugar con estado)
  infra/         JsonFileTaskRepository, reloj y generador de ids reales
  cli/           Consola, parsers, formatters, prompts y menus/
  index.ts       raíz de composición (crea y conecta los objetos)
test/            pruebas unitarias, de arquitectura y de punta a punta
data/tasks.json  datos de ejemplo (15 tareas)
```

Flujo de dependencias: `cli → application → (domain, functional, logic) ` y `infra → domain`.
El núcleo (`domain`, `functional`, `logic`) no conoce la consola ni el archivo.

## Formato del archivo

Compatible con el `tasks.json` de la cátedra (TP3 Bis). Si el archivo no trae `id`, `relacionadas`
o `eliminadaEn`, se completan al cargar. Los campos opcionales vacíos se guardan como `null`.
Las tareas inválidas no frenan la carga: se informan y se resguardan en `tasks.json.invalidas.json`.

## Formato de fechas en los menús

`DD/MM/AAAA` o `DD/MM/AAAA HH:MM` (hora local). En edición: Enter conserva el valor, un espacio lo deja vacío.
